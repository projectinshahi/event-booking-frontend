"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, Minus, Plus, UtensilsCrossed, X } from "lucide-react";
import { FOOD_CATEGORIES, type FoodItem } from "@/lib/api";
import { formatPrice } from "@/lib/booking";
import { t } from "@/lib/content";

/** Food item id -> quantity. */
export type Cart = Record<string, number>;

type Category = "" | FoodItem["category"];

/**
 * The optional pre-order between email verification and Razorpay. A native modal <dialog>: Esc, the focus trap
 * and an inert page behind it come free. The menu is live: cards change in place while it's open.
 */
export default function FoodModal({ open, items, cart, limit, onQty, count, foodTotal, seatTotal, busy, notice, onSkip, onContinue, onClose }: {
  open: boolean;
  items: FoodItem[];
  cart: Cart;
  /** The most of an item this visitor can have now. 0: sold out. */
  limit: (item: FoodItem) => number;
  onQty: (id: string, qty: number) => void;
  count: number;
  foodTotal: number;
  seatTotal: number;
  /** Creating the order: nothing can change or close until it's done. */
  busy: boolean;
  /** Why the order changed (a live sold-out or a smaller limit), or why it couldn't be placed. */
  notice: string;
  onSkip: () => void;
  onContinue: () => void;
  onClose: () => void;
}) {
  const f = t.food;
  const ref = useRef<HTMLDialogElement>(null);
  const [category, setCategory] = useState<Category>("");

  useEffect(() => {
    const d = ref.current;
    if (open && !d?.open) {
      d?.showModal();
      d?.querySelector<HTMLElement>("#food-title")?.focus(); // not the ×: its focus ring would greet everyone who typed their code
    }
    if (!open && d?.open) d.close();
  }, [open]);

  const shown = category ? items.filter((i) => i.category === category) : items;

  return (
    <dialog
      ref={ref}
      aria-labelledby="food-title"
      aria-describedby="food-subtitle"
      onCancel={(e) => {
        e.preventDefault(); // Esc: closing goes through onClose, and waits while the order is placed
        if (!busy) onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()} // the backdrop
      className="m-auto hidden max-h-[min(92dvh,54rem)] w-[calc(100%-1.5rem)] max-w-3xl flex-col overflow-hidden rounded-2xl border border-line bg-[#FAF7F2] p-0 text-ink shadow-[0_30px_80px_-30px_rgb(28_27_26/0.6)] backdrop:bg-black/45 backdrop:backdrop-blur-xs open:flex"
    >
      <header className="relative border-b border-line px-5 pb-4 pt-5 sm:px-7">
        <span className="inline-flex rounded-full bg-vermilion/10 px-2.5 py-0.5 text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-vermilion-dark">
          {f.pill}
        </span>
        <h2 id="food-title" tabIndex={-1} className="mt-2 pr-10 outline-none font-serif text-2xl font-semibold leading-tight sm:text-[1.75rem]">
          {f.title}
        </h2>
        <p id="food-subtitle" className="mt-1 text-sm text-ink/70">
          {f.subtitle}
        </p>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label={f.close}
          className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink disabled:opacity-40"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div role="group" aria-label="Category" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
          {(["", ...FOOD_CATEGORIES] as Category[]).map((c) => (
            <button
              key={c || "all"}
              type="button"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors ${
                category === c ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:border-ink/50"
              }`}
            >
              {c || f.all}
            </button>
          ))}
        </div>
      </header>

      <p role="status" className={notice ? "mx-5 mt-3 rounded-lg border border-gold/50 bg-gold/10 px-3 py-2 text-sm sm:mx-7" : ""}>
        {notice}
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7">
        {shown.length ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((item) => (
              <FoodCard key={item.id} item={item} qty={cart[item.id] ?? 0} max={limit(item)} onQty={onQty} busy={busy} />
            ))}
          </ul>
        ) : (
          <p className="py-12 text-center text-sm text-ink/60">{f.empty(category)}</p>
        )}
      </div>

      {/* Stays at the foot while the menu scrolls. */}
      <footer className="flex flex-col gap-3 border-t border-line bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <p aria-live="polite" className="text-sm font-medium tabular-nums">
          {f.summary(count, formatPrice(foodTotal), formatPrice(seatTotal + foodTotal))}
        </p>
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onSkip}
            disabled={busy}
            className="h-11 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-ink/75 underline-offset-4 transition-colors hover:text-ink hover:underline disabled:opacity-50"
          >
            {f.skip}
          </button>
          <button
            type="button"
            onClick={onContinue}
            disabled={busy}
            aria-busy={busy}
            className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-vermilion px-5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:bg-vermilion-dark disabled:cursor-wait disabled:opacity-80"
          >
            {busy ? t.booking.opening : f.continue}
            {!busy && <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />}
          </button>
        </div>
      </footer>
    </dialog>
  );
}

function FoodCard({ item, qty, max, onQty, busy }: { item: FoodItem; qty: number; max: number; onQty: (id: string, qty: number) => void; busy: boolean }) {
  const f = t.food;
  const left = item.stockRemaining;
  const hint =
    qty > 0 && qty >= max
      ? max < item.maxPerBooking
        ? f.onlyLeft(max)
        : f.maxReached(max)
      : left !== null && left > 0 && left <= 5
        ? f.onlyLeft(left)
        : "";
  return (
    <li className="flex gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_10px_24px_-22px_rgb(28_27_26/0.5)]">
      {item.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- photos come from any host the organizer pastes
        <img src={item.imageUrl} alt="" loading="lazy" className="size-20 shrink-0 rounded-lg bg-washi object-cover sm:size-24" />
      ) : (
        <span aria-hidden="true" className="grid size-20 shrink-0 place-items-center rounded-lg bg-washi text-gold/80 sm:size-24">
          <UtensilsCrossed className="size-7" strokeWidth={1.5} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="flex items-start gap-1.5 text-[0.9375rem] font-semibold leading-snug">
          <VegMark veg={item.isVeg} />
          <span className="min-w-0">
            {item.name} <span className="whitespace-nowrap">({formatPrice(item.priceInr)})</span>
          </span>
        </h3>
        {item.description && <p className="mt-0.5 line-clamp-2 text-[0.8125rem] leading-snug text-ink/65">{item.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="text-xs font-medium text-vermilion-dark">{hint}</span>
          {qty === 0 && max === 0 ? (
            <span className="rounded-lg bg-ink/[0.06] px-3 py-2 text-xs font-semibold uppercase tracking-wide text-ink/50">{f.soldOut}</span>
          ) : qty === 0 ? (
            <button
              type="button"
              onClick={() => onQty(item.id, 1)}
              disabled={busy}
              aria-label={`${f.add} ${item.name}`}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-ink px-3.5 text-sm font-semibold transition-colors hover:bg-ink hover:text-white"
            >
              <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
              {f.add}
            </button>
          ) : (
            <div className="inline-flex h-9 items-center rounded-lg border border-ink">
              <button type="button" onClick={() => onQty(item.id, qty - 1)} disabled={busy} aria-label={f.less(item.name)} className="grid h-full w-9 place-items-center rounded-l-lg hover:bg-ink/5">
                <Minus className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </button>
              <span aria-live="polite" className="w-7 text-center text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => onQty(item.id, qty + 1)}
                disabled={busy || qty >= max}
                aria-label={f.more(item.name)}
                className="grid h-full w-9 place-items-center rounded-r-lg hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
              >
                <Plus className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/** India's food mark: a square with a dot, green for vegetarian, red for non-vegetarian. */
function VegMark({ veg }: { veg: boolean }) {
  const color = veg ? "#15803D" : "#B82925";
  return (
    <span role="img" aria-label={veg ? t.food.veg : t.food.nonVeg} style={{ borderColor: color }} className="mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-[3px] border-[1.5px]">
      <span style={{ background: color }} className="size-1.5 rounded-full" />
    </span>
  );
}
