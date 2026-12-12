"use client";

import { useTranslations } from "next-intl";
import { OrderStatusHistoryItem } from "@/services/order";
import {
  EXCEPTION_STATUSES,
  OrderStatus,
  TIMELINE_STEPS,
  TimelineStepId,
  normalizeStatus,
  stepIndexOfStatus,
} from "./orderStatus";

function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${d.getFullYear()}, ${hours}:${minutes}`;
}

interface OrderTimelineProps {
  status: string;
  isPaid: boolean;
  history?: OrderStatusHistoryItem[] | null;
}

type Row = {
  key: string;
  label: string;
  time?: string;
  state: "done" | "current" | "future" | "exception";
};

export default function OrderTimeline({ status, isPaid, history }: OrderTimelineProps) {
  const t = useTranslations("profile");
  const current = normalizeStatus(status);

  // Latest time each status was entered (history is the backend's status log)
  const timeOf = new Map<string, string>();
  for (const h of [...(history ?? [])].sort(
    (a, b) => new Date(a.time).getTime() - new Date(b.time).getTime(),
  )) {
    const s = (h.status ?? "").toUpperCase();
    if (s && h.time) timeOf.set(s, h.time);
  }

  const stepTime = (step: TimelineStepId): string | undefined => {
    if (step === "DELIVERED") return timeOf.get("DELIVERED") ?? timeOf.get("DONE");
    return timeOf.get(step); // PAID only has a time if the backend logs a PAID entry
  };

  const isException = !!current && EXCEPTION_STATUSES.includes(current);

  // Furthest happy-path step reached: from the current status, or (after an exception) from history
  let reached = stepIndexOfStatus(current);
  if (isException || reached < 0) {
    for (const s of timeOf.keys()) {
      reached = Math.max(reached, stepIndexOfStatus(normalizeStatus(s)));
    }
  }
  // Payment counts as reached once paid, or once later steps happened
  const paidDone = isPaid || reached >= 1;
  if (paidDone) reached = Math.max(reached, 0);

  const rows: Row[] = [];
  TIMELINE_STEPS.forEach((step, i) => {
    const done = i <= reached;
    if (isException && !done) return; // exception replaces the remaining steps
    const isLast = i === reached;
    rows.push({
      key: step,
      label: t(`timeline.${step}`),
      time: done ? stepTime(step) : undefined,
      // DELIVERED/DONE is a finished state, not "in progress"
      state: !done ? "future" : isLast && !isException && step !== "DELIVERED" ? "current" : "done",
    });
  });

  if (isException && current) {
    rows.push({
      key: current,
      label: t(`orderStatuses.${current as OrderStatus}`),
      time: timeOf.get(current),
      state: "exception",
    });
  }

  return (
    <ol className="flex flex-col px-4 md:px-0 py-4" aria-label={t("timeline.title")}>
      {rows.map((row, i) => {
        const last = i === rows.length - 1;
        const dot =
          row.state === "exception"
            ? "bg-red-600 ring-4 ring-red-100"
            : row.state === "current"
              ? "bg-black ring-4 ring-gray-200"
              : row.state === "done"
                ? "bg-black"
                : "bg-white border border-[#CDD5DF]";
        const line = rows[i + 1] && rows[i + 1].state !== "future" ? "bg-black" : "bg-[#E3E8EF]";
        const text =
          row.state === "future"
            ? "text-[#9AA4B2]"
            : row.state === "exception"
              ? "text-red-600 font-medium"
              : row.state === "current"
                ? "text-black font-medium"
                : "text-black";

        return (
          <li key={row.key} className="flex gap-3">
            {/* Dot + connector */}
            <div className="flex flex-col items-center">
              <span className={`mt-[5px] w-[10px] h-[10px] rounded-full flex-shrink-0 ${dot}`} />
              {!last && <span className={`w-[2px] flex-1 min-h-[24px] ${line}`} />}
            </div>
            {/* Label + time */}
            <div className={`flex flex-1 flex-wrap justify-between gap-x-3 ${last ? "" : "pb-4"}`}>
              <span className={`text-sm ${text}`}>{row.label}</span>
              {row.time && (
                <span className="text-sm font-light text-[#697586] whitespace-nowrap">
                  {formatDateTime(row.time)}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
