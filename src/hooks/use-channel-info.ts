import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { WSO2_SOURCE_DESCRIPTIONS, WSO2_SOURCE_NOTES, type Wso2Source } from "@/config/wso2-sources";
import { listChannelInfo, updateChannelInfo } from "@/lib/api/channels";
import { formatOwnerSummary } from "@/lib/channel-owners";
import type { UpdateChannelInfoPayload } from "@/types/channels";

const CHANNEL_INFO_QUERY_KEY = ["channel-info"] as const;

/**
 * Saved channel details, keyed by source id. `fresh` refetches every time the
 * component mounts (for the Settings editor); hover text reuses a recent copy.
 */
export function useChannelInfo({ fresh = false }: { fresh?: boolean } = {}) {
  return useQuery({
    queryKey: CHANNEL_INFO_QUERY_KEY,
    queryFn: async () => {
      const { channels } = await listChannelInfo();
      const bySource = Object.fromEntries(channels.map((c) => [c.source, c]));
      // Details saved while SmartBranch was a placeholder are under its old id.
      if (!bySource.transaction_log && bySource.smartBranch) {
        bySource.transaction_log = { ...bySource.smartBranch, source: "transaction_log" };
      }
      return bySource;
    },
    staleTime: 60_000,
    refetchOnMount: fresh ? "always" : true,
  });
}

/**
 * A source's description for hover text: the admin-saved one, else the built-in
 * one from `WSO2_SOURCE_DESCRIPTIONS` (also while loading or if the call fails),
 * followed by the source's caveat from `WSO2_SOURCE_NOTES`, if it has one.
 */
export function useSourceDescription() {
  const { data } = useChannelInfo();
  return useCallback(
    (source: Wso2Source) =>
      [data?.[source]?.description || WSO2_SOURCE_DESCRIPTIONS[source], WSO2_SOURCE_NOTES[source]]
        .filter(Boolean)
        .join(" · "),
    [data],
  );
}

/** A source's owners for hover text, e.g. "Abebe Kebede, Hana T. +1"; "—" when none or not loaded. */
export function useSourceOwners() {
  const { data } = useChannelInfo();
  return useCallback((source: Wso2Source) => formatOwnerSummary(data?.[source]?.owners), [data]);
}

export function useUpdateChannelInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ source, payload }: { source: string; payload: UpdateChannelInfoPayload }) =>
      updateChannelInfo(source, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CHANNEL_INFO_QUERY_KEY });
    },
  });
}
