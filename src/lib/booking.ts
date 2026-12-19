import type { BookingFormData } from "./content";

/** The field of a pass the labels need (lib/api.ts Pass). */
type Priced = { priceInr: number };

export const PHONE_DISPLAY = "9898675423";
export const PHONE_TEL = "tel:+919898675423";

/** ₹1,499 */
export const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");
/**
 * The one ticket the page sells, as the booking API marks it (isTicket), so a paused ticket stays the same one.
 * From an API older than that: the tier switched on (the cheapest with seats left, if several); none on, the first.
 * Visitors never see tier names.
 */
type Sellable = { isTicket?: boolean; isActive: boolean; seatsRemaining: number };
export const ticketOf = <T extends Sellable>(passes: T[]) =>
  passes.find((p) => p.isTicket) ?? passes.find((p) => p.isActive && p.seatsRemaining > 0) ?? passes.find((p) => p.isActive) ?? passes[0];
/** Pass price × seats. */
export const orderTotal = (p: Priced, seats: number) => p.priceInr * seats;
/** "1 seat (₹999)", "2 seats (₹1,998)" */
export const orderLabel = (p: Priced, seats: number) => `${seats} ${seats === 1 ? "seat" : "seats"} (${formatPrice(orderTotal(p, seats))})`;

/** "1× Artisan Sandwich, 2× Masala Chai" */
export const foodSummary = (lines: { name: string; quantity: number }[]) => lines.map((l) => `${l.quantity}× ${l.name}`).join(", ");

/** What the WhatsApp field lets through as it's typed: digits, spaces and one leading +. */
export const cleanPhoneInput = (raw: string) => raw.replace(/[^\d+ ]/g, "").replace(/(?!^)\+/g, "");

/** A 10-digit Indian mobile (6-9 first), optionally after +91 or 91; spaces ignored. The API accepts all of these. */
export const validPhone = (raw: string) => /^(?:\+91|91)?[6-9]\d{9}$/.test(raw.replace(/\s/g, ""));

/** "+919876543210" -> "+91 98765 43210" */
export const phoneDisplay = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");

export type BookingErrors = Partial<Record<"fullName" | "phone" | "email", true>>;

export function validateBooking(d: Pick<BookingFormData, "fullName" | "phone" | "email">): BookingErrors {
  const errors: BookingErrors = {};
  if (d.fullName.trim().length < 2) errors.fullName = true;
  if (!validPhone(d.phone)) errors.phone = true;
  // Catches typos only; the one-time code proves the address is real.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) errors.email = true;
  return errors;
}
