import { useMemo, useCallback } from "react";
import { useYouthList } from "./useYouthList";
import { YouthRecord } from "@/types";

export interface YouthMapResult {
  youthMap: Record<string, YouthRecord>;
  youthList: YouthRecord[];
  getYouth: (id: string | number | undefined | null) => YouthRecord | undefined;
  getYouthName: (id: string | number | undefined | null, fallback?: string) => string;
  isLoading: boolean;
  isError: boolean;
  refetch: () => Promise<any>;
}

/**
 * Custom hook converting the fetched Youth list into a high-performance
 * O(1) hash map dictionary keyed by youth ID (as string).
 *
 * Utilizes useMemo so recalculation occurs strictly when the underlying
 * React Query YouthList data changes.
 */
export const useYouthMap = (): YouthMapResult => {
  const { data: youthList = [], isLoading, isError, refetch } = useYouthList();

  const youthMap = useMemo(() => {
    const map: Record<string, YouthRecord> = Object.create(null);
    for (let i = 0; i < youthList.length; i++) {
      const youth = youthList[i];
      if (youth && youth.id !== undefined && youth.id !== null) {
        map[String(youth.id)] = youth;
      }
    }
    return map;
  }, [youthList]);

  const getYouth = useCallback(
    (id: string | number | undefined | null): YouthRecord | undefined => {
      if (id === undefined || id === null || id === "") return undefined;
      return youthMap[String(id)];
    },
    [youthMap]
  );

  const getYouthName = useCallback(
    (id: string | number | undefined | null, fallback?: string): string => {
      if (id === undefined || id === null || id === "") {
        return fallback || "-";
      }
      const item = youthMap[String(id)];
      if (item && item.name) {
        return item.name;
      }
      return fallback || `مخدوم #${id}`;
    },
    [youthMap]
  );

  return {
    youthMap,
    youthList,
    getYouth,
    getYouthName,
    isLoading,
    isError,
    refetch,
  };
};
