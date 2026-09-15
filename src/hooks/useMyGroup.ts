import { useQuery } from "@tanstack/react-query";
import { fetchSheet } from "@/api/client";
import { DB_SHEETS } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { YouthRecord } from "@/types";

export const useMyGroup = (servantId: string | number | undefined) => {
  return useQuery<YouthRecord[], Error>({
    queryKey: QUERY_KEYS.youthByServant(servantId || ""),
    queryFn: async () => {
      if (!servantId) return [];
      const allYouth = await fetchSheet<YouthRecord>(DB_SHEETS.youth);
      const target = String(servantId).trim().replace(/\s+/g, "");

      return allYouth.filter((y) => {
        const youthServantId = String(y.servant_id).trim().replace(/\s+/g, "");
        return youthServantId === target;
      });
    },
    enabled: !!servantId,
  });
};
