// Run: npm run check
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { cleanPhoneInput, formatPrice, orderLabel, phoneDisplay, ticketOf, validPhone, validateBooking } from "./booking.ts";

for (const ok of ["9898675423", "98986 75423", "+91 98986 75423", "+919898675423", "91 9898675423", "6000000000"]) assert.ok(validPhone(ok), ok);
for (const bad of ["", "5898675423", "989867542", "98986754231", "09898675423", "+92 9898675423", "+91 98986-75423", "9898a75423"]) {
  assert.ok(!validPhone(bad), bad);
}
assert.equal(cleanPhoneInput("+91 98a98-6+7"), "+91 989867");
assert.equal(cleanPhoneInput(" +98"), " 98"); // + only as the very first character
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
assert.equal(orderLabel({ priceInr: 999 }, 1), "1 seat (₹999)");
assert.equal(orderLabel({ priceInr: 1499 }, 3), "3 seats (₹4,497)");

// The ticket: the tier switched on; with several, the cheapest (listed first) that has seats; else sold out or off.
const tier = (tierId: string, isActive: boolean, seatsRemaining = 10) => ({ tierId, isActive, seatsRemaining });
assert.equal(ticketOf([tier("normal", false), tier("standard", true), tier("premium", false)]).tierId, "standard");
assert.equal(ticketOf([tier("normal", true), tier("standard", true)]).tierId, "normal");
assert.equal(ticketOf([tier("normal", true, 0), tier("standard", true)]).tierId, "standard");
assert.equal(ticketOf([tier("normal", true, 0), tier("standard", false)]).tierId, "normal"); // sold out, still the ticket
assert.equal(ticketOf([tier("normal", false), tier("standard", false)]).tierId, "normal");
// The API's pick wins: a paused ticket priced above another tier is still the ticket.
assert.equal(ticketOf([tier("normal", false), { ...tier("standard", false), isTicket: true }]).tierId, "standard");

// Shared with the other Next.js app by copy: each pair must stay byte-identical.
for (const file of ["lib/perkIcons.ts", "hooks/useLiveUpdates.ts"]) {
  const twin = new URL(`../../../event-booking-admin/src/${file}`, import.meta.url);
  if (existsSync(twin)) {
    assert.equal(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), readFileSync(twin, "utf8"), `${file} differs from event-booking-admin's copy: copy one over the other`);
  }
}

console.log("booking checks passed");
