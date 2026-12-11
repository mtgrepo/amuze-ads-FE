import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { markAllAdminNotificationsRead } from "../../../http/apis/adminNotifications/adminNotificationsApi";
import { ADMIN_NOTIFICATIONS_KEY } from "../../Query/adminNotifications/useAdminNotificationsQuery";
import type { AdminNotificationsResponse } from "../../../dto/response/adminNotifications/adminNotificationsResponse";

export const useMarkAllAdminNotificationsReadCommand = () => {
    const qc = useQueryClient();
    const mutation = useMutation({
        mutationFn: markAllAdminNotificationsRead,
        onMutate: () => {
            qc.setQueryData<{ data: AdminNotificationsResponse[] }>(ADMIN_NOTIFICATIONS_KEY, (old) =>
                old ? { ...old, data: old.data.map((n) => ({ ...n, read: true })) } : old
            );
        },
        onError: (error: Error) => toast.error(error.message),
        onSettled: () => qc.invalidateQueries({ queryKey: ADMIN_NOTIFICATIONS_KEY }),
    });
    return { markAllRead: mutation.mutate, isMarkingAll: mutation.isPending };
};
