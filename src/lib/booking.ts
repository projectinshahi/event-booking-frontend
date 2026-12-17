import type { BookingFormData, PassId } from "./content";

/** The fields of a pass the labels need (lib/api.ts Pass). */
type Priced = { name: string; priceInr: number };

export const PHONE_DISPLAY = "9898675423";
export const PHONE_TEL = "tel:+919898675423";
export const MAX_SEATS = 5;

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

/** Strips spaces, dashes, a leading +91 / 91 / 0, leaving the 10-digit number. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/** "+919876543210" -> "+91 98765 43210" */
export const phoneDisplay = (p: string) => p.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");

export type BookingErrors = Partial<Record<"fullName" | "phone" | "email", true>>;

export function validateBooking(d: Pick<BookingFormData, "fullName" | "phone" | "email">): BookingErrors {
  const errors: BookingErrors = {};
  if (d.fullName.trim().length < 2) errors.fullName = true;
  // Indian mobile numbers are 10 digits starting 6-9.
  if (!/^[6-9]\d{9}$/.test(normalizePhone(d.phone))) errors.phone = true;
  // Catches typos only; the one-time code proves the address is real.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())) errors.email = true;
  return errors;
}

/** "Save on WhatsApp": the attendee sends their own pass link to a chat of their choice (or themselves). */
/** A pass page link that opens on any device, as in the pass email: ?t= is the pass's QR token. */
export const passLink = (origin: string, r: { bookingCode: string; qrToken: string | null }) =>
  `${origin}/pass/${encodeURIComponent(r.bookingCode)}${r.qrToken ? `?t=${encodeURIComponent(r.qrToken)}` : ""}`;

export function passWhatsappUrl(p: { bookingCode: string; fullName: string; passName: string; seats: number }, url: string): string {
  const text = [
    `My Wabi-Sabi workshop pass`,
    `Booking: ${p.bookingCode}`,
    `Name: ${p.fullName}`,
    `Pass: ${p.passName} × ${p.seats}`,
    `Dec 24, 2026 • Sirus Art Cafe, Calicut`,
    ``,
    `QR pass: ${url}`,
  ].join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
