// Client for the Express booking API (event-booking-backend). Shapes mirror controllers/bookingController.ts.
import type { PassId } from "./content";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000").replace(/\/+$/, "");
/** The /my-pass session: an HTTP-only cookie on this site, set by /verify-payment through app/api/[...path]. */
export const ATTENDEE_COOKIE = "ws_user_token";

/** A tier as GET /api/passes sends it, cheapest first. Edited on the admin Pass Tiers page. */
export interface Pass {
  tierId: PassId;
  name: string;
  tagline: string;
  priceInr: number;
  /** `icon` is a key of lib/perkIcons.ts; "" or null is a text-only perk. May be empty. */
  perks: { icon?: string | null; text: string }[];
  seatCap: number;
  /** The most seats one booking can take, set per tier in the admin. Absent from an API older than that. */
  maxSeatsPerBooking?: number;
  /** False when the organizer paused the tier: shown as sold out. */
  isActive: boolean;
  seatsRemaining: number;
}

export interface Receipt {
  bookingCode: string;
  fullName: string;
  email: string;
  phone: string; // +91XXXXXXXXXX
  passTier: PassId;
  passName: string;
  seats: number;
  unitPriceInr: number;
  totalAmountInr: number;
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  paymentMethod: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  /** Present only once paid: the QR payload's secret. */
  qrToken: string | null;
  checkedIn: boolean;
}

export interface MyPasses {
  email: string;
  /** Paid passes only, newest first. */
  passes: Receipt[];
}

export interface CreateOrderInput {
  fullName: string;
  phone: string;
  email: string;
  passTier: PassId;
  seats: number;
  emailVerificationToken: string;
}

export interface Order {
  bookingCode: string;
  orderId: string;
  amount: number; // paise
  currency: "INR";
  keyId: string;
  booking: Receipt;
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly data: Record<string, unknown> = {}) {
    super(message);
  }
}

/** `base` "" goes through this site's /api proxy instead of straight to the API. */
async function call<T>(path: string, body?: unknown, base = API_URL): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${base}/api${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Can't reach the booking server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => ({}));
  // Validation errors come back as { issues: [{ message }] }: show the first, it names the field.
  if (!res.ok) throw new ApiError(data.issues?.[0]?.message ?? data.error ?? `Something went wrong (${res.status}). Please try again.`, res.status, data);
  return data as T;
}

export const api = {
  sendOtp: (email: string) => call<{ ok: true; resendAfter: number }>("/bookings/send-otp", { email }),
  verifyOtp: (email: string, otp: string) => call<{ emailVerificationToken: string }>("/bookings/verify-otp", { email, otp }),
  createOrder: (input: CreateOrderInput) => call<Order>("/bookings/create-order", input),
  verifyPayment: (p: { bookingCode: string; razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }) =>
    call<{ receipt: Receipt }>("/bookings/verify-payment", p, ""), // its response logs this browser into /my-pass
  attendee: {
    me: () => call<MyPasses>("/attendee/me", undefined, ""),
    logout: () => call<{ ok: true }>("/attendee/logout", {}, ""),
  },
};

/** The JSON the pass QR encodes and the door scanner reads. */
export const qrPayload = (r: Pick<Receipt, "bookingCode" | "qrToken">) => JSON.stringify({ bookingCode: r.bookingCode, qrToken: r.qrToken });

// ---------- Razorpay Checkout ----------

type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void };
  }
}

export class PaymentCancelled extends Error {}

let script: Promise<void> | null = null;
/** checkout.js loads on demand (first focus in the form), never with the page. */
export const loadRazorpay = () =>
  (script ??= new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => {
      script = null;
      s.remove();
      reject(new ApiError("Couldn't load the payment window. Check your connection and try again.", 0));
    };
    document.head.append(s);
  }));

/** Opens Checkout for a created order. Resolves with the signed result; rejects with PaymentCancelled if closed. */
export async function payWithRazorpay(order: Order): Promise<RazorpaySuccess> {
  await loadRazorpay();
  const b = order.booking;
  return new Promise((resolve, reject) => {
    new window.Razorpay!({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Wabi-Sabi Workshop",
      description: `${b.passName} × ${b.seats} · Dec 24, Sirus Art Cafe`,
      prefill: { name: b.fullName, email: b.email, contact: b.phone },
      notes: { bookingCode: order.bookingCode },
      theme: { color: "#B82925" },
      handler: resolve,
      // Razorpay shows failures and retries inside its own window; closing it is the only way out.
      modal: { ondismiss: () => reject(new PaymentCancelled()) },
    }).open();
  });
}
