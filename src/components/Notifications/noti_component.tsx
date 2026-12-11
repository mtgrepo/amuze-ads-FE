import * as React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AdminNotificationsResponse, AdminNotificationType } from "../../dto/response/adminNotifications/adminNotificationsResponse";
import { useMarkAdminNotificationReadCommand } from "../../Composable/Command/adminNotifications/useMarkAdminNotificationReadCommand";
import { useMarkAllAdminNotificationsReadCommand } from "../../Composable/Command/adminNotifications/useMarkAllAdminNotificationsReadCommand";
import { fullDate, KINDS, relativeTime } from "./notification_utils";

type Filter = "all" | "unread" | AdminNotificationType;

const FILTERS: { key: Filter; label: string; test: (n: AdminNotificationsResponse) => boolean }[] = [
    { key: "all", label: "All", test: () => true },
    { key: "unread", label: "Unread", test: (n) => !n.read },
    { key: "ad_review", label: "Ad reviews", test: (n) => n.type === "ad_review" },
    { key: "extension_request", label: "Extensions", test: (n) => n.type === "extension_request" },
    { key: "campaign_ending", label: "Ending soon", test: (n) => n.type === "campaign_ending" },
    { key: "advertiser_signup", label: "Sign-ups", test: (n) => n.type === "advertiser_signup" },
];

const PAGE = 20;

function Tag({ type }: { type: AdminNotificationType }) {
    const kind = KINDS[type] ?? { label: type, className: "bg-muted text-foreground/80" };
    return (
        <span className={cn("inline-flex h-[22px] items-center self-start rounded-[11px] px-2 text-[11px] font-medium", kind.className)}>
            {kind.label}
        </span>
    );
}

