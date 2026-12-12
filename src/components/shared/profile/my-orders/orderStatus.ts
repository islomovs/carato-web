// Single source of truth for order statuses in "My orders" (card + details + timeline).
// Values come from the backend enum (OrdersRequest.orderStatus in /v3/api-docs).

export const ORDER_STATUSES = [
  "NEW",
  "IN_ASSEMBLY",
  "READY_FOR_DELIVERY",
  "DELIVERING",
  "NOT_DELIVERED",
  "RETURNED_TO_WAREHOUSE",
  "DELIVERED",
  "DONE",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

type StatusConfig = {
  /** key under profile.orderStatuses.* */
  labelKey: string;
  /** Tailwind bg class for the status dot */
  color: string;
  /** key under profile.orderStatusHints.* — extra explanation for the client */
  hintKey?: string;
};

export const ORDER_STATUS_CONFIG: Record<OrderStatus, StatusConfig> = {
  NEW: { labelKey: "NEW", color: "bg-gray-500" },
  IN_ASSEMBLY: { labelKey: "IN_ASSEMBLY", color: "bg-blue-500" },
  READY_FOR_DELIVERY: { labelKey: "READY_FOR_DELIVERY", color: "bg-indigo-500", hintKey: "READY_FOR_DELIVERY" },
  DELIVERING: { labelKey: "DELIVERING", color: "bg-orange-500" },
  NOT_DELIVERED: { labelKey: "NOT_DELIVERED", color: "bg-red-600", hintKey: "NOT_DELIVERED" },
  RETURNED_TO_WAREHOUSE: { labelKey: "RETURNED_TO_WAREHOUSE", color: "bg-amber-500", hintKey: "RETURNED_TO_WAREHOUSE" },
  DELIVERED: { labelKey: "DELIVERED", color: "bg-green-500" },
  DONE: { labelKey: "DONE", color: "bg-green-500" },
  CANCELLED: { labelKey: "CANCELLED", color: "bg-red-600" },
};

/** Unknown/missing status → neutral "In processing" (never "New"). */
export const UNKNOWN_STATUS_CONFIG: StatusConfig = { labelKey: "UNKNOWN", color: "bg-gray-400" };

export function normalizeStatus(status?: string | null): OrderStatus | null {
  const s = (status ?? "").trim().toUpperCase();
  return (ORDER_STATUSES as readonly string[]).includes(s) ? (s as OrderStatus) : null;
}

export function getStatusConfig(status?: string | null): StatusConfig {
  const s = normalizeStatus(status);
  return s ? ORDER_STATUS_CONFIG[s] : UNKNOWN_STATUS_CONFIG;
}

/** The courier has the order and the client must tell them the code. */
export function isWithCourier(status?: string | null): boolean {
  return normalizeStatus(status) === "DELIVERING";
}

// ── Timeline ────────────────────────────────────────────────────────────────

export type TimelineStepId = "PAID" | "IN_ASSEMBLY" | "READY_FOR_DELIVERY" | "DELIVERING" | "DELIVERED";

/** Happy-path steps, in order. labelKey under profile.timeline.* */
export const TIMELINE_STEPS: TimelineStepId[] = [
  "PAID",
  "IN_ASSEMBLY",
  "READY_FOR_DELIVERY",
  "DELIVERING",
  "DELIVERED",
];

/** Statuses that end the happy path; shown highlighted instead of the remaining steps. */
export const EXCEPTION_STATUSES: OrderStatus[] = ["NOT_DELIVERED", "RETURNED_TO_WAREHOUSE", "CANCELLED"];

/** How far along the happy path a status is (index into TIMELINE_STEPS), -1 = not started. */
export function stepIndexOfStatus(status: OrderStatus | null): number {
  switch (status) {
    case "IN_ASSEMBLY":
      return 1;
    case "READY_FOR_DELIVERY":
      return 2;
    case "DELIVERING":
      return 3;
    case "DELIVERED":
    case "DONE":
      return 4;
    default:
      return -1;
  }
}
