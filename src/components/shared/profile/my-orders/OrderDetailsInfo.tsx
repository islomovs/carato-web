"use client";

import { MyOrderItem } from "@/services/order";
import { createAtmosPayment } from "@/services/atmos";
import { closePaymentTab, openPaymentTab, sendPaymentTab } from "@/lib/paymentTab";
import OrderInfoRow from "./OrderInfoRow";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";
import { getStatusConfig, isWithCourier } from "./orderStatus";
import DeliveryCodeBlock from "./DeliveryCodeBlock";
import OrderTimeline from "./OrderTimeline";

function formatDate(iso: string) {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

function formatDateTime(iso: string) {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${day}.${month}.${year}, ${hours}:${minutes}`;
}

interface OrderDetailsInfoProps {
  order: MyOrderItem;
}

export default function OrderDetailsInfo({ order }: OrderDetailsInfoProps) {
  const t = useTranslations("profile");
  const tCheckout = useTranslations("checkout");
  const [paying, setPaying] = useState(false);

  const statusConfig = getStatusConfig(order.status);
  const statusLabel = t(`orderStatuses.${statusConfig.labelKey}`);
  const statusHint = statusConfig.hintKey ? t(`orderStatusHints.${statusConfig.hintKey}`) : null;
  const showDeliveryCode = isWithCourier(order.status) && !!order.deliveryCode;

  const canPay =
    !order.isPaid &&
    order.paymentType?.toUpperCase() === "ATMOS" &&
    order.status?.toLowerCase() !== "cancelled";

  const handlePay = async () => {
    // Payment opens in a new tab — opened now, inside the click, so it isn't blocked
    const tab = openPaymentTab();
    // Use existing checkoutUrl if present, otherwise generate one
    if (order.checkoutUrl) {
      if (!sendPaymentTab(tab, order.checkoutUrl)) window.location.href = order.checkoutUrl;
      return;
    }
    setPaying(true);
    try {
      const res = await createAtmosPayment(order.id);
      const redirectUrl = res?.checkoutUrl || res?.redirectUrl;
      if (redirectUrl) {
        if (!sendPaymentTab(tab, redirectUrl)) window.location.href = redirectUrl;
      } else {
        closePaymentTab(tab);
        toast.error(t("noPaymentLink"));
      }
    } catch {
      closePaymentTab(tab);
      toast.error(t("paymentError"));
    } finally {
      setPaying(false);
    }
  };

  return (
    <>
      {/* Delivery code — only while the order is with the courier */}
      {showDeliveryCode && (
        <DeliveryCodeBlock
          code={order.deliveryCode as string}
          courierName={order.courierName}
          courierPhone={order.courierPhone}
          className="mx-4 mt-4 md:mx-0 md:mt-0"
        />
      )}

      <div>
        <OrderInfoRow
          label={t("status")}
          value={
            <span className="flex items-center gap-2">
              <span className={`rounded-full w-2 h-2 ${statusConfig.color}`} />
              {statusLabel}
            </span>
          }
        />
        {statusHint && (
          <p className="px-4 md:px-0 pt-3 font-light text-sm text-[#4B5565]">{statusHint}</p>
        )}
        <OrderTimeline status={order.status} isPaid={order.isPaid} history={order.statusHistory} />
        <OrderInfoRow label={t("date")} value={formatDate(order.createdTime)} />
        <OrderInfoRow label={t("fullName")} value={order.fullName} />
        <OrderInfoRow label={t("phone")} value={order.phone} />
        <OrderInfoRow
          label={t("deliveryAddress")}
          value={`${order.address}${
            order.apartmentNumber ? `, ${t("addressParts.apartment", { value: order.apartmentNumber })}` : ""
          }${order.entrance ? `, ${t("addressParts.entrance", { value: order.entrance })}` : ""}${
            order.floor ? `, ${t("addressParts.floor", { value: order.floor })}` : ""
          }`}
        />
        <OrderInfoRow
          label={t("deliveryMethod")}
          value={
            tCheckout.has(`deliveryTypes.${order.deliveryType}`)
              ? tCheckout(`deliveryTypes.${order.deliveryType}`)
              : order.deliveryType
          }
        />
        <OrderInfoRow
          label={t("preferredDeliveryTime")}
          value={
            order.deliveryPreferredTime
              ? formatDateTime(order.deliveryPreferredTime)
              : "-"
          }
        />
      </div>
      <div>
        <OrderInfoRow
          label={t("paymentStatus")}
          value={
            <span className="flex items-center gap-2">
              <span
                className={`rounded-full w-2 h-2 ${order.isPaid ? "bg-[#17B26A]" : "bg-gray-500"}`}
              />
              {order.isPaid ? t("paid") : t("notPaid")}
            </span>
          }
        />
        <OrderInfoRow
          label={t("totalAmount")}
          value={`${order.totalSum} ${t("uzs")}`}
        />
        <OrderInfoRow label={t("comment")} value={order.comment || "-"} />
        {order.promocode && (
          <OrderInfoRow
            label={t("promocode")}
            value={`${order.promocode.code} -${order.promocode.discountPrice} ${t("uzs")}`}
          />
        )}

        {canPay && (
          <Button
            type="button"
            onClick={handlePay}
            disabled={paying}
            className="mt-4 w-full h-[52px] uppercase font-medium text-sm bg-black text-white rounded-[10px] hover:bg-white hover:text-black border border-black cursor-pointer disabled:opacity-50 mx-4 md:mx-0 w-[calc(100%-32px)] md:w-full"
          >
            {paying ? t("payOrderPending") : t("payOrder")}
          </Button>
        )}
      </div>
    </>
  );
}
