// Run: npm run check
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { formatPrice, normalizePhone, orderLabel, passLabel, passLink, passWhatsappUrl, phoneDisplay, validateBooking } from "./booking.ts";

assert.equal(normalizePhone("+91 98986-75423"), "9898675423");
assert.equal(normalizePhone("09898675423"), "9898675423");
assert.equal(phoneDisplay("+919898675423"), "+91 98986 75423");

const base = { fullName: "Asha K", phone: "+91 98986 75423", email: "asha@gmail.com" };
assert.deepEqual(validateBooking(base), {});
assert.deepEqual(validateBooking({ ...base, fullName: " ", phone: "12345 67890" }), { fullName: true, phone: true });
assert.deepEqual(validateBooking({ ...base, phone: "98986" }), { phone: true });
for (const bad of ["", "asha", "asha@gmail", "asha @gmail.com", "@gmail.com", "asha@gmail.c"]) {
  assert.deepEqual(validateBooking({ ...base, email: bad }), { email: true }, bad);
}
assert.deepEqual(validateBooking({ ...base, email: "  Asha.K+ws@Example.co.in " }), {});

assert.equal(formatPrice(999), "₹999");
assert.equal(formatPrice(2499), "₹2,499");
const standard = { name: "Standard Pass", priceInr: 1499 };
assert.equal(passLabel(standard), "Standard Pass (₹1,499)");
assert.equal(orderLabel(standard, 1), "Standard Pass (₹1,499)");
assert.equal(orderLabel({ name: "VIP", priceInr: 2499 }, 3), "VIP × 3 (₹7,497)");

assert.equal(passLink("https://wabisabi.in", { bookingCode: "WS-DEC24-AB12CD", qrToken: "f00d" }), "https://wabisabi.in/pass/WS-DEC24-AB12CD?t=f00d");
assert.equal(passLink("https://wabisabi.in", { bookingCode: "WS-DEC24-AB12CD", qrToken: null }), "https://wabisabi.in/pass/WS-DEC24-AB12CD");

const url = passWhatsappUrl(
  { bookingCode: "WS-DEC24-AB12CD", fullName: "Asha K", passName: "Premium Pass", seats: 2 },
  "https://wabisabi.in/pass/WS-DEC24-AB12CD",
);
assert.ok(url.startsWith("https://wa.me/?text="));
const text = decodeURIComponent(url.split("text=")[1]);
for (const line of ["Booking: WS-DEC24-AB12CD", "Name: Asha K", "Pass: Premium Pass × 2", "QR pass: https://wabisabi.in/pass/WS-DEC24-AB12CD"]) {
  assert.ok(text.includes(line), `missing "${line}"`);
}

// lib/perkIcons.ts is shared with the other Next.js app by copy: both must stay byte-identical.
const twin = new URL("../../../event-booking-admin/src/lib/perkIcons.ts", import.meta.url);
if (existsSync(twin)) {
  assert.equal(readFileSync(new URL("./perkIcons.ts", import.meta.url), "utf8"), readFileSync(twin, "utf8"), "perkIcons.ts differs from event-booking-admin's copy: copy one over the other");
}

console.log("booking checks passed");