/** The admins' shared inbox, the full version of the top-bar bell. Opening a notification marks it read for every admin. */
export function NotiComponent({ data }: { data: AdminNotificationsResponse[] }) {
    const [now] = React.useState(() => Date.now());
    const [filter, setFilter] = React.useState<Filter>("all");
    const [openId, setOpenId] = React.useState<string | null>(null);
    const [limit, setLimit] = React.useState(PAGE);
    const { markRead } = useMarkAdminNotificationReadCommand();
    const { markAllRead, isMarkingAll } = useMarkAllAdminNotificationsReadCommand();

    const test = FILTERS.find((f) => f.key === filter)!.test;
    const shown = data.filter(test);
    const unread = data.filter((n) => !n.read).length;
    const left = shown.length - Math.min(limit, shown.length);
    const loadMore = () => setLimit(limit + PAGE);
    // The list scrolls on its own, so the open message stays put; more load as you reach the bottom.
    const onListScroll = (e: React.UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (left > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 80) loadMore();
    };
    const open = shown.find((n) => n.id === openId) ?? null;

    const select = (n: AdminNotificationsResponse) => {
        setOpenId(n.id);
        if (!n.read) markRead(n.id);
    };

    return (
        <div className="mx-auto flex w-full min-w-0 flex-col gap-[18px] pb-12">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-baseline gap-3">
                    <h1 className="text-[26px] font-semibold tracking-tight">Notifications</h1>
                    {unread > 0 && <span className="text-sm text-muted-foreground"><span className="font-mono tabular-nums">{unread}</span> unread</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                    <div role="group" aria-label="Filter" className="flex flex-wrap gap-0.5 rounded-[9px] bg-muted p-[3px]">
                        {FILTERS.map((f) => {
                            const on = f.key === filter;
                            return (
                                <button
                                    key={f.key}
                                    type="button"
                                    aria-pressed={on}
                                    onClick={() => { setFilter(f.key); setLimit(PAGE); }}
                                    className={cn(
                                        "h-[30px] rounded-[7px] px-3 text-[13px] font-medium text-foreground/70 hover:text-foreground",
                                        on && "bg-card text-foreground shadow-sm ring-1 ring-border"
                                    )}
                                >
                                    {f.label}
                                </button>
                            );
                        })}
                    </div>
                    {unread > 0 && (
                        <Button variant="outline" size="sm" className="h-9 bg-card" disabled={isMarkingAll} onClick={() => markAllRead()}>
                            Mark all read
                        </Button>
                    )}
                </div>
            </header>

            {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-[14px] border bg-card px-5 py-16 text-center">
                    <span className="font-medium">{data.length === 0 ? "No notifications yet" : "Nothing in this view"}</span>
                    <span className="text-sm text-muted-foreground">
                        {data.length === 0 ? "Ads sent for review, extension requests, campaigns ending soon and new sign-ups show up here." : "Try another filter."}
                    </span>
                </div>
            ) : (
                <div className="flex flex-wrap items-start gap-4">
                    <section aria-label="Inbox" className="min-w-0 flex-[1_1_380px] overflow-hidden rounded-[14px] border bg-card">
                        <div key={filter} onScroll={onListScroll} className="max-h-[640px] overflow-y-auto">
                        {shown.slice(0, limit).map((n) => {
                            const current = n.id === open?.id;
                            return (
                                <button
                                    key={n.id}
                                    type="button"
                                    onClick={() => select(n)}
                                    aria-current={current ? "true" : undefined}
                                    className={cn(
                                        "flex w-full gap-3 border-b px-4 py-3.5 text-left last:border-b-0 hover:bg-muted/40",
                                        current && "bg-primary/5 hover:bg-primary/5"
                                    )}
                                >
                                    <span className={cn("mt-1.5 size-2 flex-none rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden="true" />
                                    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
                                        <span className="flex justify-between gap-2.5">
                                            <span className={cn("truncate", n.read ? "font-medium" : "font-semibold")}>{n.title}</span>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">{relativeTime(n.createdAt, now)}</span>
                                        </span>
                                        <span className="truncate text-xs text-muted-foreground">{n.message}</span>
                                        <span className="flex min-w-0 items-center gap-2">
                                            <Tag type={n.type} />
                                            {n.advertiser?.name && <span className="truncate text-xs text-muted-foreground">{n.advertiser.name}</span>}
                                            {!n.read && <span className="sr-only">Unread</span>}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5 border-t px-3.5 py-2.5 text-[13px] text-muted-foreground">
                            <span>
                                Showing <span className="font-mono tabular-nums">{Math.min(limit, shown.length)}</span> of <span className="font-mono tabular-nums">{shown.length}</span>
                            </span>
                            {left > 0 && (
                                <Button variant="outline" size="sm" className="h-8 bg-card text-[13px]" onClick={loadMore}>Show {Math.min(PAGE, left)} more</Button>
                            )}
                        </div>
                    </section>

                    <section aria-label="Message" className="flex min-w-0 flex-[1.4_1_420px] flex-col gap-3.5 rounded-[14px] border bg-card p-[22px]">
                        {open ? (
                            <>
                                <Tag type={open.type} />
                                <h2 className="text-xl font-semibold">{open.title}</h2>
                                <span className="text-xs text-muted-foreground">
                                    {open.advertiser?.name ? `${open.advertiser.name} · ` : ""}{fullDate(open.createdAt)}
                                </span>
                                <p className="whitespace-pre-line leading-relaxed text-foreground/80">{open.message}</p>
                                {(open.adId || open.advertiserId) && (
                                    <div className="flex flex-wrap gap-2.5 border-t pt-3.5">
                                        {open.adId && <Button asChild><Link to={`/ads/${open.adId}`}>{open.type === "ad_review" ? "Review ad" : "Open ad"}</Link></Button>}
                                        {open.advertiserId && (
                                            <Button asChild variant={open.adId ? "outline" : "default"} className={open.adId ? "bg-card" : undefined}>
                                                <Link to={`/advertisers/${open.advertiserId}`}>{open.type === "advertiser_signup" ? "Verify advertiser" : "Open advertiser"}</Link>
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="flex min-h-40 items-center justify-center text-sm text-muted-foreground">Pick a notification to read it</div>
                        )}
                    </section>
                </div>
            )}
        </div>
    );
}
