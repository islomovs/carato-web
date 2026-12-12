"use client";

import { useTranslations } from "next-intl";

interface DeliveryCodeBlockProps {
  code: string;
  courierName?: string | null;
  courierPhone?: string | null;
  className?: string;
}

/** Shown only while the order is with the courier: the client tells this code to the courier. */
export default function DeliveryCodeBlock({
  code,
  courierName,
  courierPhone,
  className = "",
}: DeliveryCodeBlockProps) {
  const t = useTranslations("profile");
  const tel = courierPhone ? courierPhone.replace(/[^\d+]/g, "") : "";

  return (
    <div
      className={`rounded-[8px] border border-[#FDB022] bg-[#FFFAEB] px-4 py-4 md:px-6 flex flex-col gap-3 ${className}`}
    >
      <div className="flex flex-col gap-1">
        <p className="font-medium text-sm text-black">{t("deliveryCode.title")}</p>
        <p
          className="font-semibold text-[32px] leading-[40px] tracking-[0.3em] text-black tabular-nums"
          aria-label={t("deliveryCode.title")}
        >
          {code}
        </p>
        <p className="font-light text-sm text-[#4B5565]">{t("deliveryCode.hint")}</p>
      </div>

      {(courierName || courierPhone) && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#FEDF89] pt-3 text-sm">
          <span className="font-medium">{t("deliveryCode.courier")}:</span>
          {courierName && <span className="font-light">{courierName}</span>}
          {courierPhone && (
            <a href={`tel:${tel}`} className="font-normal underline underline-offset-2 whitespace-nowrap">
              {courierPhone}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
