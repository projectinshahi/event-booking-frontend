"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Check, ChevronDown, Info, Lock, MailCheck, Star } from "lucide-react";
import { t } from "@/lib/content";
import type { BookingFormData, PassId } from "@/lib/content";
import {
  TIER_CHIP,
  formatPrice,
  orderLabel,
  orderTotal,
  passLabel,
  cleanPhoneInput,
  validPhone,
  validateBooking,
  type BookingErrors,
} from "@/lib/booking";
import { API_URL, ApiError, PaymentCancelled, api, loadRazorpay, payWithRazorpay, type Order, type Pass } from "@/lib/api";
import { useLiveUpdates } from "@/hooks/useLiveUpdates";
import { PERK_ICON_STROKE, perkIcon } from "@/lib/perkIcons";
import { CornerCrack } from "./Art";

const RESEND_MS = 60_000;
/** Reuse an unpaid order only this long: well inside the booking API's 15-minute seat hold for a checkout. */
const ORDER_REUSE_MS = 10 * 60_000;
/** Seat counts and tier edits, pushed by the booking API (Server-Sent Events). */
const LIVE_URL = `${API_URL}/api/events/stream`;
const LIVE_EVENTS = ["passes:updated"];
/** Matches duration-500 below: focus moves only once a slide has settled. */
const SLIDE_MS = 500;
const SLIDE = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
const TRACK_X = ["translate-x-0", "-translate-x-1/2"] as const;

/** Panel 1: details. Panel 2: the emailed code, then Razorpay. Step 3, the QR pass, is the /my-pass page. */
type Flow = { step: "details" } | { step: "otp" } | { step: "pay"; token: string };
type Busy = "" | "sending" | "verifying" | "paying" | "confirming" | "redirecting";
type FocusTarget = "" | "name" | "email" | "otp";

// Every control in the details row, and Send OTP, is 44px tall, so the row sits on one line on desktop.
const control =
  "block h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-base text-ink transition-[border-color,box-shadow] placeholder:text-[#77706A] focus-visible:outline-none focus-visible:ring-2 lg:text-sm";
const field = `mt-1.5 ${control}`;
// Flex centring: Chrome's styled select (paper-select) otherwise sets its text at the top.
// The gap above lives on the wrapper, so the chevron centres on the select itself.
const selectWrap = "relative mt-1.5";
const select = `${control} paper-select flex cursor-pointer appearance-none items-center py-0 pr-9`;
const chevron = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink/70";
const cta =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-vermilion px-6 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-vermilion-dark disabled:cursor-wait disabled:opacity-80";
const fieldOk = "border-[#D6CCBB] focus-visible:border-ink focus-visible:ring-gold/45";
const fieldError = "border-vermilion focus-visible:ring-vermilion/20";

/**
 * Tiers come from the admin Pass Tiers page: rendered by app/page.tsx (null when the booking API couldn't be
 * reached), then kept current by the live stream, which carries the whole list. It is patched in, so nothing
 * refetches, nothing flashes and typed details stay put.
 */
export default function BookingSection({ passes: rendered }: { passes: Pass[] | null }) {
  const [passes, setPasses] = useState(rendered);
  const onSale = passes?.filter(available) ?? [];
  // Once the form is up it stays, even if every tier sells out: typed details wait there for seats to free up.
  const [open, setOpen] = useState(onSale.length > 0);
  if (!open && onSale.length) setOpen(true);
  if (open) return <Booking passes={passes!} onSale={onSale} onLive={setPasses} />;
  return <NoneOnSale passes={passes} onLive={setPasses} />;
}

/** The pass list a live event carries. A reconnect's bare refetch call has none: the server sends the list itself. */
const livePasses = (data: unknown) => (data as { passes?: Pass[] } | undefined)?.passes;

