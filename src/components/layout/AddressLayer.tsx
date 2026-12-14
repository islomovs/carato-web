"use client";

import { Button } from "../ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { TextField } from "../shared/TextField";
import FeedbackInput from "../shared/feedback/FeedbackInput";
import PageHeader from "../shared/PageHeader";
import useLockScroll from "@/hooks/useLockScroll";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import YandexMap from "../shared/YandexMap";
import { SIDE_LAYER_TRANSITION } from "./sideLayerTransition";

type AddressValues = {
  address: string;
  apartmentNumber: string;
  entrance: string;
  floor: string;
  comment: string;
};

type AddressLayerProps = {
  open: boolean;
  onClose: () => void;
  onSelect: (values: AddressValues) => void;
  initialValues?: Partial<AddressValues>;
};

export default function AddressLayer({
  open,
  onClose,
  onSelect,
  initialValues,
}: AddressLayerProps) {
  const t = useTranslations("checkout");
  const {
    register,
    getValues,
    setValue,
    watch,
    reset,
    formState: { errors },
    trigger,
  } = useForm<AddressValues>({
    defaultValues: {
      address: initialValues?.address ?? "",
      apartmentNumber: initialValues?.apartmentNumber ?? "",
      entrance: initialValues?.entrance ?? "",
      floor: initialValues?.floor ?? "",
      comment: initialValues?.comment ?? "",
    },
  });

  // Re-sync form whenever the layer opens (profile data may have loaded after mount)
  useEffect(() => {
    if (open) {
      reset({
        address: initialValues?.address ?? "",
        apartmentNumber: initialValues?.apartmentNumber ?? "",
        entrance: initialValues?.entrance ?? "",
        floor: initialValues?.floor ?? "",
        comment: initialValues?.comment ?? "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const commentValue = watch("comment");

  const handleConfirm = async () => {
    const isValid = await trigger("address");

    if (!isValid) return;

    onSelect(getValues());
  };

  // Keep the page locked until the close animation has finished — unlocking mid-exit
  // reflows the page underneath and makes the slide-out stutter on mobile.
  const [locked, setLocked] = useState(open);
  useEffect(() => {
    if (open) setLocked(true);
  }, [open]);
  useLockScroll(locked);

  // The Yandex map is heavy to create; mount it only once the slide-in has finished,
  // so it doesn't stall the animation (a same-sized placeholder holds its place).
  const [mapReady, setMapReady] = useState(false);
  useEffect(() => {
    if (!open) setMapReady(false);
  }, [open]);

  // Render into <body> so the panel is fixed to the viewport, not to the scrolled checkout container
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence onExitComplete={() => setLocked(false)}>
      {open && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 bg-[#00000040] z-[55] mb-0"
            onClick={onClose}
          />

          <motion.div
            key="address-layer"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={SIDE_LAYER_TRANSITION}
            style={{ willChange: "transform" }}
            onAnimationComplete={() => {
              if (open) setMapReady(true);
            }}
            className="fixed inset-0 md:top-4 md:right-4 md:bottom-4 md:left-auto
            md:rounded-[8px] flex z-[60] bg-white overflow-hidden md:justify-end mb-0"
          >
            <div className="w-full md:w-[520px] md:mx-0 h-full bg-white flex flex-col">
              <PageHeader
                title={t("address")}
                onBack={onClose}
                onClose={onClose}
                centeredTitle={true}
                absoluteClose={true}
                className="md:px-10 md:pt-10 md:pb-5"
              />

              {/* content */}
              <div className="flex-1 overflow-auto px-4 pt-8 pb-[120px] space-y-6 md:px-10 md:py-5">
                <div className="w-full h-fit md:h-fit overflow-hidden mb-6">
                  {mapReady ? (
                    <YandexMap
                      onLocationChange={(location) => {
                        // When user selects a location on the map, populate the address field
                        setValue("address", location.address);
                      }}
                    />
                  ) : (
                    <div className="w-full h-[300px] md:h-[360px] bg-[#F8FAFC] animate-pulse" />
                  )}
                </div>

                <TextField
                  label={t("address")}
                  isRequired
                  placeholder={t("addressPlaceholder")}
                  error={errors.address?.message}
                  {...register("address", {
                    required: t("errors.addressRequired"),
                  })}
                />

                <TextField
                  label={t("apartmentNumber")}
                  placeholder={t("apartmentNumberPlaceholder")}
                  {...register("apartmentNumber")}
                />

                <TextField
                  label={t("entrance")}
                  placeholder={t("entrancePlaceholder")}
                  {...register("entrance")}
                />

                <TextField
                  label={t("floor")}
                  placeholder={t("floorPlaceholder")}
                  {...register("floor")}
                />
                <FeedbackInput
                  label={t("comment")}
                  placeholder={t("commentPlaceholder")}
                  rows={4}
                  multiline
                  value={commentValue}
                  onChange={(val: string) => setValue("comment", val)}
                />
              </div>

              <div className="fixed bottom-0 left-0 right-0 px-4 py-3 md:px-10 md:pr-[54px] md:py-5 bg-white border-t border-[#EEF2F6] md:static md:flex md:justify-end">
                <Button
                  onClick={handleConfirm}
                  type="button"
                  className="cursor-pointer w-full py-[26px] md:px-4 bg-black text-white rounded-[10px] md:rounded-md font-medium md:font-normal hover:bg-white hover:text-black border border-black md:w-auto flex items-center justify-center uppercase"
                >
                  {t("confirm")}
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}
