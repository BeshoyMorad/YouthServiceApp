import { useState, useEffect } from "react";
import { SyncManager } from "@/store/SyncManager";

export interface SyncStatus {
  isOnline: boolean;
  pendingCount: number;
  flushQueue: () => Promise<void>;
}

export const useSyncStatus = (): SyncStatus => {
  const [state, setState] = useState({
    pendingCount: SyncManager.getPendingCount(),
    isOnline: SyncManager.isOnline(),
  });

  useEffect(() => {
    const unsubscribe = SyncManager.subscribe((pendingCount, isOnline) => {
      setState({ pendingCount, isOnline });
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return {
    isOnline: state.isOnline,
    pendingCount: state.pendingCount,
    flushQueue: () => SyncManager.flushQueue(),
  };
};