/** Nothing on sale, or the API was down: a tier coming back (a raised cap, a reopened tier) shows up live. */
function NoneOnSale({ passes, onLive }: { passes: Pass[] | null; onLive: (passes: Pass[]) => void }) {
  useLiveUpdates(LIVE_URL, LIVE_EVENTS, (data) => {
    const next = livePasses(data);
    if (next) onLive(next);
  });
  return (
    <section id="passes" aria-labelledby="passes-title" className="text-center">
      <h2 id="passes-title" className="text-2xl font-bold tracking-tight md:font-serif md:text-[2rem] md:font-semibold md:uppercase md:tracking-normal">
        {t.passes.heading}
      </h2>
      <p id="book-seat" role="status" className="mx-auto mt-5 max-w-xl rounded-xl border border-line bg-surface px-5 py-6 text-[1.0625rem]">
        {passes ? t.passes.noneOnSale : t.passes.unavailable}
      </p>
    </section>
  );
}

/** Drops what a phone number can't contain (letters, symbols, a + past the start), keeping the caret in place. */
function cleanPhoneField(el: HTMLInputElement) {
  const clean = cleanPhoneInput(el.value);
  if (clean === el.value) return;
  const caret = cleanPhoneInput(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
  el.value = clean;
  el.setSelectionRange(caret, caret);
}

const available = (x: Pass) => x.isActive && x.seatsRemaining > 0;
/** The seats one booking can take: the tier's own limit (5 from an API older than that), and no more than are left. */
const seatLimit = (x: Pass) => Math.max(1, Math.min(x.maxSeatsPerBooking ?? 5, x.seatsRemaining));

/** "12 seats available", "Only 3 left" or "Sold out". New counts that arrive live wash it gold once, so visitors notice. */
function SeatsBadge({ pass }: { pass: Pass }) {
  const soldOut = !available(pass);
  const text = soldOut ? t.passes.soldOut : t.passes.seatsLeft(pass.seatsRemaining);
  // React's "previous render" pattern: a different text than last time means fresh counts came in.
  const [last, setLast] = useState({ text, changed: false });
  if (last.text !== text) setLast({ text, changed: true });
  return (
    <p className={`text-[0.8125rem] font-medium ${!soldOut && pass.seatsRemaining <= 5 ? "text-vermilion" : "text-ink/60"}`}>
      <span key={text} className={`-mx-1.5 rounded-md px-1.5 py-0.5 ${last.changed ? "animate-[seat-flash_1.6s_ease-out]" : ""}`}>
        {text}
      </span>
    </p>
  );
}

function Booking({ passes, onSale, onLive }: { passes: Pass[]; onSale: Pass[]; onLive: (passes: Pass[]) => void }) {
  const b = t.booking;
  const p = t.passes;

  // Pass and seats drive the cards, the selects and the phone bar. Name, phone and email stay
  // uncontrolled, so typing never re-renders the cards; they are read from the inputs when needed.
  const [data, setData] = useState<Pick<BookingFormData, "pass" | "seats">>(() => ({
    pass: (onSale.find((x) => x.tierId === "standard") ?? onSale[0]).tierId,
    seats: 1,
  }));
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [flow, setFlow] = useState<Flow>({ step: "details" });
  // The last code sent. It outlives "Change email" so the panel doesn't go blank while it slides away.
  const [otp, setOtp] = useState<{ email: string; sentAt: number } | null>(null);
  const [busy, setBusy] = useState<Busy>("");
  const [notice, setNotice] = useState<{ text: string; passCode?: string } | null>(null);
  // The phone bar steps aside while the form itself is on screen.
  const [formInView, setFormInView] = useState(false);
  const [box, setBox] = useState<{ heights: number[]; wide: boolean } | null>(null);
  // Seats brought down to fit a new limit: the count it came down to, or 0 for no note.
  const [adjusted, setAdjusted] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const focusAfterSlide = useRef<FocusTarget>("");
  // Closing Checkout and paying again reuses this order, so a retry doesn't hold a second set of seats.
  const order = useRef<{ key: string; at: number; order: Order } | null>(null);

  const router = useRouter();

  // Live tiers, patched in as they arrive. Mid-checkout the latest list waits: the visitor's own order holds
  // seats, so applying it could show their own tier sold out, or end the form under an open Razorpay window.
  // It goes in back on the details step.
  const inCheckout = flow.step !== "details" || busy !== "";
  const held = useRef<Pass[] | null>(null);
  useLiveUpdates(LIVE_URL, LIVE_EVENTS, (data) => {
    const next = livePasses(data);
    if (!next) return;
    if (inCheckout) held.current = next;
    else onLive(next);
  });
  useEffect(() => {
    if (inCheckout || !held.current) return;
    onLive(held.current);
    held.current = null;
  }, [inCheckout, onLive]);

  const update = (patch: Partial<typeof data>) => setData((d) => ({ ...d, ...patch }));
  const current = passes.find((x) => x.tierId === data.pass) ?? passes[0];
  // The picked tier sold out or was paused: it stays picked, with Seats and Send OTP locked until seats come back.
  const blocked = available(current) ? "" : current.isActive ? b.soldOutCta : b.unavailableCta;
  /** A tier that allows fewer seats than chosen brings the count down to fit, and says so. */
  const choose = (id: PassId) => {
    const limit = seatLimit(passes.find((x) => x.tierId === id)!);
    setAdjusted(data.seats > limit ? limit : 0);
    setData((d) => ({ pass: id, seats: Math.min(d.seats, limit) }));
  };
  // Fresh counts or a new per-booking limit arrived: a pick over the limit comes down to fit, and says so.
  const seen = useRef(passes);
  useEffect(() => {
    if (seen.current === passes) return;
    seen.current = passes;
    const limit = seatLimit(current);
    if (blocked) return setAdjusted(0); // Sold out / Unavailable on the button says it
    if (data.seats <= limit) return;
    setAdjusted(limit);
    update({ seats: limit });
  }, [passes]); // only a new tier list triggers this, not seat or tier changes the visitor makes
  const read = (): BookingFormData => ({
    fullName: nameRef.current?.value ?? "",
    phone: phoneRef.current?.value ?? "",
    email: (emailRef.current?.value ?? "").trim().toLowerCase(),
    ...data,
  });
  const total = formatPrice(orderTotal(current, data.seats));
  const panel = flow.step === "details" ? 0 : 1;

  // After the first submit, errors update as the visitor fixes them, re-rendering only when one flips.
  const recheck = () => {
    if (!submitted) return;
    const next = validateBooking(read());
    setErrors((prev) => (prev.fullName === next.fullName && prev.phone === next.phone && prev.email === next.email ? prev : next));
  };
  // The WhatsApp number is also checked on blur, before any submit, and then as it's corrected.
  const checkPhone = () => {
    const bad = validPhone(phoneRef.current?.value ?? "") ? undefined : true;
    setErrors((prev) => (prev.phone === bad ? prev : { ...prev, phone: bad }));
  };

  /** Shows field errors and focuses the first one. True when name, phone and email are all fine. */
  function fieldsOk(d: BookingFormData) {
    setSubmitted(true);
    const errs = validateBooking(d);
    setErrors(errs);
    if (errs.fullName) nameRef.current?.focus();
    else if (errs.phone) phoneRef.current?.focus();
    else if (errs.email) emailRef.current?.focus();
    return Object.keys(errs).length === 0;
  }

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const io = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting), { threshold: 0.15 });
    io.observe(form);
    return () => io.disconnect();
  }, []);

  // Panel heights drive the viewport height. Panels sit side by side, so without this the card
  // would always be as tall as the QR pass.
  useEffect(() => {
    const wide = matchMedia("(min-width: 64rem)");
    const measure = () => setBox({ heights: panels.current.map((el) => el?.offsetHeight ?? 0), wide: wide.matches });
    const ro = new ResizeObserver(measure);
    for (const el of panels.current) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Desktop (lg, where each step is one row): both steps share one height, so sliding never moves the page.
  // Smaller screens give each step its own height.
  const viewportHeight = box && (box.wide ? Math.max(box.heights[0], box.heights[1]) : box.heights[panel]);

  // Focus moves only after a slide settles: focusing mid-slide would scroll the clipped track.
  useEffect(() => {
    const target = focusAfterSlide.current;
    if (!target) return;
    focusAfterSlide.current = "";
    const ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SLIDE_MS;
    const id = setTimeout(() => {
      ({ name: nameRef, email: emailRef, otp: otpRef })[target].current?.focus();
      if (target === "email") emailRef.current?.select();
    }, ms);
    return () => clearTimeout(id);
  }, [panel]);

  function slideTo(next: Flow, focus: FocusTarget) {
    focusAfterSlide.current = focus;
    setFlow(next);
  }

  async function sendCode(email: string) {
    setBusy("sending");
    setNotice(null);
    try {
      await api.sendOtp(email);
      setOtp({ email, sentAt: Date.now() });
      slideTo({ step: "otp" }, "otp");
    } catch (e) {
      // A code already went out under a minute ago (a double tap, a refresh): use that one.
      const wait = e instanceof ApiError && e.status === 429 ? Number(e.data.retryAfter) : 0;
      if (wait) {
        setOtp({ email, sentAt: Date.now() - RESEND_MS + wait * 1000 });
        slideTo({ step: "otp" }, "otp");
      } else setNotice({ text: (e as Error).message });
    } finally {
      setBusy("");
    }
  }

  async function verifyCode(email: string, code: string) {
    setBusy("verifying");
    setNotice(null);
    let token: string;
    try {
      token = (await api.verifyOtp(email, code)).emailVerificationToken;
    } catch (e) {
      setNotice({ text: (e as Error).message });
      setBusy("");
      return;
    }
    setFlow({ step: "pay", token });
    await pay(email, token); // straight on to checkout
  }

  async function pay(email: string, token: string) {
    const d = read();
    setBusy("paying");
    setNotice(null);
    let paidCode = "";
    try {
      const input = { fullName: d.fullName.trim(), phone: d.phone, email, passTier: d.pass, seats: d.seats };
      const key = JSON.stringify(input);
      if (order.current?.key !== key || Date.now() - order.current.at > ORDER_REUSE_MS) {
        order.current = { key, at: Date.now(), order: await api.createOrder({ ...input, emailVerificationToken: token }) };
      }
      const o = order.current.order;
      const r = await payWithRazorpay(o);
      paidCode = o.bookingCode;
      setBusy("confirming");
      await api.verifyPayment({
        bookingCode: o.bookingCode,
        razorpayOrderId: r.razorpay_order_id,
        razorpayPaymentId: r.razorpay_payment_id,
        razorpaySignature: r.razorpay_signature,
      });
      order.current = null;
      // That response set the /my-pass session cookie. The form stays busy (no second Pay) until the page opens.
      setBusy("redirecting");
      router.push("/my-pass");
      return;
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        // Seats went while they were checking out, at the order, or at a payment that outlived its seat hold
        // (refunded, the message says): back to the tier and seat pickers. The fresh counts came in live
        // meanwhile and go in on arrival there.
        order.current = null;
        slideTo({ step: "details" }, "");
        setNotice({ text: e.message });
      } else if (paidCode) setNotice({ text: b.paidButUnconfirmed, passCode: paidCode }); // the Razorpay webhook will finish it
      else if (e instanceof PaymentCancelled) setNotice({ text: b.payCancelled });
      else if (e instanceof ApiError && e.data.emailUnverified) {
        slideTo({ step: "details" }, "email"); // the 30-minute verification ran out: send a fresh code
        setNotice({ text: e.message });
      } else setNotice({ text: (e as Error).message });
    }
    setBusy("");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (flow.step !== "details" && otp) {
      if (flow.step === "pay") return void pay(otp.email, flow.token);
      const code = String(new FormData(e.currentTarget as HTMLFormElement).get("otp") ?? "").replace(/\D/g, "");
      if (code.length !== 6) return setNotice({ text: "Enter the 6-digit code from your email." });
      return void verifyCode(otp.email, code);
    }
    const d = read();
    if (fieldsOk(d)) void sendCode(d.email);
  }

  function editEmail() {
    slideTo({ step: "details" }, "email"); // name, phone, tier and seats are untouched
    setNotice(null);
    order.current = null;
  }

  /** One slide panel: half the track. The off-screen panel is inert: no focus, clicks or screen reader. */
  const panelProps = (n: 0 | 1) => ({
    ref: (el: HTMLDivElement | null) => {
      panels.current[n] = el;
    },
    inert: panel !== n,
    className: `w-1/2 shrink-0 px-1.5 py-1.5 transition-opacity ${SLIDE} ${panel === n ? "opacity-100" : "opacity-0"}`,
  });

  return (
    <>
      {/* ---------- Passes ---------- */}
      <section id="passes" aria-labelledby="passes-title">
        <h2 id="passes-title" className="text-center text-2xl font-bold tracking-tight md:font-serif md:text-[2rem] md:font-semibold md:uppercase md:tracking-normal">
          <span className="md:hidden">{p.phoneHeading}</span>
          <span className="hidden md:inline">{p.heading}</span>
        </h2>
        <p className="mt-1.5 hidden text-center text-[1.0625rem] text-ink/75 md:block">{p.subtitle}</p>

        {/* Up to three equal columns, centred, so switching a tier off in the admin doesn't leave a gap. */}
        <div
          role="radiogroup"
          aria-labelledby="passes-title"
          style={{ "--cols": passes.length } as React.CSSProperties}
          className="mt-5 grid gap-4 md:mt-9 md:grid-cols-[repeat(var(--cols),minmax(0,24rem))] md:justify-center md:gap-5 lg:gap-7"
        >
          {passes.map((pass) => {
            const id = pass.tierId;
            const on = data.pass === id;
            const soldOut = !available(pass);
            const price = formatPrice(pass.priceInr);
            const phonePerks = pass.perks.filter((perk) => perk.text.toLowerCase() !== pass.tagline.toLowerCase());
            // Text-only perks line up with the text of the iconed ones, unless no perk has an icon.
            const indent = pass.perks.some((perk) => perkIcon(perk.icon));
            return (
              <div
                key={id}
                className={`group crack-draw relative isolate rounded-xl border transition-[border-color,box-shadow,background-color,translate] duration-300 ease-out-expo md:rounded-lg ${soldOut ? "opacity-60" : ""} ${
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
                  disabled={soldOut}
                  onChange={() => choose(id)}
                  aria-label={`${pass.name}, ${soldOut ? p.soldOut : price}`}
                  className="absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-xl disabled:cursor-not-allowed md:rounded-lg"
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
                      <span className={`shrink-0 rounded-md px-2 py-0.5 text-base font-bold tabular-nums ${TIER_CHIP[id]}`}>{soldOut ? p.soldOut : price}</span>
                    </div>
                    {pass.tagline && <p className="mt-0.5 text-[0.9375rem] text-ink/75">{pass.tagline}</p>}
                    {!soldOut && <SeatsBadge pass={pass} />}
                    {phonePerks.length > 0 && (
                      <p className="mt-1.5 text-[0.8125rem] leading-snug text-ink/90">
                        {phonePerks.map((perk, i) => (
                          <span key={i}>
                            {i > 0 && <span className="mx-1 text-ink/45" aria-hidden="true">•</span>}
                            {perk.text}
                          </span>
                        ))}
                      </p>
                    )}
                  </div>
                </div>

                {/* Larger screens: a centred card with the full list. */}
                <div className="hidden h-full flex-col px-5 pb-6 pt-7 md:flex lg:px-7">
                  <h3 className="text-center font-serif text-[1.375rem] font-semibold uppercase leading-tight">{pass.name}</h3>
                  <p className="mt-2 text-center text-[2.375rem] font-bold leading-none tabular-nums">{price}</p>
                  <div className="mt-2 text-center">
                    <SeatsBadge pass={pass} />
                  </div>
                  {pass.perks.length > 0 && (
                    <ul className="mt-6 grid gap-2 text-[0.9375rem] lg:text-base">
                      {pass.perks.map((perk, i) => {
                        const icon = perkIcon(perk.icon);
                        return (
                          <li key={i} className="flex items-start gap-2.5">
                            {icon ? (
                              <icon.Icon className="mt-[3px] size-[1.0625rem] shrink-0 text-ink/80" strokeWidth={PERK_ICON_STROKE} aria-hidden="true" />
                            ) : (
                              indent && <span className="w-[1.0625rem] shrink-0" aria-hidden="true" />
                            )}
                            {perk.text}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  {/* At least 1.5rem above the button, and the button at the foot, so cards with fewer perks stay level. */}
                  <span aria-hidden="true" className="block min-h-6 flex-1" />
                  <span
                    aria-hidden="true"
                    className={`block rounded-md border py-2 text-center text-[1.0625rem] font-medium transition-colors ${
                      on
                        ? "border-vermilion bg-vermilion text-white shadow-[0_8px_18px_-10px_rgb(184_41_37/0.7)]"
                        : id === "premium"
                          ? "border-gold bg-[#F4E9D2] group-hover:bg-[#EFE0C2]"
                          : "border-[#D6CCBB] bg-[#F3EFE6] group-hover:border-gold"
                    }`}
                  >
                    {soldOut ? p.soldOut : p.select(pass.name)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ---------- Form: one card, two panels on a sliding track: details -> email code & Razorpay, then /my-pass ---------- */}
      <section id="book-seat" aria-labelledby="book-title" className="mt-7 md:mt-10">
        <form
          ref={formRef}
          noValidate
          onSubmit={onSubmit}
          onFocus={() => {
            void loadRazorpay().catch(() => {}); // warm up; a real failure is reported at payment time
          }}
        >
          <div className="crack-draw relative isolate mx-auto w-full max-w-[1180px] overflow-hidden rounded-2xl border border-line bg-surface px-6 py-5 shadow-sm">
            <CornerCrack variant={1} className="absolute right-0 top-0 -z-10 size-28 text-gold opacity-30" />
            <CornerCrack variant={0} className="absolute bottom-0 left-0 -z-10 size-24 rotate-180 text-gold opacity-30" />
            <h2 id="book-title" className="sr-only">
              {b.heading}
            </h2>

            {/* Only translate and opacity animate on the track; the viewport eases its height to the active panel. */}
            <div className={`relative -mx-1.5 overflow-hidden transition-[height] ${SLIDE}`} style={viewportHeight ? { height: viewportHeight } : undefined}>
              <div className={`flex w-[200%] items-start transition-transform ${SLIDE} ${TRACK_X[panel]}`}>
                {/* ---- 1. Details: one row on desktop ---- */}
                <div {...panelProps(0)}>
                  <StepPill n={1} />
                  <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.1fr_1.3fr_1.25fr_0.75fr_auto]">
                    <Field id="fullName" label={b.nameLabel} error={errors.fullName && b.nameError}>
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
                    </Field>
                    <Field id="phone" label={b.phoneLabel} error={errors.phone && b.phoneError}>
                      <input
                        ref={phoneRef}
                        id="phone"
                        name="phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={16}
                        placeholder={b.phonePlaceholder}
                        onInput={(e) => {
                          cleanPhoneField(e.currentTarget);
                          if (submitted || errors.phone) checkPhone();
                        }}
                        onBlur={(e) => {
                          if (e.currentTarget.value.trim()) checkPhone(); // an untouched empty field waits for Send OTP
                        }}
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                        className={`${field} tabular-nums ${errors.phone ? fieldError : fieldOk}`}
                      />
                    </Field>
                    <Field id="email" label={b.emailLabel} error={errors.email && b.emailError}>
                      <input
                        ref={emailRef}
                        id="email"
                        name="email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        maxLength={254}
                        placeholder={b.emailPlaceholder}
                        onInput={recheck}
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        className={`${field} ${errors.email ? fieldError : fieldOk}`}
                      />
                    </Field>
                    <Field id="pass" label={b.tierLabel}>
                      <div className={selectWrap}>
                        <select id="pass" value={data.pass} onChange={(e) => choose(e.target.value as PassId)} className={`${select} ${fieldOk}`}>
                          {passes.map((x) => (
                            <option key={x.tierId} value={x.tierId} disabled={!available(x)}>
                              {available(x) ? passLabel(x) : `${x.name} (${p.soldOut})`}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className={chevron} aria-hidden="true" />
                      </div>
                    </Field>
                    <Field id="seats" label={b.seatsLabel}>
                      <div className={selectWrap}>
                        <select
                          id="seats"
                          value={data.seats}
                          disabled={!!blocked}
                          onChange={(e) => {
                            update({ seats: Number(e.target.value) });
                            setAdjusted(0);
                          }}
                          aria-describedby={adjusted ? "seats-note" : undefined}
                          className={`${select} ${fieldOk} tabular-nums disabled:cursor-not-allowed disabled:bg-[#F3EFE6] disabled:text-ink/50`}
                        >
                          {/* Locked on a sold-out tier, still showing the visitor's pick. */}
                          {Array.from({ length: blocked ? data.seats : seatLimit(current) }, (_, i) => i + 1).map((n) => (
                            <option key={n} value={n}>
                              {b.seatOption(n)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className={chevron} aria-hidden="true" />
                      </div>
                    </Field>
                    {/* No focus on press: blurring a bad number would show its error and push the row down
                        before the click lands. The submit check shows it instead. */}
                    <button
                      type="submit"
                      disabled={!!busy || !!blocked}
                      aria-busy={!!busy}
                      onMouseDown={(e) => e.preventDefault()}
                      className={`${cta} h-11 ${blocked ? "cursor-not-allowed! bg-[#8C857C]! opacity-100!" : ""}`}
                    >
                      {blocked || (busy === "sending" ? b.sending : b.sendOtp)}
                      {!busy && !blocked && <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />}
                    </button>
                  </div>
                  {/* Kept mounted so screen readers announce it. */}
                  <p id="seats-note" role="status" className={adjusted ? "mt-2.5 flex items-center gap-1.5 text-sm text-ink/80" : ""}>
                    {adjusted > 0 && (
                      <>
                        <Info className="size-4 shrink-0 text-gold" aria-hidden="true" />
                        {b.seatsAdjusted(adjusted)}
                      </>
                    )}
                  </p>
                </div>

                {/* ---- 2. Email code, then Razorpay ---- */}
                <div {...panelProps(1)}>
                  <StepPill n={2} />
                  {otp && (
                    <OtpPanel
                      email={otp.email}
                      sentAt={otp.sentAt}
                      verified={flow.step === "pay"}
                      busy={busy}
                      total={total}
                      summary={orderLabel(current, data.seats)}
                      inputRef={otpRef}
                      onEditEmail={editEmail}
                    />
                  )}
                </div>
              </div>
            </div>

            {notice && (
              <p role="alert" className="mt-3 flex items-start gap-2 rounded-lg border border-vermilion/30 bg-vermilion/5 px-3 py-2.5 text-sm font-medium text-vermilion-dark">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  {notice.text}{" "}
                  {notice.passCode && <strong className="font-mono">{notice.passCode}</strong>}
                </span>
              </p>
            )}
          </div>

          {/* Under the card: the total, after the resend countdown on step 2. */}
          <p className="mt-3 text-center text-xs text-muted">
            {panel === 1 && otp && flow.step === "otp" && (
              <>
                <ResendIn
                  sentAt={otp.sentAt}
                  busy={busy}
                  onResend={async () => {
                    await sendCode(otp.email);
                    otpRef.current?.focus();
                  }}
                />
                <span className="mx-1.5" aria-hidden="true">•</span>
              </>
            )}
            <span aria-live="polite">{b.total(data.seats, total)}</span>
          </p>
        </form>
      </section>

      {/* ---------- Phone: the chosen pass, always one tap from booking ---------- */}
      <div
        inert={formInView}
        className={`bar-in fixed inset-x-0 bottom-0 z-40 border-t border-line bg-washi/95 px-4 pb-safe pt-3 shadow-[0_-12px_30px_-20px_rgb(28_27_26/0.5)] backdrop-blur-sm transition-transform duration-300 ease-out-expo md:hidden ${
          formInView ? "translate-y-full" : ""
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <p aria-live="polite" className="min-w-0 text-[clamp(0.875rem,4.1vw,1.0625rem)] font-bold leading-tight">
            {t.sticky.date} • {orderLabel(current, data.seats)}
          </p>
          <a href="#book-seat" className="btn-primary shrink-0 rounded-md px-4 py-2.5 text-base">
            {t.sticky.cta}
          </a>
        </div>
      </div>
    </>
  );
}

/** "STEP 1 OF 3: ENTER DETAILS". Each panel carries its own, so it slides with the step. */
function StepPill({ n, className = "" }: { n: 1 | 2 | 3; className?: string }) {
  return (
    <p className={`mb-3 w-fit rounded-full bg-[#FBE9E7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-vermilion ${className}`}>
      {t.booking.stepOf(n, t.booking.steps[n - 1])}
    </p>
  );
}

/** Label, then the error (above the input, so the row's inputs stay on one line), then the control. */
function Field({ id, label, error, children }: { id: string; label: string; error?: string | false; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-semibold leading-snug">
        {label}
      </label>
      {error && (
        <p id={`${id}-error`} className="mt-1 flex items-start gap-1 text-xs font-medium text-vermilion">
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
      {children}
    </div>
  );
}

/** "Resend OTP in 42s", then a Resend button. Ticks on its own so the rest of the form doesn't re-render. */
function ResendIn({ sentAt, busy, onResend }: { sentAt: number; busy: Busy; onResend: () => Promise<void> }) {
  const b = t.booking;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= sentAt + RESEND_MS) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [sentAt]);
  const s = Math.max(0, Math.ceil((sentAt + RESEND_MS - now) / 1000));

  if (busy === "sending") return <span>{b.sending}</span>;
  if (s > 0) return <span className="tabular-nums">{b.resendIn(s)}</span>;
  return (
    <button type="button" disabled={!!busy} onClick={onResend} className="font-semibold text-vermilion underline underline-offset-2 hover:text-vermilion-dark disabled:opacity-60">
      {b.resend}
    </button>
  );
}

/**
 * Panel 2, one row on desktop: email | six code boxes | button. The boxes are drawn over one invisible
 * native input, so paste and iOS/Android code autofill keep working; it submits itself on the sixth digit.
 * After verification (e.g. Razorpay was closed): the order and a Pay button, no second code needed.
 */
function OtpPanel({ email, sentAt, verified, busy, total, summary, inputRef, onEditEmail }: {
  email: string;
  sentAt: number;
  verified: boolean;
  busy: Busy;
  total: string;
  summary: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onEditEmail: () => void;
}) {
  const b = t.booking;
  const [code, setCode] = useState("");
  const [focused, setFocused] = useState(false);
  useEffect(() => setCode(""), [sentAt]); // a new code empties the boxes

  const label =
    busy === "verifying" ? b.verifying : busy === "paying" ? b.opening : busy === "confirming" ? b.confirming : busy === "redirecting" ? b.openingPass : verified ? b.pay(total) : b.verify(total);

  return (
    <div className="flex flex-col items-center justify-between gap-4 py-2 lg:flex-row">
      <div className="min-w-0 text-center text-sm leading-snug lg:flex-1 lg:basis-0 lg:text-left">
        {verified ? (
          <span className="font-semibold text-[#116932]">
            <MailCheck className="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />
            {b.verified}:
          </span>
        ) : (
          b.otpSentTo
        )}{" "}
        <strong className="break-all font-semibold">{email}</strong>
        <button type="button" onClick={onEditEmail} className="mx-auto mt-1 block text-xs font-medium text-vermilion underline underline-offset-2 hover:text-vermilion-dark lg:mx-0">
          {b.editEmail}
        </button>
      </div>

      {verified ? (
        <p className="flex h-11 items-center rounded-lg border border-line bg-white px-4 text-sm font-semibold">{summary}</p>
      ) : (
        <div className="relative flex w-full max-w-[19rem] gap-1.5 sm:w-auto sm:gap-2">
          <label htmlFor="otp" className="sr-only">
            {b.otpLabel}
          </label>
          {Array.from({ length: 6 }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={`grid h-11 min-w-0 flex-1 place-items-center rounded-lg border bg-white text-center text-lg font-semibold tabular-nums transition-colors sm:w-11 sm:flex-none ${
                focused && i === Math.min(code.length, 5) ? "border-vermilion" : "border-line"
              }`}
            >
              {code[i]}
            </span>
          ))}
          <input
            ref={inputRef}
            id="otp"
            name="otp"
            value={code}
            inputMode="numeric"
            autoComplete="one-time-code"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              // Paste of "123 456" or "Your code is 123456" still lands as six digits.
              const v = e.target.value.replace(/\D/g, "").slice(0, 6);
              setCode(v);
              if (v.length === 6) e.currentTarget.form?.requestSubmit();
            }}
            className="absolute inset-0 size-full cursor-text text-base opacity-0"
          />
        </div>
      )}

      <div className="flex w-full justify-end lg:flex-1 lg:basis-0">
        <button type="submit" disabled={!!busy} aria-busy={!!busy} className={`${cta} h-[44px] w-full lg:w-auto`}>
          {label}
          {!busy && (verified ? <Lock className="size-4" strokeWidth={2.5} aria-hidden="true" /> : <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />)}
        </button>
      </div>
    </div>
  );
}
