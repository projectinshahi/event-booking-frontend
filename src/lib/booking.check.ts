// Run: npm run check
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { cleanPhoneInput, formatPrice, orderLabel, passLabel, phoneDisplay, validPhone, validateBooking } from "./booking.ts";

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
const standard = { name: "Standard Pass", priceInr: 1499 };
assert.equal(passLabel(standard), "Standard Pass (₹1,499)");
assert.equal(orderLabel(standard, 1), "Standard Pass (₹1,499)");
assert.equal(orderLabel({ name: "VIP", priceInr: 2499 }, 3), "VIP × 3 (₹7,497)");

// Shared with the other Next.js app by copy: each pair must stay byte-identical.
for (const file of ["lib/perkIcons.ts", "hooks/useLiveUpdates.ts"]) {
  const twin = new URL(`../../../event-booking-admin/src/${file}`, import.meta.url);
  if (existsSync(twin)) {
    assert.equal(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), readFileSync(twin, "utf8"), `${file} differs from event-booking-admin's copy: copy one over the other`);
  }
}

console.log("booking checks passed");
