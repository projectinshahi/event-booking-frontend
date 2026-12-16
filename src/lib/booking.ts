import type { BookingFormData, PassId } from "./content";

export const PHONE_DISPLAY = "9898675423";
export const PHONE_TEL = "tel:+919898675423";
const WHATSAPP_NUMBER = "919898675423";
export const MAX_SEATS = 5;

export const PASS_IDS: PassId[] = ["normal", "standard", "premium"];
export const PASSES: Record<PassId, { name: string; price: number }> = {
  normal: { name: "Normal Pass", price: 999 },
  standard: { name: "Standard Pass", price: 1499 },
  premium: { name: "Premium Pass", price: 2499 },
};

/** ₹1,499 */
export const formatPrice = (n: number) => "₹" + n.toLocaleString("en-IN");
/** Standard Pass (₹1,499) */
export const passLabel = (id: PassId) => `${PASSES[id].name} (${formatPrice(PASSES[id].price)})`;
/** Pass price × seats. */
export const orderTotal = (id: PassId, seats: number) => PASSES[id].price * seats;
/** One seat: "Standard Pass (₹1,499)"; more: "Standard Pass × 2 (₹2,998)". */
export const orderLabel = (id: PassId, seats: number) =>
  seats === 1 ? passLabel(id) : `${PASSES[id].name} × ${seats} (${formatPrice(orderTotal(id, seats))})`;

/** Strips spaces, dashes, a leading +91 / 91 / 0, leaving the 10-digit number. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

export type BookingErrors = Partial<Record<"fullName" | "phone", true>>;

export function validateBooking(d: BookingFormData): BookingErrors {
  const errors: BookingErrors = {};
  if (d.fullName.trim().length < 2) errors.fullName = true;
  // Indian mobile numbers are 10 digits starting 6-9.
  if (!/^[6-9]\d{9}$/.test(normalizePhone(d.phone))) errors.phone = true;
  return errors;
}

// 32 symbols, no 0/O/1/I: 256 % 32 === 0, so byte % 32 is unbiased.
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makeBookingRef(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return "WS-DEC24-" + Array.from(bytes, (b) => REF_ALPHABET[b % 32]).join("");
}

export function whatsappUrl(d: BookingFormData, ref: string): string {
  const text = [
    "Hello Sirus Art Cafe! I'd like to reserve seats for Wabi-Sabi (Thursday, Dec 24, 2026).",
    "",
    `Booking ref: ${ref}`,
    `Name: ${d.fullName.trim()}`,
    `Phone: +91 ${normalizePhone(d.phone)}`,
    `Pass: ${passLabel(d.pass)}`,
    `Seats: ${d.seats}`,
    `Total: ${formatPrice(orderTotal(d.pass, d.seats))}`,
  ].join("\n");
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
