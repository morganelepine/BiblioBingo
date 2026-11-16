import Constants from "expo-constants";
import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "../lib/api";
import { isVersionBelow } from "../lib/version";
import { AppVersionRequirements } from "../types";

const APP_VERSION_KEY = ["app-version-requirements"] as const;

export type AppVersionGateStatus =
    | "ok"
    | "update-required"
    | "update-recommended";

export function useAppVersionGate() {
    const { data, isPending } = useQuery({
        queryKey: APP_VERSION_KEY,
        queryFn: async () => {
            try {
                return await api<AppVersionRequirements>("GET", "/app-version");
            } catch (error) {
                // Not configured yet: no gate.
                if (error instanceof ApiError && error.status === 404) return null;
                throw error;
            }
        },
        staleTime: 1000 * 60 * 15,
    });

    const currentVersion = Constants.expoConfig?.version ?? "1.0.0";

    let status: AppVersionGateStatus = "ok";
    if (data) {
        if (isVersionBelow(currentVersion, data.min_supported_version)) {
            status = "update-required";
        } else if (isVersionBelow(currentVersion, data.latest_version)) {
            status = "update-recommended";
        }
    }

    return { status, requirements: data, isPending };
}
