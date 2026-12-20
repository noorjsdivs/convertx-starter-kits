import { useQuery } from "@tanstack/react-query";

import { checkProcessingDependencies, getAppInfo, getSystemInfo } from "@/services/system";

import { useIsDesktop } from "./use-platform";

export const queryKeys = {
  appInfo: ["app-info"] as const,
  systemInfo: ["system-info"] as const,
  dependencies: ["dependencies"] as const,
};

export function useAppInfo() {
  const enabled = useIsDesktop();
  return useQuery({
    queryKey: queryKeys.appInfo,
    queryFn: getAppInfo,
    enabled,
    staleTime: Infinity,
  });
}

export function useSystemInfo() {
  const enabled = useIsDesktop();
  return useQuery({
    queryKey: queryKeys.systemInfo,
    queryFn: getSystemInfo,
    enabled,
    staleTime: 60_000,
  });
}

/**
 * FFmpeg/FFprobe status. Discovery runs FFmpeg once (`-version`) to verify it,
 * so the result is cached; `refetch` re-runs discovery on demand.
 */
export function useDependencies() {
  const enabled = useIsDesktop();
  return useQuery({
    queryKey: queryKeys.dependencies,
    queryFn: checkProcessingDependencies,
    enabled,
    staleTime: Infinity,
  });
}
