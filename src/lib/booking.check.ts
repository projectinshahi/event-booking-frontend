// Run: npm run check
import assert from "node:assert/strict";
import { formatPrice, makeBookingRef, normalizePhone, orderLabel, passLabel, validateBooking, whatsappUrl } from "./booking.ts";

assert.equal(normalizePhone("+91 98986-75423"), "9898675423");
assert.equal(normalizePhone("09898675423"), "9898675423");

const base = { fullName: "Asha K", phone: "+91 98986 75423", pass: "standard" as const, seats: 1 };
assert.deepEqual(validateBooking(base), {});
assert.deepEqual(validateBooking({ ...base, fullName: " ", phone: "12345 67890" }), { fullName: true, phone: true });
assert.deepEqual(validateBooking({ ...base, phone: "98986" }), { phone: true });

assert.equal(formatPrice(999), "₹999");
assert.equal(formatPrice(2499), "₹2,499");
assert.equal(passLabel("standard"), "Standard Pass (₹1,499)");
assert.equal(orderLabel("standard", 1), "Standard Pass (₹1,499)");
assert.equal(orderLabel("premium", 3), "Premium Pass × 3 (₹7,497)");

assert.match(makeBookingRef(), /^WS-DEC24-[A-HJ-NP-Z2-9]{4}$/);

const url = whatsappUrl({ ...base, fullName: "  Asha K ", pass: "premium", seats: 2 }, "WS-DEC24-AB12");
assert.ok(url.startsWith("https://wa.me/919898675423?text="));
const text = decodeURIComponent(url.split("text=")[1]);
for (const line of ["Booking ref: WS-DEC24-AB12", "Name: Asha K", "Phone: +91 9898675423", "Pass: Premium Pass (₹2,499)", "Seats: 2", "Total: ₹4,998"]) {
  assert.ok(text.includes(line), `missing "${line}"`);
}

console.log("booking checks passed");
