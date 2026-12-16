"use client";

import { useEffect, useRef } from "react";
import { MessageCircle, Phone, X } from "lucide-react";
import { t } from "@/lib/content";
import type { BookingFormData } from "@/lib/content";
import { PHONE_TEL, formatPrice, normalizePhone, orderTotal, passLabel, whatsappUrl } from "@/lib/booking";

/** The reservation slip: opens as a modal on mount, closes back to the form. */
export default function BookingDialog({
  bookingRef,
  data,
  onClose,
}: {
  bookingRef: string;
  data: BookingFormData;
  onClose: () => void;
}) {
  const b = t.booking;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const whatsappRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    whatsappRef.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && dialogRef.current?.close()}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl border-2 border-gold bg-surface p-0 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)]"
    >
      <div className="relative px-6 pb-7 pt-8 sm:px-8">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label={b.close}
          className="absolute right-4 top-4 grid size-10 place-items-center rounded-full text-muted transition-colors hover:bg-washi hover:text-ink"
        >
          <X className="size-5" aria-hidden="true" />
        </button>

        <div className="hanko grid size-20 place-items-center rounded-lg border-[3px] border-vermilion text-vermilion" aria-hidden="true">
          <span lang="ja" className="text-[2rem] leading-[1.05] [writing-mode:vertical-rl]">
            侘寂
          </span>
        </div>

        <h3 id="booking-title" className="mt-6 pr-8 text-2xl font-bold leading-tight tracking-tight">
          {b.confirmTitle}
        </h3>
        <p className="mt-2 leading-relaxed text-muted">{b.confirmBody}</p>

        <div className="mt-6 rounded-2xl border border-dashed border-gold bg-washi p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{b.refLabel}</p>
          <p className="mt-1 whitespace-nowrap text-2xl font-extrabold tracking-[0.06em] tabular-nums">{bookingRef}</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">{b.rowName}</dt>
            <dd className="break-words font-medium">{data.fullName.trim()}</dd>
            <dt className="text-muted">{b.rowPhone}</dt>
            <dd className="font-medium tabular-nums">+91 {normalizePhone(data.phone)}</dd>
            <dt className="text-muted">{b.rowPass}</dt>
            <dd className="font-medium">{passLabel(data.pass)}</dd>
            <dt className="text-muted">{b.rowSeats}</dt>
            <dd className="font-medium">{b.seatOption(data.seats)}</dd>
            <dt className="text-muted">{b.rowTotal}</dt>
            <dd className="font-bold tabular-nums">{formatPrice(orderTotal(data.pass, data.seats))}</dd>
          </dl>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-[1.4fr_1fr]">
          <a href={whatsappUrl(data, bookingRef)} target="_blank" rel="noopener noreferrer" ref={whatsappRef} className="btn-primary text-base">
            <MessageCircle className="size-5" aria-hidden="true" />
            {b.whatsapp}
          </a>
          <a
            href={PHONE_TEL}
            className="inline-flex items-center justify-center gap-2 rounded-[0.625rem] border-2 border-ink px-5 py-3 font-semibold transition-colors hover:bg-ink hover:text-washi"
          >
            <Phone className="size-4" aria-hidden="true" />
            {b.callHelpline}
          </a>
        </div>
      </div>
    </dialog>
  );
}
