import { useState, useEffect, useCallback } from "react";
import NetInfo, { NetInfoState, NetInfoStateType } from "@react-native-community/netinfo";

export interface NetworkStatus {
  isOnline: boolean;
  isConnected: boolean | null;
  isInternetReachable: boolean | null;
  connectionType: NetInfoStateType;
  checkConnection: () => Promise<boolean>;
}

/**
 * Custom hook monitoring real-time network connectivity.
 * Returns boolean flags indicating if the device is connected to the internet.
 */
export const useNetworkStatus = (): NetworkStatus => {
  const [networkState, setNetworkState] = useState<{
    isConnected: boolean | null;
    isInternetReachable: boolean | null;
    connectionType: NetInfoStateType;
  }>({
    isConnected: true,
    isInternetReachable: true,
    connectionType: NetInfoStateType.unknown,
  });

  const updateState = (state: NetInfoState) => {
    setNetworkState({
      isConnected: state.isConnected,
      isInternetReachable: state.isInternetReachable,
      connectionType: state.type,
    });
  };

  useEffect(() => {
    // Initial check
    NetInfo.fetch().then(updateState);

    // Subscribe to network state changes
    const unsubscribe = NetInfo.addEventListener(updateState);

    return () => {
      unsubscribe();
    };
  }, []);

  const checkConnection = useCallback(async (): Promise<boolean> => {
    const state = await NetInfo.fetch();
    updateState(state);
    return Boolean(state.isConnected && state.isInternetReachable !== false);
  }, []);

  const isOnline = Boolean(
    networkState.isConnected && networkState.isInternetReachable !== false
  );

  return {
    isOnline,
    isConnected: networkState.isConnected,
    isInternetReachable: networkState.isInternetReachable,
    connectionType: networkState.connectionType,
    checkConnection,
  };
};
