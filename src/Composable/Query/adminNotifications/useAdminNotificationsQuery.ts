import { useQuery } from "@tanstack/react-query";
import { getAdminNotifications } from "../../../http/apis/adminNotifications/adminNotificationsApi";
import type { AdminNotificationsResponse } from "../../../dto/response/adminNotifications/adminNotificationsResponse";

export const ADMIN_NOTIFICATIONS_KEY = ["admin-notifications"];

/** Shared by the top-bar bell and the Notifications page, so both always show the same list. */
export const useAdminNotificationsQuery = () => {
    const { data, isLoading, isError } = useQuery<{ data: AdminNotificationsResponse[] }>({
        queryKey: ADMIN_NOTIFICATIONS_KEY,
        queryFn: getAdminNotifications,
        // New sign-ups, payments and requests arrive without the admin doing anything.
        refetchInterval: 60_000,
    });
    return { notifications: data?.data ?? [], isLoading, isError };
};
