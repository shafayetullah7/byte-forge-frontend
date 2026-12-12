import type { OrderStatusHistoryDetail } from "~/lib/api/types/order.types";
import type { TimelineEvent } from "./OrderTimeline";

export function formatCurrency(amount: string): string {
  return `\u09f3${parseFloat(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export { formatFullDate, formatTime } from "~/lib/utils/date-format";

export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export { formatTime as formatHour } from "~/lib/utils/date-format";

export function buildTimelineFromHistory(
  history: OrderStatusHistoryDetail[],
  getStatusLabel?: (status: string) => string,
): TimelineEvent[] {
  if (history.length === 0) return [];

  return history.map((h, i) => ({
    id: h.id,
    status: h.toStatus,
    title: getStatusLabel
      ? getStatusLabel(h.toStatus)
      : h.toStatus.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    description: h.notes ?? `Order status changed to ${h.toStatus.replace(/_/g, " ").toLowerCase()}`,
    timestamp: h.createdAt,
    isCompleted: i < history.length - 1,
    isCurrent: i === history.length - 1,
    actorLabel: h.actorLabel ?? null,
  }));
}
