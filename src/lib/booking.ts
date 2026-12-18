import type { BookingFormData, PassId } from "./content";

/** The fields of a pass the labels need (lib/api.ts Pass). */
type Priced = { name: string; priceInr: number };

export const PHONE_DISPLAY = "9898675423";
export const PHONE_TEL = "tel:+919898675423";

/** Tier colours: the phone price chips and the pass badge. */
export const TIER_CHIP: Record<PassId, string> = {
  normal: "bg-[#EAE3D6] text-ink",
  standard: "bg-gold text-white",
  premium: "bg-[#2D2A27] text-white",
};

/** ₹1,499 */
export const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");
/** Standard Pass (₹1,499) */
export const passLabel = (p: Priced) => `${p.name} (${formatPrice(p.priceInr)})`;
/** Pass price × seats. */
export const orderTotal = (p: Priced, seats: number) => p.priceInr * seats;
/** One seat: "Standard Pass (₹1,499)"; more: "Standard Pass × 2 (₹2,998)". */
export const orderLabel = (p: Priced, seats: number) =>
  seats === 1 ? passLabel(p) : `${p.name} × ${seats} (${formatPrice(orderTotal(p, seats))})`;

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
