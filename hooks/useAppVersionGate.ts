import Constants from "expo-constants";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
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
            const { data, error } = await supabase
                .from("app_version_requirements")
                .select(
                    "min_supported_version, latest_version, update_message, store_url_ios, store_url_android",
                )
                .eq("id", 1)
                .single();
            if (error) throw error;
            return data as AppVersionRequirements;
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
