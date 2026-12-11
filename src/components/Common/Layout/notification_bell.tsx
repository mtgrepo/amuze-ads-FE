import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { formatDistanceToNow } from "date-fns"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useAdminNotificationsQuery } from "../../../Composable/Query/adminNotifications/useAdminNotificationsQuery"
import { useMarkAdminNotificationReadCommand } from "../../../Composable/Command/adminNotifications/useMarkAdminNotificationReadCommand"
import { useMarkAllAdminNotificationsReadCommand } from "../../../Composable/Command/adminNotifications/useMarkAllAdminNotificationsReadCommand"
import { linkFor } from "../../Notifications/notification_utils"
import type { AdminNotificationsResponse } from "../../../dto/response/adminNotifications/adminNotificationsResponse"

const PREVIEW = 5

/** The top-bar bell: the latest of the admins' shared notifications, the same list as the Notifications page. */
export function NotificationBell() {
    const [open, setOpen] = useState(false)
    const navigate = useNavigate()
    const { notifications } = useAdminNotificationsQuery()
    const { markRead } = useMarkAdminNotificationReadCommand()
    const { markAllRead } = useMarkAllAdminNotificationsReadCommand()
    const unread = notifications.filter((n) => !n.read).length

    const openOne = (n: AdminNotificationsResponse) => {
        if (!n.read) markRead(n.id)
        setOpen(false)
        navigate(linkFor(n) ?? "/notifications")
    }

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
                    <Bell className="size-[18px]" />
                    {unread > 0 && (
                        <span className="absolute right-0 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-destructive px-1 font-mono text-[10px] font-semibold text-white">
                            {unread > 99 ? "99+" : unread}
                        </span>
                    )}
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-[min(380px,calc(100vw-32px))] overflow-hidden rounded-[14px] p-0">
                <div className="flex items-center justify-between gap-2.5 border-b px-4 py-3.5">
                    <span className="font-semibold">Notifications</span>
                    {unread > 0 && (
                        <button type="button" onClick={() => markAllRead()} className="text-[13px] font-medium text-primary hover:underline">Mark all read</button>
                    )}
                </div>
                {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">You're all caught up</div>
                ) : notifications.slice(0, PREVIEW).map((n) => (
                    <button key={n.id} type="button" onClick={() => openOne(n)} className="flex w-full gap-3 border-b px-4 py-3 text-left text-foreground hover:bg-muted/60">
                        <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} aria-hidden="true" />
                        <span className="flex min-w-0 flex-col gap-[3px]">
                            <span className={cn("text-sm leading-snug", !n.read && "font-semibold")}>{n.title}</span>
                            <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                                {!n.read && <span className="sr-only"> (unread)</span>}
                            </span>
                        </span>
                    </button>
                ))}
                <Link to="/notifications" onClick={() => setOpen(false)} className="block bg-muted/50 px-4 py-3 text-center text-[13px] font-medium text-primary hover:underline">
                    See all notifications
                </Link>
            </PopoverContent>
        </Popover>
    )
}
