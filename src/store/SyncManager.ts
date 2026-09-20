import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo, { NetInfoState } from "@react-native-community/netinfo";
import { QueryClient } from "@tanstack/react-query";
import { postSheet, deleteSheet } from "@/api/client";
import { QUERY_KEYS } from "@/constants/query-keys";
import * as Crypto from "expo-crypto";

const QUEUE_STORAGE_KEY = "@sync_queue_v1";
const MAX_RETRIES = 5;

export type SyncAction = "upsert" | "delete";

export interface QueueItem {
  id: string;
  sheet: string;
  action: SyncAction;
  payload: any;
  timestamp: number;
  retryCount: number;
  queryKeysToInvalidate?: readonly (readonly any[])[];
}

type SyncListener = (pendingCount: number, isOnline: boolean) => void;

class SyncManagerClass {
  private queue: QueueItem[] = [];
  private isSyncing = false;
  private isOnlineStatus = true;
  private queryClient: QueryClient | null = null;
  private listeners: Set<SyncListener> = new Set();
  private initialized = false;

  /**
   * Initializes network listeners and loads persisted queue from AsyncStorage.
   */
  public async init(queryClient: QueryClient): Promise<void> {
    if (this.initialized) {
      this.queryClient = queryClient;
      return;
    }
    this.queryClient = queryClient;
    this.initialized = true;

    // Load persisted queue
    await this.loadQueue();

    // Check initial network state
    const netState = await NetInfo.fetch();
    this.isOnlineStatus = Boolean(
      netState.isConnected && netState.isInternetReachable !== false
    );

    // Subscribe to network changes
    NetInfo.addEventListener((state: NetInfoState) => {
      const online = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      const transitionedToOnline = !this.isOnlineStatus && online;
      this.isOnlineStatus = online;
      this.notifyListeners();

      if (transitionedToOnline) {
        console.log("[SyncManager] Connection restored. Flushing queue...");
        this.flushQueue();
      }
    });

    // If already online at startup, attempt to flush any pending queue
    if (this.isOnlineStatus && this.queue.length > 0) {
      this.flushQueue();
    }
  }

  /**
   * Returns current online status.
   */
  public isOnline(): boolean {
    return this.isOnlineStatus;
  }

  /**
   * Returns number of mutations currently pending in queue.
   */
  public getPendingCount(): number {
    return this.queue.length;
  }

