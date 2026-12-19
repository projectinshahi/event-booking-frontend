"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, CalendarDays, ChevronDown, Clock, Info, Lock, MailCheck, MapPin } from "lucide-react";
import { t } from "@/lib/content";
import type { BookingFormData } from "@/lib/content";
import {
  formatPrice,
  orderLabel,
  orderTotal,
  ticketOf,
  cleanPhoneInput,
  validPhone,
  validateBooking,
  type BookingErrors,
} from "@/lib/booking";
import { API_URL, ApiError, PaymentCancelled, api, loadRazorpay, payWithRazorpay, type FoodItem, type Order, type Pass } from "@/lib/api";
import { useLiveUpdates } from "@/hooks/useLiveUpdates";
import { PERK_ICON_STROKE, perkIcon } from "@/lib/perkIcons";
import { CornerCrack } from "./Art";
import FoodModal, { type Cart } from "./FoodModal";

const RESEND_MS = 60_000;
/** Reuse an unpaid order only this long: well inside the booking API's 15-minute seat hold for a checkout. */
const ORDER_REUSE_MS = 10 * 60_000;
/** Seat counts, tier edits and the food menu, pushed by the booking API (Server-Sent Events). */
const LIVE_URL = `${API_URL}/api/events/stream`;
const LIVE_EVENTS = ["passes:updated", "food:updated"];
/** Matches duration-500 below: focus moves only once a slide has settled. */
const SLIDE_MS = 500;
const SLIDE = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
const TRACK_X = ["translate-x-0", "-translate-x-1/2"] as const;

/** Panel 1: details. Panel 2: the emailed code, then Razorpay. Step 3, the QR pass, is the /my-pass page. */
type Flow = { step: "details" } | { step: "otp" } | { step: "pay"; token: string };
type Busy = "" | "sending" | "verifying" | "paying" | "confirming" | "redirecting";
type FocusTarget = "" | "name" | "email" | "otp";

// Every field is 44px tall, a comfortable touch target.
const control =
  "block h-11 w-full min-w-0 rounded-lg border bg-white px-3 text-base text-ink transition-[border-color,box-shadow] placeholder:text-[#77706A] focus-visible:outline-none focus-visible:ring-2 lg:text-sm";
const field = `mt-1.5 ${control}`;
// Flex centring: Chrome's styled select (paper-select) otherwise sets its text at the top.
// The gap above lives on the wrapper, so the chevron centres on the select itself.
const selectWrap = "relative mt-1.5";
const select = `${control} paper-select flex cursor-pointer appearance-none items-center py-0 pr-9`;
const chevron = "pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink/70";
const cta =
  "inline-flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#A32620] px-6 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-[#8B1E19] disabled:cursor-wait disabled:opacity-80";
const fieldOk = "border-[#D6CCBB] focus-visible:border-ink focus-visible:ring-gold/45";
const fieldError = "border-vermilion focus-visible:ring-vermilion/20";

/**
 * Tiers (the one ticket among them) come from the admin Ticket Settings page: rendered by app/page.tsx (null when the booking API couldn't be
 * reached), then kept current by the live stream, which carries the whole list. It is patched in, so nothing
 * refetches, nothing flashes and typed details stay put.
 */
export default function BookingSection({ passes: rendered, food: renderedFood }: { passes: Pass[] | null; food: FoodItem[] }) {
  const [passes, setPasses] = useState(rendered);
  const [food, setFood] = useState(renderedFood);
  const onSale = passes?.filter(available) ?? [];
  // Once the form is up it stays, even if every tier sells out: typed details wait there for seats to free up.
  const [open, setOpen] = useState(onSale.length > 0);
  if (!open && onSale.length) setOpen(true);
  if (open) return <Booking passes={passes!} onLive={setPasses} food={food} onFood={setFood} />;
  return <NoneOnSale passes={passes} onLive={setPasses} />;
}

