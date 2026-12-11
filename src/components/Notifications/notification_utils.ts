import type { AdminNotificationsResponse, AdminNotificationType } from "../../dto/response/adminNotifications/adminNotificationsResponse";

export const KINDS: Record<AdminNotificationType, { label: string; className: string }> = {
    ad_review: { label: "Ad review", className: "bg-warning-soft text-warning-soft-foreground" },
    extension_request: { label: "Extension", className: "bg-primary/10 text-primary" },
    campaign_ending: { label: "Ending soon", className: "bg-muted text-foreground/80" },
    advertiser_signup: { label: "Sign-up", className: "bg-info-soft text-info-soft-foreground" },
};

/** Where a notification leads: the ad it is about, else the advertiser. */
export function linkFor(n: Pick<AdminNotificationsResponse, "adId" | "advertiserId">): string | null {
    if (n.adId) return `/ads/${n.adId}`;
    if (n.advertiserId) return `/advertisers/${n.advertiserId}`;
    return null;
}

/** "10 min ago", "3 hours ago", then "Sun, 1 Nov" once it's older than a day. */
export function relativeTime(iso: string, now: number): string {
    const then = new Date(iso).getTime();
    const mins = Math.floor((now - then) / 60_000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export const fullDate = (iso: string) =>
    new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
