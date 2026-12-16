# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS, `lucide-react` icons, fonts via `next/font/google`. Pinned by the client brief. Frontend only for now: no backend; bookings hand off to WhatsApp / phone.

## Users

Adults (18+, any gender, any background) in the Sirus Art Cafe community, mostly reached through shared links on WhatsApp and social media and opening the page on a phone. Many read Malayalam first. Their job: decide whether this one-day workshop is for them, clear their doubts (do I need acting experience? who is it for? when and where?), and reserve a seat.

## Product Purpose

A landing page and seat-reservation front end for **"Wabi-Sabi — A One-Day Experiential Learning Workshop"**, presented by **Sirus Art Cafe** and facilitated by **M Noushad**. Success is a visitor who understands the offer within seconds and picks a pass and sends a reservation request (name, phone, pass, seats) that the organiser follows up by WhatsApp or phone.

## Positioning

Not a lecture: an interactive, theatre-based experiential learning workshop, part of the *Emotional Aesthetics* series (running for 4–5 years). It uses the Japanese idea of wabi-sabi (beauty in imperfection; kintsugi, the gold repair of broken pottery) to help participants accept setbacks in relationships, career and personal life.

## Operating Context

- Event: Thursday, December 24, 2026, full-day, at Sirus Art Cafe, Calicut. No clock times are published.
- Visual reference: the client's desktop and phone mockups, current set at .impeccable/reference/mockup2-desktop.png and mockup2-mobile.png (the first set, mockup-*.png, is superseded). The page matches them; the hero artwork, bowl, facilitator photo and logo are cut from those mockups (public/images). Swap in originals when the client has them.
- Contact / helpline: 9898675423 (call or WhatsApp; `+91 98986 75423`).
- Booking flow: form → generated reference (`WS-DEC24-XXXX`) → "Confirm via WhatsApp" opens `wa.me/919898675423` with a pre-filled message; direct `tel:` helpline as an alternative. The organiser confirms the seat; the page itself does not.
- English only. The client removed the English/Malayalam switch (Dec 16, 2026).

## Capabilities and Constraints

- Themes covered: Unlearning Wellness; Relationship Wisdom; Purpose of Brokenness.
- Takeaways: deep inner awareness; emotional regulation skills; practical frameworks for accepting imperfection; no acting experience needed.
- Passes (client-confirmed, published): Normal ₹999, Standard ₹1,499 (Most Popular, default selection), Premium ₹2,499; perks as in src/lib/content.ts. Every pass includes the full day of theater activities and a certificate of attendance.
- Seats per request: 1–5; the total (pass price × seats) is shown and sent in the WhatsApp message.
- Open: total seat count is not shown ("Limited seating" only). Venue street address not provided.

## Brand Commitments

- Names as written: "Sirus Art Cafe" (not "Sirius"), "M Noushad", "Wabi-Sabi", "Emotional Aesthetics".
- Client brief pins a Japanese kintsugi editorial look (washi paper, sumi ink, vermilion stamp red, kintsugi gold), and its palette and fonts.

## Evidence on Hand

- No real assets supplied yet (client confirmed): the Sirus Art Cafe logo, Kintsugi bowl photo and M Noushad portrait use authored stand-ins until real files are placed at `public/images/sirus-logo.png`, `public/images/kintsugi-bowl.png`, `public/images/m-noushad.png`.
- No testimonials, attendee counts, press or facilitator credentials beyond the brief. Do not invent them.

## Product Principles

1. Clarity before atmosphere: what, when, where and who must be readable at a glance.
2. Honest booking: the page sends a request; it never claims a seat is confirmed.
3. Match the client mockups; they are the visual source of truth.
4. Answer the hesitation (acting experience, eligibility, timing) before asking for the reservation.

## Accessibility & Inclusion

Mobile-first, readable on 360px screens; keyboard-operable accordion, form and dialog.
