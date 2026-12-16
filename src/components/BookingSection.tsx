"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Armchair,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  Coffee,
  DoorOpen,
  Gift,
  MessagesSquare,
  Sofa,
  Star,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { t } from "@/lib/content";
import type { BookingFormData, PassId } from "@/lib/content";
import {
  MAX_SEATS,
  PASSES,
  PASS_IDS,
  PHONE_DISPLAY,
  PHONE_TEL,
  formatPrice,
  makeBookingRef,
  orderLabel,
  orderTotal,
  passLabel,
  validateBooking,
  type BookingErrors,
} from "@/lib/booking";
import { CornerCrack } from "./Art";

const loadDialog = () => import("./BookingDialog");
const BookingDialog = dynamic(loadDialog, { ssr: false });

const PERK_ICONS: Record<PassId, LucideIcon[]> = {
  normal: [Clock, Armchair, Users, Award, Coffee],
  standard: [Sofa, Coffee, BookOpen, Briefcase, Award],
  premium: [Users, MessagesSquare, Gift, Utensils, DoorOpen],
};

/** Price chip colours on the phone cards, as in the mockup. */
const CHIP: Record<PassId, string> = {
  normal: "bg-[#EAE3D6] text-ink",
  standard: "bg-gold text-white",
  premium: "bg-[#2D2A27] text-white",
};

const field =
  "mt-1.5 w-full rounded-md border bg-white px-3.5 py-2.5 text-base text-ink transition-[border-color,box-shadow] placeholder:text-[#77706A] focus-visible:outline-none focus-visible:ring-2";
const fieldOk = "border-[#D6CCBB] focus-visible:border-ink focus-visible:ring-gold/45";
const fieldError = "border-vermilion focus-visible:ring-vermilion/20";

