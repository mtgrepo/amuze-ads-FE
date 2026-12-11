import { AxiosError } from "axios";
import axiosInstance from "../../httpClient";

function fail(error: unknown, fallback: string): never {
    if (error instanceof AxiosError) {
        const message = error.response?.data?.message;
        throw new Error((Array.isArray(message) ? message.join("; ") : message) || fallback);
    }
    throw new Error("An unexpected error occurred");
}

export const getAdminNotifications = async () => {
    try {
        const response = await axiosInstance.get("/admin-notifications");
        return response.data;
    } catch (error) {
        fail(error, "Failed to fetch notifications");
    }
};

export const markAdminNotificationRead = async (id: string) => {
    try {
        const response = await axiosInstance.patch(`/admin-notifications/${id}/read`);
        return response.data;
    } catch (error) {
        fail(error, "Failed to mark notification as read");
    }
};

export const markAllAdminNotificationsRead = async () => {
    try {
        const response = await axiosInstance.patch("/admin-notifications/read-all");
        return response.data;
    } catch (error) {
        fail(error, "Failed to mark notifications as read");
    }
};