  /**
   * Subscribes a listener to queue size and online status changes.
   */
  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    // Emit current state immediately
    listener(this.queue.length, this.isOnlineStatus);

    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach((listener) => {
      try {
        listener(this.queue.length, this.isOnlineStatus);
      } catch (err) {
        console.error("[SyncManager] Listener error:", err);
      }
    });
  }

  /**
   * Enqueues a mutation to AsyncStorage queue.
   * Merges or overwrites existing pending items with identical deterministic IDs
   * to avoid redundant network payloads.
   */
  public async enqueue(
    item: Omit<QueueItem, "id" | "timestamp" | "retryCount">
  ): Promise<QueueItem> {
    const newItem: QueueItem = {
      ...item,
      id: Crypto.randomUUID ? Crypto.randomUUID() : `mut_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      retryCount: 0,
    };

    // Concurrency defense: If an item targets the same sheet and contains
    // an identical record ID (or exact log ID / log batch for same date), supersede the old pending mutation
    if (newItem.action === "upsert") {
      if (
        Array.isArray(newItem.payload) &&
        newItem.payload.length > 0 &&
        newItem.payload[0]?.date
      ) {
        const payloadDate = newItem.payload[0].date;
        this.queue = this.queue.filter((existing) => {
          if (
            existing.sheet === newItem.sheet &&
            Array.isArray(existing.payload) &&
            existing.payload.length > 0
          ) {
            return existing.payload[0]?.date !== payloadDate;
          }
          return true;
        });
      } else if (newItem.payload?.id) {
        this.queue = this.queue.filter(
          (existing) =>
            !(
              existing.sheet === newItem.sheet &&
              existing.payload?.id === newItem.payload?.id
            )
        );
      }
    }

    this.queue.push(newItem);
    await this.saveQueue();
    this.notifyListeners();

    console.log(
      `[SyncManager] Enqueued mutation for sheet '${newItem.sheet}'. Queue size: ${this.queue.length}`
    );

    // If online, trigger background flush immediately
    if (this.isOnlineStatus && !this.isSyncing) {
      this.flushQueue();
    }

    return newItem;
  }

  /**
   * Sequentially processes all mutations in FIFO order.
   */
  public async flushQueue(): Promise<void> {
    if (this.isSyncing || this.queue.length === 0) {
      return;
    }

    // Double check connectivity
    const netState = await NetInfo.fetch();
    const isConnected = Boolean(
      netState.isConnected && netState.isInternetReachable !== false
    );

    if (!isConnected) {
      this.isOnlineStatus = false;
      this.notifyListeners();
      return;
    }

    this.isSyncing = true;
    console.log(`[SyncManager] Starting flush of ${this.queue.length} mutations...`);

    const keysToInvalidate = new Set<string>();

    while (this.queue.length > 0) {
      const current = this.queue[0];

      try {
        if (current.action === "upsert") {
          await postSheet(current.sheet, current.payload);
        } else if (current.action === "delete") {
          const deleteId = current.payload?.id || current.payload;
          await deleteSheet(current.sheet, deleteId);
        }

        // Mutation succeeded: remove from front of queue
        this.queue.shift();
        await this.saveQueue();

        // Track query keys for post-flush cache refresh
        if (current.queryKeysToInvalidate) {
          current.queryKeysToInvalidate.forEach((keyArr) => {
            keysToInvalidate.add(JSON.stringify(keyArr));
          });
        }
      } catch (error) {
        console.error(
          `[SyncManager] Error syncing mutation ${current.id} on ${current.sheet}:`,
          error
        );

        // Check if error is network disconnect
        const check = await NetInfo.fetch();
        if (!check.isConnected || check.isInternetReachable === false) {
          this.isOnlineStatus = false;
          break; // Stop loop and await reconnection
        }

        // Non-network error or server rejection
        current.retryCount += 1;
        if (current.retryCount >= MAX_RETRIES) {
          console.warn(
            `[SyncManager] Discarding mutation ${current.id} after ${MAX_RETRIES} failed attempts.`
          );
          this.queue.shift();
          await this.saveQueue();
        } else {
          // Move to back of queue to allow other mutations to proceed
          const retryItem = this.queue.shift()!;
          this.queue.push(retryItem);
          await this.saveQueue();
          break;
        }
      }
    }

    this.isSyncing = false;
    this.notifyListeners();

    // Invalidate caches once sync finishes
    if (this.queryClient && keysToInvalidate.size > 0) {
      keysToInvalidate.forEach((serializedKey) => {
        try {
          const keyArr = JSON.parse(serializedKey);
          this.queryClient?.invalidateQueries({ queryKey: keyArr });
        } catch {
          // Ignore parse errors
        }
      });
    }

    // Always invalidate high-level dashboard & youth lists
    if (this.queryClient) {
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboardStats });
      this.queryClient.invalidateQueries({ queryKey: QUERY_KEYS.youthLogs });
    }

    console.log(
      `[SyncManager] Flush finished. Remaining queue: ${this.queue.length}`
    );
  }

  private async loadQueue(): Promise<void> {
    try {
      const raw = await AsyncStorage.getItem(QUEUE_STORAGE_KEY);
      if (raw) {
        this.queue = JSON.parse(raw);
      }
    } catch (err) {
      console.error("[SyncManager] Failed to load queue from storage:", err);
      this.queue = [];
    }
  }

  private async saveQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch (err) {
      console.error("[SyncManager] Failed to persist queue to storage:", err);
    }
  }
}

export const SyncManager = new SyncManagerClass();
