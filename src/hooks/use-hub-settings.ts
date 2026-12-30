import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getHubSettings, saveHubSettings } from "@/lib/api/settings";
import { queryKeys } from "@/lib/query-keys";
import { SITE_CONFIG } from "@/config/site";
import { DEFAULT_REGISTRY, type RegistryChoices } from "@/config/api-registry";
import type { HubSettings } from "@/types/settings";

export function useHubSettings(options: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: queryKeys.hubSettings(), queryFn: getHubSettings, enabled: options.enabled ?? true });
}

/** The product name from Settings, for signed-in screens. */
export function useProductName(): string {
  const query = useHubSettings();
  return query.data?.settings.branding.productName ?? SITE_CONFIG.name;
}

/** The security register's choices, readable by everyone who adds APIs; the defaults until they load. */
export function useRegistryChoices(): RegistryChoices {
  const query = useHubSettings();
  return query.data?.settings.registry ?? DEFAULT_REGISTRY;
}

/** Saving puts the server's merged settings straight into the cache; priority weights also change request scores. */
export function useSaveHubSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: Partial<HubSettings>) => saveHubSettings(patch),
    onSuccess: (data, patch) => {
      queryClient.setQueryData(queryKeys.hubSettings(), data);
      if (patch.weights) void queryClient.invalidateQueries({ queryKey: queryKeys.requestsAll() });
    },
  });
}
