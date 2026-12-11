export type AdminNotificationType = "ad_review" | "extension_request" | "campaign_ending" | "advertiser_signup";

/** An alert in the admins' shared inbox. `read` is shared: one admin reading it marks it read for all. */
export interface AdminNotificationsResponse {
    id: string;
    type: AdminNotificationType;
    title: string;
    message: string;
    advertiserId: string | null;
    campaignId: string | null;
    adId: string | null;
    read: boolean;
    createdAt: string;
    advertiser: { id: string; name: string; type: string } | null;
}