export default function BookingSection() {
  const b = t.booking;
  const p = t.passes;

  // Pass and seats drive the cards, the selects and the phone bar. Name and phone stay uncontrolled,
  // so typing never re-renders the cards; they are read from the inputs when needed.
  const [data, setData] = useState<Pick<BookingFormData, "pass" | "seats">>({ pass: "standard", seats: 1 });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [booking, setBooking] = useState<{ ref: string; data: BookingFormData } | null>(null);
  // The phone bar steps aside while the form itself is on screen.
  const [formInView, setFormInView] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<typeof data>) => setData((d) => ({ ...d, ...patch }));
  const read = (): BookingFormData => ({ fullName: nameRef.current?.value ?? "", phone: phoneRef.current?.value ?? "", ...data });

  // After the first submit, errors update as the visitor fixes them, re-rendering only when one flips.
  const recheck = () => {
    if (!submitted) return;
    const next = validateBooking(read());
    setErrors((prev) => (prev.fullName === next.fullName && prev.phone === next.phone ? prev : next));
  };

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const io = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(form);
    return () => io.disconnect();
  }, []);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    const filled = read();
    const errs = validateBooking(filled);
    setErrors(errs);
    if (errs.fullName) return nameRef.current?.focus();
    if (errs.phone) return phoneRef.current?.focus();
    setBooking({ ref: makeBookingRef(), data: filled });
  }

  return (
    <>
      {/* ---------- Passes ---------- */}
      <section id="passes" aria-labelledby="passes-title">
        <h2 id="passes-title" className="text-center text-2xl font-bold tracking-tight md:font-serif md:text-[2rem] md:font-semibold md:uppercase md:tracking-normal">
          <span className="md:hidden">{p.phoneHeading}</span>
          <span className="hidden md:inline">{p.heading}</span>
        </h2>
        <p className="mt-1.5 hidden text-center text-[1.0625rem] text-ink/75 md:block">{p.subtitle}</p>

        <div role="radiogroup" aria-labelledby="passes-title" className="mt-5 grid gap-4 md:mt-9 md:grid-cols-3 md:gap-5 lg:gap-7">
          {PASS_IDS.map((id) => {
            const pass = PASSES[id];
            const copy = p.items[id];
            const on = data.pass === id;
            const price = formatPrice(pass.price);
            const icons = PERK_ICONS[id];
            return (
              <div
                key={id}
                className={`group crack-draw relative isolate rounded-xl border transition-[border-color,box-shadow,background-color,translate] duration-300 ease-out-expo md:rounded-lg ${
                  on
                    ? "border-gold bg-[linear-gradient(170deg,#FAF3E3_0%,#F2E6CC_100%)] ring-1 ring-inset ring-gold shadow-[0_26px_46px_-30px_rgb(120_88_24/0.6)] md:-translate-y-1"
                    : `${id === "premium" ? "border-ink/85 ring-1 ring-inset ring-ink/85 md:border-[#DED5C4] md:ring-0" : "border-[#DED5C4]"} bg-[#F8F5EE] shadow-[0_14px_30px_-24px_rgb(28_27_26/0.45)] hover:border-gold/70`
                }`}
              >
                {/* The whole card is the radio. */}
                <input
                  type="radio"
                  name="pass"
                  value={id}
                  checked={on}
                  onChange={() => update({ pass: id })}
                  aria-label={`${pass.name}, ${price}`}
                  className="absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-xl md:rounded-lg"
                />

                {on && (
                  <>
                    <CornerCrack variant={0} className="absolute right-0 top-0 -z-10 size-24 text-gold md:size-28" />
                    <CornerCrack variant={2} className="absolute bottom-0 left-0 -z-10 size-20 rotate-180 text-gold/80 md:size-24" />
                  </>
                )}
                {!on && id === "premium" && (
                  <CornerCrack variant={1} className="absolute bottom-0 right-0 -z-10 hidden size-20 rotate-90 text-gold/70 md:block" />
                )}

                {id === "standard" && (
                  <span className="pointer-events-none absolute left-1/2 top-0 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-gold px-3 py-0.5 text-[0.8125rem] font-semibold uppercase tracking-[0.02em] text-white md:rounded-md md:bg-vermilion md:px-2.5 md:text-sm md:font-medium">
                    <Star className="size-3.5 fill-current md:hidden" aria-hidden="true" />
                    {p.popular}
                  </span>
                )}

                {/* Phone: a radio row with a price chip. */}
                <div className="flex gap-3 px-4 pb-4 pt-4 md:hidden">
                  <span
                    aria-hidden="true"
                    className={`mt-6 grid size-6 shrink-0 place-items-center rounded-full transition-colors ${
                      on ? "bg-gold text-white" : "border-2 border-[#BDB3A3]"
                    }`}
                  >
                    {on && <Check className="size-4" strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-bold leading-tight">{pass.name}</h3>
                      <span className={`shrink-0 rounded-md px-2 py-0.5 text-base font-bold tabular-nums ${CHIP[id]}`}>{price}</span>
                    </div>
                    <p className="mt-0.5 text-[0.9375rem] text-ink/75">{copy.tagline}</p>
                    <p className="mt-1.5 text-[0.8125rem] leading-snug text-ink/90">
                      {copy.perks
                        .filter((perk) => perk.toLowerCase() !== copy.tagline.toLowerCase())
                        .map((perk, i) => (
                          <span key={perk}>
                            {i > 0 && <span className="mx-1 text-ink/45" aria-hidden="true">•</span>}
                            {perk}
                          </span>
                        ))}
                    </p>
                  </div>
                </div>

                {/* Larger screens: a centred card with the full list. */}
                <div className="hidden h-full flex-col px-5 pb-6 pt-7 md:flex lg:px-7">
                  <h3 className="text-center font-serif text-[1.375rem] font-semibold uppercase leading-tight">{pass.name}</h3>
                  <p className="mt-2 text-center text-[2.375rem] font-bold leading-none tabular-nums">{price}</p>
                  <ul className="mt-6 grid gap-2 text-[0.9375rem] lg:text-base">
                    {copy.perks.map((perk, i) => {
                      const Icon = icons[i];
                      return (
                        <li key={perk} className="flex items-start gap-2.5">
                          <Icon className="mt-[3px] size-[1.0625rem] shrink-0 text-ink/80" strokeWidth={1.5} aria-hidden="true" />
                          {perk}
                        </li>
                      );
                    })}
                  </ul>
                  <span
                    aria-hidden="true"
                    className={`mt-auto block rounded-md border py-2 text-center text-[1.0625rem] font-medium transition-colors md:mt-6 ${
                      on
                        ? "border-vermilion bg-vermilion text-white shadow-[0_8px_18px_-10px_rgb(184_41_37/0.7)]"
                        : id === "premium"
                          ? "border-gold bg-[#F4E9D2] group-hover:bg-[#EFE0C2]"
                          : "border-[#D6CCBB] bg-[#F3EFE6] group-hover:border-gold"
                    }`}
                  >
                    {p.select(pass.name)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Form ---------- */}
      <section id="book-seat" aria-labelledby="book-title" className="mt-7 md:mt-10">
        <form
          ref={formRef}
          noValidate
          onSubmit={onSubmit}
          onFocus={() => void loadDialog()}
          className="crack-draw relative isolate overflow-hidden rounded-xl border border-[#DED5C4] bg-[linear-gradient(170deg,#FBF8F1_0%,#F3EBDC_100%)] px-5 pb-4 pt-6 shadow-[0_24px_50px_-34px_rgb(28_27_26/0.5)] md:rounded-lg md:bg-white md:bg-none md:px-6 md:pb-3 md:pt-5"
        >
          <CornerCrack variant={1} className="absolute right-0 top-0 -z-10 size-32 text-gold md:hidden" />
          <CornerCrack variant={0} className="absolute bottom-10 left-0 -z-10 size-24 rotate-180 text-gold/70 md:hidden" />

          <h2 id="book-title" className="text-center text-[1.375rem] font-bold uppercase tracking-[0.01em] md:sr-only">
            {b.heading}
          </h2>

          <div className="mt-4 grid gap-4 md:mt-0 md:grid-cols-6 md:gap-x-5 xl:grid-cols-[1fr_1fr_1.3fr_8.75rem_auto]">
            <div className="md:col-span-3 xl:col-span-1">
              <label htmlFor="fullName" className="block font-semibold leading-snug">
                {b.nameLabel}
              </label>
              <input
                ref={nameRef}
                id="fullName"
                name="fullName"
                autoComplete="name"
                placeholder={b.namePlaceholder}
                onInput={recheck}
                aria-invalid={!!errors.fullName}
                aria-describedby={errors.fullName ? "fullName-error" : undefined}
                className={`${field} ${errors.fullName ? fieldError : fieldOk}`}
              />
              {errors.fullName && (
                <p id="fullName-error" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-vermilion">
                  <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                  {b.nameError}
                </p>
              )}
            </div>

            <div className="md:col-span-3 xl:col-span-1">
              <label htmlFor="phone" className="block font-semibold leading-snug">
                <span className="md:hidden">{b.phoneLabelLong}</span>
                <span className="hidden md:inline">{b.phoneLabel}</span>
              </label>
              <input
                ref={phoneRef}
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={16}
                placeholder={b.phonePlaceholder}
                onInput={recheck}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={`${field} tabular-nums ${errors.phone ? fieldError : fieldOk}`}
              />
              {errors.phone && (
                <p id="phone-error" className="mt-1.5 flex items-start gap-1.5 text-sm font-medium text-vermilion">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {b.phoneError}
                </p>
              )}
            </div>

            {/* Larger screens: the tier as a select, kept in step with the cards. */}
            <div className="hidden md:col-span-4 md:block xl:col-span-1">
              <label htmlFor="pass" className="block font-semibold leading-snug">
                {b.tierLabel}
              </label>
              <div className="relative">
                <select
                  id="pass"
                  value={data.pass}
                  onChange={(e) => update({ pass: e.target.value as PassId })}
                  className={`${field} ${fieldOk} paper-select cursor-pointer appearance-none pr-10`}
                >
                  {PASS_IDS.map((id) => (
                    <option key={id} value={id}>
                      {passLabel(id)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 mt-[3px] size-4 -translate-y-1/2 text-ink/70" aria-hidden="true" />
              </div>
            </div>

            <div className="md:col-span-2 xl:col-span-1">
              <label htmlFor="seats" className="block font-semibold leading-snug">
                {b.seatsLabel}
              </label>
              <div className="relative">
                <select
                  id="seats"
                  value={data.seats}
                  onChange={(e) => update({ seats: Number(e.target.value) })}
                  className={`${field} ${fieldOk} paper-select cursor-pointer appearance-none pr-10 tabular-nums`}
                >
                  {Array.from({ length: MAX_SEATS }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {b.seatOption(n)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 mt-[3px] size-4 -translate-y-1/2 text-ink/70" aria-hidden="true" />
              </div>
            </div>

            {/* Phone: the chosen pass, echoed above the button. */}
            <p aria-live="polite" className="rounded-md border border-[#E2D2AF] bg-[#F1E6CF] px-3 py-2.5 text-center text-[0.9375rem] md:hidden">
              {b.selected} <strong className="font-bold">{orderLabel(data.pass, data.seats)}</strong>
            </p>

            <button
              type="submit"
              className="btn-primary shine relative overflow-hidden rounded-md px-6 py-3 text-base font-bold uppercase tracking-[0.02em] md:col-span-6 md:py-2.5 xl:col-span-1 xl:mt-[1.6875rem] xl:self-start xl:text-[1.0625rem]"
            >
              <span className="md:hidden">{b.submitPhone}</span>
              <span className="hidden md:inline">{b.submit}</span>
              <ArrowRight className="size-[1.125rem]" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3 text-center text-sm text-ink/70">
            <span className="md:hidden">
              {b.limited} {b.helpline}{" "}
              <a href={PHONE_TEL} className="whitespace-nowrap underline-offset-2 hover:text-vermilion hover:underline">
                +91 {PHONE_DISPLAY}
              </a>
              <span className="mx-1" aria-hidden="true">•</span>
              <span className="whitespace-nowrap">{b.allWelcome}</span>
            </span>
            <span className="hidden md:inline">
              <strong aria-live="polite" className="font-semibold text-ink">
                {b.total(data.seats, formatPrice(orderTotal(data.pass, data.seats)))}
              </strong>
              <span className="mx-2 text-ink/40" aria-hidden="true">•</span>
              {b.note}
            </span>
          </p>
        </form>
      </section>

      {/* ---------- Confirmation: its code downloads on first focus in the form, never on page load. ---------- */}
      {booking && <BookingDialog key={booking.ref} bookingRef={booking.ref} data={booking.data} onClose={() => setBooking(null)} />}

      {/* ---------- Phone: the chosen pass, always one tap from booking ---------- */}
      <div
        inert={formInView}
        className={`bar-in fixed inset-x-0 bottom-0 z-40 border-t border-line bg-washi/95 px-4 pb-safe pt-3 shadow-[0_-12px_30px_-20px_rgb(28_27_26/0.5)] backdrop-blur-sm transition-transform duration-300 ease-out-expo md:hidden ${
          formInView ? "translate-y-full" : ""
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <p aria-live="polite" className="min-w-0 text-[clamp(0.875rem,4.1vw,1.0625rem)] font-bold leading-tight">
            {t.sticky.date} • {orderLabel(data.pass, data.seats)}
          </p>
          <a href="#book-seat" className="btn-primary shrink-0 rounded-md px-4 py-2.5 text-base">
            {t.sticky.cta}
          </a>
        </div>
      </div>
    </>
  );
}