/** The pass list a live event carries. A reconnect's bare refetch call has none: the server sends the list itself. */
const livePasses = (data: unknown) => (data as { passes?: Pass[] } | undefined)?.passes;
const liveFood = (data: unknown) => (data as { food?: FoodItem[] } | undefined)?.food;

/** Nothing on sale, or the API was down: a tier coming back (a raised cap, a reopened tier) shows up live. */
function NoneOnSale({ passes, onLive }: { passes: Pass[] | null; onLive: (passes: Pass[]) => void }) {
  useLiveUpdates(LIVE_URL, LIVE_EVENTS, (data) => {
    const next = livePasses(data);
    if (next) onLive(next);
  });
  return (
    <section id="book-seat" aria-labelledby="book-title" className="text-center">
      <h2 id="book-title" className="text-2xl font-bold tracking-tight md:font-serif md:text-[2rem] md:font-semibold md:uppercase md:tracking-normal">
        {t.booking.heading}
      </h2>
      <p role="status" className="mx-auto mt-5 max-w-xl rounded-xl border border-line bg-surface px-5 py-6 text-[1.0625rem]">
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

const PILL_TONE = {
  plenty: ["border-emerald-200 bg-emerald-50 text-emerald-800", "bg-[#1E9E55]"],
  low: ["border-amber-300 bg-amber-50 text-amber-900", "bg-amber-500"],
  out: ["border-vermilion/30 bg-vermilion/5 text-vermilion-dark", "bg-vermilion"],
};

/** "40 seats available" (green), "Only 3 left" (amber) or "Sold out" (red). New counts that arrive live wash it gold once. */
function SeatsPill({ pass }: { pass: Pass }) {
  const out = !available(pass);
  const text = out ? (pass.isActive ? t.passes.soldOut : t.booking.unavailableCta) : t.passes.seatsLeft(pass.seatsRemaining);
  // React's "previous render" pattern: a different text than last time means fresh counts came in.
  const [last, setLast] = useState({ text, changed: false });
  if (last.text !== text) setLast({ text, changed: true });
  const [tone, dot] = PILL_TONE[out ? "out" : pass.seatsRemaining <= 5 ? "low" : "plenty"];
  return (
    <p
      key={text}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[0.8125rem] font-semibold tabular-nums ${tone} ${last.changed ? "animate-[seat-flash_1.6s_ease-out]" : ""}`}
    >
      <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
      {text}
    </p>
  );
}

function Booking({ passes, onLive, food, onFood }: {
  passes: Pass[];
  onLive: (passes: Pass[]) => void;
  food: FoodItem[];
  onFood: (food: FoodItem[]) => void;
}) {
  const b = t.booking;
  const f = t.food;

  // Seats drive the select, the total and the phone bar. Name, phone and email stay uncontrolled, so typing
  // never re-renders the form; they are read from the inputs when needed.
  const [data, setData] = useState<Pick<BookingFormData, "seats">>({ seats: 1 });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [flow, setFlow] = useState<Flow>({ step: "details" });
  // The last code sent. It outlives "Change email" so the panel doesn't go blank while it slides away.
  const [otp, setOtp] = useState<{ email: string; sentAt: number } | null>(null);
  const [busy, setBusy] = useState<Busy>("");
  const [notice, setNotice] = useState<{ text: string; passCode?: string } | null>(null);
  // The phone bar steps aside while the form itself is on screen.
  const [formInView, setFormInView] = useState(false);
  const [heights, setHeights] = useState<number[] | null>(null);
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
    const menu = liveFood(data);
    if (menu) return onFood(menu); // never held back: the menu stays live mid-checkout (see `limit`)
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
  // The tier behind the one ticket on sale (see ticketOf); it's sent with the order, never shown by name.
  const ticket = ticketOf(passes);
  // Sold out or switched off: Seats and Send OTP lock until seats come back.
  const blocked = available(ticket) ? "" : ticket.isActive ? b.soldOutCta : b.unavailableCta;
  // Fresh counts or a new per-booking limit arrived: a pick over the limit comes down to fit, and says so.
  const seen = useRef(passes);
  useEffect(() => {
    if (seen.current === passes) return;
    seen.current = passes;
    const limit = seatLimit(ticket);
    if (blocked) return setAdjusted(0); // Sold out / Unavailable on the button says it
    if (data.seats <= limit) return;
    setAdjusted(limit);
    update({ seats: limit });
  }, [passes]); // only a new tier list triggers this, not seat changes the visitor makes
  const read = (): BookingFormData => ({
    fullName: nameRef.current?.value ?? "",
    phone: phoneRef.current?.value ?? "",
    email: (emailRef.current?.value ?? "").trim().toLowerCase(),
    pass: ticket.tierId,
    ...data,
  });
  // Food pre-order (the menu between email verification and Razorpay).
  const [cart, setCart] = useState<Cart>({});
  const [foodOpen, setFoodOpen] = useState(false);
  const [foodNotice, setFoodNotice] = useState("");
  // Food in the visitor's own unpaid order holds stock, so the live counts already leave it out: add it back.
  const [ownFood, setOwnFood] = useState<Cart>({});
  const limit = (i: FoodItem) => Math.min(i.maxPerBooking, i.stockRemaining === null ? Infinity : i.stockRemaining + (ownFood[i.id] ?? 0));
  const setQty = (id: string, qty: number) => {
    setCart(({ [id]: _, ...rest }) => (qty > 0 ? { ...rest, [id]: qty } : rest));
    setFoodNotice("");
  };
  const priceOf = (lines: Cart) => Object.entries(lines).reduce((sum, [id, n]) => sum + n * (food.find((i) => i.id === id)?.priceInr ?? 0), 0);
  const foodCount = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const foodTotal = priceOf(cart);
  // A new menu (live): picks it no longer allows come down or off, and the menu says so. Never closes it.
  const seenFood = useRef(food);
  useEffect(() => {
    const before = seenFood.current;
    if (before === food) return;
    seenFood.current = food;
    let note = "";
    const next = { ...cart };
    for (const [id, qty] of Object.entries(cart)) {
      const item = food.find((i) => i.id === id);
      const max = item ? limit(item) : 0;
      if (qty <= max) continue;
      note = !item ? f.gone(before.find((i) => i.id === id)?.name ?? "An item") : max ? f.clamped(item.name, max) : f.soldOutNow(item.name);
      if (max) next[id] = max;
      else delete next[id];
    }
    if (!note) return;
    setCart(next);
    setFoodNotice(note);
  }, [food]); // only a new menu triggers this, not the visitor's own picks

  const seatTotal = orderTotal(ticket, data.seats);
  const total = formatPrice(seatTotal + foodTotal);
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

  // Panel heights drive the viewport height: panels sit side by side, so without this the card would always be
  // as tall as the taller step.
  useEffect(() => {
    const ro = new ResizeObserver(() => setHeights(panels.current.map((el) => el?.offsetHeight ?? 0)));
    for (const el of panels.current) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const viewportHeight = heights?.[panel];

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
    if (!food.length) return void (await pay(email, token)); // no menu: straight on to checkout
    setBusy("");
    setFoodOpen(true);
  }

  /** `items`: from the food menu (which stays open until the order exists). Without: no menu on sale. */
  async function pay(email: string, token: string, items?: Cart) {
    const d = read();
    setBusy("paying");
    setNotice(null);
    setFoodNotice("");
    let paidCode = "";
    let checkoutOpen = false;
    try {
      const lines = items ?? {};
      const foodItems = Object.entries(lines).map(([foodItemId, quantity]) => ({ foodItemId, quantity }));
      const input = { fullName: d.fullName.trim(), phone: d.phone, email, passTier: d.pass, seats: d.seats, foodItems };
      // The expected total too: a price changed since the last order makes a new one, never a stale charge.
      const key = JSON.stringify({ ...input, total: orderTotal(ticket, d.seats) + priceOf(lines) });
      if (order.current?.key !== key || Date.now() - order.current.at > ORDER_REUSE_MS) {
        order.current = { key, at: Date.now(), order: await api.createOrder({ ...input, emailVerificationToken: token }) };
        setOwnFood(lines);
      }
      const o = order.current.order;
      setFoodOpen(false); // Razorpay opens in its own layer, which can't sit above a modal dialog
      checkoutOpen = true;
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
      if (e instanceof ApiError && e.status === 409 && e.data.food) {
        // The menu moved under them (sold out, a smaller limit, paused): fresh counts in, and the menu (re)opens
        // to fix the order. Seats, details and the rest of the order stay.
        onFood(e.data.food as FoodItem[]);
        setFoodOpen(true);
        setFoodNotice(e.message);
      } else if (e instanceof ApiError && e.status === 409) {
        // Seats went while they were checking out, at the order, or at a payment that outlived its seat hold
        // (refunded, the message says): back to the tier and seat pickers. The fresh counts came in live
        // meanwhile and go in on arrival there.
        order.current = null;
        setOwnFood({});
        setFoodOpen(false);
        slideTo({ step: "details" }, "");
        setNotice({ text: e.message });
      } else if (paidCode) setNotice({ text: b.paidButUnconfirmed, passCode: paidCode }); // the Razorpay webhook will finish it
      else if (e instanceof PaymentCancelled) setNotice({ text: b.payCancelled });
      else if (e instanceof ApiError && e.data.emailUnverified) {
        setFoodOpen(false);
        slideTo({ step: "details" }, "email"); // the 30-minute verification ran out: send a fresh code
        setNotice({ text: e.message });
      } else if (items && !checkoutOpen) setFoodNotice((e as Error).message); // the menu is still open: say it there
      else setNotice({ text: (e as Error).message });
    }
    setBusy("");
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (flow.step !== "details" && otp) {
      if (flow.step === "pay") return food.length ? setFoodOpen(true) : void pay(otp.email, flow.token);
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
    setOwnFood({});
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
      {/* ---------- Left: the event, and what the ticket includes (the admin's Ticket Settings, live) ---------- */}
      <section aria-labelledby="book-title" className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-vermilion-dark/80">{b.eyebrow}</p>
          <h2 id="book-title" className="mt-3 font-serif text-4xl font-semibold leading-[1.1] text-[#1E1C1A] lg:text-5xl">
            {b.title}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-600">
            {(
              [
                [CalendarDays, b.when],
                [MapPin, b.where],
                [Clock, b.length],
              ] as const
            ).map(([Icon, text]) => (
              <li key={text} className="inline-flex items-center gap-1.5">
                <Icon className="size-4 shrink-0 text-stone-500" strokeWidth={1.75} aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-xl text-[1.0625rem] leading-relaxed text-stone-600">{b.summary}</p>
          {ticket.perks.length > 0 && (
            <>
              <hr className="my-6 border-stone-200/80" />
              <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-500">{b.featuresLabel}</h3>
              <ul className="mt-4 space-y-3">
                {ticket.perks.map((perk, i) => {
                  const icon = perkIcon(perk.icon); // none: the text keeps its place in line
                  return (
                    <li key={i} className="flex items-start gap-3 text-[0.9375rem] leading-snug text-[#1E1C1A]">
                      <span className="grid size-5 shrink-0 place-items-center">
                        {icon && <icon.Icon className="size-[18px] text-stone-700" strokeWidth={PERK_ICON_STROKE} aria-hidden="true" />}
                      </span>
                      {perk.text}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          <p className="mt-6 text-sm text-stone-500">{b.note}</p>
        </div>

        {/* ---------- Right: the ticket. Two panels on a sliding track: details -> email code & Razorpay, then /my-pass ---------- */}
        <div id="book-seat" className="scroll-mt-24 lg:col-span-5">
          <form
            ref={formRef}
            noValidate
            onSubmit={onSubmit}
            onFocus={() => {
              void loadRazorpay().catch(() => {}); // warm up; a real failure is reported at payment time
            }}
          >
            <div className="crack-draw relative rounded-2xl border border-stone-200/80 bg-white shadow-sm">
              {/* Kintsugi seams in two corners, clipped to the card (which itself lets the notches through). */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                <CornerCrack variant={1} className="absolute right-0 top-0 size-24 text-gold opacity-35" />
                <CornerCrack variant={0} className="absolute bottom-0 left-0 size-20 rotate-180 text-gold opacity-35" />
              </div>

              <div className="relative flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5 sm:px-6">
                <StepPill n={panel === 0 ? 1 : 2} />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="rounded-full border border-line bg-white px-3 py-1 text-[0.8125rem] font-semibold tabular-nums">{b.perSeat(formatPrice(ticket.priceInr))}</p>
                  <SeatsPill pass={ticket} />
                </div>
              </div>

              {/* The perforation: a dashed tear line, a half-round notch bitten out of each edge. */}
              <div aria-hidden="true" className="relative -mx-px h-4">
                <span className="absolute inset-x-5 top-1/2 border-t border-dashed border-stone-300" />
                <span className="absolute -left-2 top-0 size-4 rounded-full border border-stone-200/80 bg-[#F7F3EC] [clip-path:inset(0_0_0_50%)]" />
                <span className="absolute -right-2 top-0 size-4 rounded-full border border-stone-200/80 bg-[#F7F3EC] [clip-path:inset(0_50%_0_0)]" />
              </div>

              <div className="relative px-5 pb-5 pt-3 sm:px-6">
                {/* Only translate and opacity animate on the track; the viewport eases its height to the active panel. */}
                <div className={`relative -mx-1.5 overflow-hidden transition-[height] ${SLIDE}`} style={viewportHeight ? { height: viewportHeight } : undefined}>
                  <div className={`flex w-[200%] items-start transition-transform ${SLIDE} ${TRACK_X[panel]}`}>
                    {/* ---- 1. Guest details ---- */}
                    <div {...panelProps(0)}>
                      <div className="space-y-4">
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
                              {/* Locked when sold out, still showing the visitor's pick. */}
                              {Array.from({ length: blocked ? data.seats : seatLimit(ticket) }, (_, i) => i + 1).map((n) => (
                                <option key={n} value={n}>
                                  {b.seatOption(n)}
                                </option>
                              ))}
                            </select>
                            <ChevronDown className={chevron} aria-hidden="true" />
                          </div>
                        </Field>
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
                      <p aria-live="polite" className="mt-5 flex items-center justify-between gap-3 rounded-lg bg-[#F7F3EC] px-4 py-3 text-sm">
                        <span>{b.totalFor(data.seats, foodCount)}</span>
                        <strong className="text-base font-semibold tabular-nums">{total}</strong>
                      </p>
                      {/* No focus on press: blurring a bad number would show its error and shift the button before
                          the click lands. The submit check shows it instead. */}
                      <button
                        type="submit"
                        disabled={!!busy || !!blocked}
                        aria-busy={!!busy}
                        onMouseDown={(e) => e.preventDefault()}
                        className={`${cta} mt-4 w-full ${blocked ? "cursor-not-allowed! bg-[#8C857C]! opacity-100!" : ""}`}
                      >
                        {blocked || (busy === "sending" ? b.sending : b.sendOtp)}
                        {!busy && !blocked && <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />}
                      </button>
                    </div>

                    {/* ---- 2. Email code, then Razorpay ---- */}
                    <div {...panelProps(1)}>
                      {otp && (
                        <OtpPanel
                          email={otp.email}
                          sentAt={otp.sentAt}
                          verified={flow.step === "pay"}
                          busy={busy}
                          total={total}
                          summary={orderLabel(ticket, data.seats) + (foodCount ? f.andFood(foodCount) : "")}
                          inputRef={otpRef}
                          onEditEmail={editEmail}
                        />
                      )}
                      {otp && flow.step === "otp" && (
                        <p className="mt-3 text-center text-xs text-muted">
                          <ResendIn
                            sentAt={otp.sentAt}
                            busy={busy}
                            onResend={async () => {
                              await sendCode(otp.email);
                              otpRef.current?.focus();
                            }}
                          />
                        </p>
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
            </div>
            <p className="mt-3 text-center text-xs text-stone-500">{b.trust}</p>
          </form>
        </div>
      </section>

      <FoodModal
        open={foodOpen}
        items={food}
        cart={cart}
        limit={limit}
        onQty={setQty}
        count={foodCount}
        foodTotal={foodTotal}
        seatTotal={seatTotal}
        busy={busy === "paying"}
        notice={foodNotice}
        onContinue={() => otp && flow.step === "pay" && void pay(otp.email, flow.token, cart)}
        onSkip={() => {
          setCart({});
          if (otp && flow.step === "pay") void pay(otp.email, flow.token, {});
        }}
        onClose={() => {
          setFoodOpen(false);
          setFoodNotice("");
        }}
      />

      {/* ---------- Phone: the chosen pass, always one tap from booking ---------- */}
      <div
        inert={formInView}
        className={`bar-in fixed inset-x-0 bottom-0 z-40 border-t border-line bg-washi/95 px-4 pb-safe pt-3 shadow-[0_-12px_30px_-20px_rgb(28_27_26/0.5)] backdrop-blur-sm transition-transform duration-300 ease-out-expo md:hidden ${
          formInView ? "translate-y-full" : ""
        }`}
      >
        <div className="mx-auto flex max-w-md items-center justify-between gap-3">
          <p aria-live="polite" className="min-w-0 text-[clamp(0.875rem,4.1vw,1.0625rem)] font-bold leading-tight">
            {t.sticky.date} • {orderLabel(ticket, data.seats)}
          </p>
          <a href="#book-seat" className="btn-primary shrink-0 rounded-md px-4 py-2.5 text-base">
            {t.sticky.cta}
          </a>
        </div>
      </div>
    </>
  );
}

/** "STEP 1 OF 3 • GUEST DETAILS", at the top of the ticket. */
function StepPill({ n }: { n: 1 | 2 | 3 }) {
  return (
    <p className="w-fit rounded-full bg-[#FBE9E7] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-vermilion">
      {t.booking.stepOf(n, t.booking.steps[n - 1])}
    </p>
  );
}

/** Label, then the error, then the control. */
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
 * Panel 2, stacked: email, six code boxes, button. The boxes are drawn over one invisible native input, so
 * paste and iOS/Android code autofill keep working; it submits itself on the sixth digit.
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
    <div className="flex flex-col items-center gap-4 py-1">
      <div className="min-w-0 text-center text-sm leading-snug">
        {verified ? (
          <span className="font-semibold text-[#116932]">
            <MailCheck className="mr-1 inline size-4 align-[-3px]" aria-hidden="true" />
            {b.verified}:
          </span>
        ) : (
          b.otpSentTo
        )}{" "}
        <strong className="break-all font-semibold">{email}</strong>
        <button type="button" onClick={onEditEmail} className="mx-auto mt-1 block text-xs font-medium text-vermilion underline underline-offset-2 hover:text-vermilion-dark">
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

      <button type="submit" disabled={!!busy} aria-busy={!!busy} className={`${cta} w-full`}>
        {label}
        {!busy && (verified ? <Lock className="size-4" strokeWidth={2.5} aria-hidden="true" /> : <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />)}
      </button>
    </div>
  );
}
