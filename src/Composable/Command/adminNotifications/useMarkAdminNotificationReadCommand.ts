import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { markAdminNotificationRead } from "../../../http/apis/adminNotifications/adminNotificationsApi";
import { ADMIN_NOTIFICATIONS_KEY } from "../../Query/adminNotifications/useAdminNotificationsQuery";
import type { AdminNotificationsResponse } from "../../../dto/response/adminNotifications/adminNotificationsResponse";

export const useMarkAdminNotificationReadCommand = () => {
    const qc = useQueryClient();
    const mutation = useMutation({
        mutationFn: (id: string) => markAdminNotificationRead(id),
        // Clear the dot at once; the refetch confirms it.
        onMutate: (id) => {
            qc.setQueryData<{ data: AdminNotificationsResponse[] }>(ADMIN_NOTIFICATIONS_KEY, (old) =>
                old ? { ...old, data: old.data.map((n) => (n.id === id ? { ...n, read: true } : n)) } : old
            );
        },
        onError: (error: Error) => toast.error(error.message),
        onSettled: () => qc.invalidateQueries({ queryKey: ADMIN_NOTIFICATIONS_KEY }),
    });
    return { markRead: mutation.mutate };
};
