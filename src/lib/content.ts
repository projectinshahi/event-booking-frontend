export type PassId = "normal" | "standard" | "premium";

export interface BookingFormData {
  fullName: string;
  /** Indian mobile number as typed; +91 or a leading 0 is fine. */
  phone: string;
  /** Verified by a one-time code before payment; the QR pass is sent here. */
  email: string;
  pass: PassId;
  /** 1 to MAX_SEATS. */
  seats: number;
}

export const t = {
  nav: {
    about: "About",
    passes: "Passes",
    reserve: "Reserve Seat",
    menu: "Menu",
    myPass: "My pass",
    logout: "Logout",
    logoutTitle: "Log out of your pass?",
    logoutBody: "Your QR pass will disappear from this device. To see it again, open the link in your confirmation email.",
  },
  hero: {
    presents: "Sirus Art Cafe presents",
    pill: "Dec 24 • Sirus Art Cafe",
    subtitle: "A One-Day Experiential Learning Workshop",
    tagline: "Embracing Imperfections",
    description:
      "Exploring the beauty of brokenness, relationships, and unlearning wellness through theater-based experiential learning.",
    date: "December 24 • Full-Day",
    venue: "Sirus Art Cafe, Calicut",
    facilitator: "Facilitated by M\u00A0Noushad",
    support: "Support: 9898675423",
    meta: ["Dec 24, 2026", "Full-Day", "At Sirus Art Cafe"],
    facilitatedBy: "Facilitated by",
    name: "M Noushad",
  },
  about: {
    heading: "Not a lecture.",
    accent: "A day you live through.",
    lead:
      "Wabi-Sabi is an interactive, theatre-based experiential learning workshop. You won't sit and take notes. You'll move, play, reflect and talk through what it means to live with imperfection.",
    body: [
      "It is part of the Emotional Aesthetics series, which has been running for four to five years.",
      "Wabi-sabi is the Japanese way of seeing beauty in what is imperfect, impermanent and incomplete. Its best-known image is kintsugi: a broken bowl mended with gold, so the break becomes part of the bowl's story. Over the day, we bring that idea to the setbacks we carry in relationships, career and personal life.",
    ],
  },
  passes: {
    heading: "Select Your Workshop Pass",
    phoneHeading: "Choose Your Pass",
    subtitle: "All passes include full-day theater activities and certificate of attendance.",
    popular: "Most Popular",
    select: (name: string) => `Select ${name}`,
    soldOut: "Sold out",
    seatsLeft: (n: number) => (n <= 5 ? `Only ${n} left` : `${n} seats available`),
    unavailable: "Passes couldn't be loaded. Refresh the page, or call 9898675423 to book.",
    noneOnSale: "All passes are sold out. Call 9898675423 to join the waiting list.",
  },
  booking: {
    heading: "Reserve Your Seat",
    nameLabel: "Full Name",
    namePlaceholder: "Enter your full name",
    nameError: "Enter your full name.",
    phoneLabel: "WhatsApp Number",
    phonePlaceholder: "+91 98765 43210",
    phoneError: "Enter a 10-digit Indian mobile number, like 98765 43210.",
    emailLabel: "Email Address",
    emailPlaceholder: "you@example.com",
    emailError: "Enter a valid email address, like asha@gmail.com.",
    tierLabel: "Selected Tier",
    seatsLabel: "Seats",
    seatOption: (n: number) => `${n} ${n === 1 ? "Seat" : "Seats"}`,
    tierSoldOut: (name: string, next: string) => `${name} just sold out, so we've switched you to ${next}.`,
    seatsClamped: (name: string, n: number) => `${name} has ${n} ${n === 1 ? "seat" : "seats"} left, so your booking is set to ${n}.`,
    total: (seats: number, price: string) => `Total for ${seats} ${seats === 1 ? "seat" : "seats"}: ${price}`,
    steps: ["Enter Details", "Verify & Pay", "Your QR Pass"],
    stepOf: (n: number, label: string) => `Step ${n} of 3: ${label}`,
    sendOtp: "Send OTP",
    sending: "Sending code…",
    otpSentTo: "Enter the 6-digit code sent to",
    editEmail: "Change email",
    otpLabel: "Enter verification code",
    verify: (total: string) => `Verify & Pay ${total}`,
    verifying: "Verifying…",
    resendIn: (s: number) => `Resend OTP in ${s}s`,
    resend: "Resend OTP",
    verified: "Email verified",
    pay: (total: string) => `Pay ${total} Securely`,
    opening: "Opening payment…",
    confirming: "Confirming payment…",
    openingPass: "Opening your pass…",
    payCancelled: "Payment cancelled. Your seats aren't booked yet. Try again when you're ready.",
    paidButUnconfirmed: "Payment received, still confirming it with the bank. Your QR pass will be emailed as soon as it does. Booking code:",
    note: "Limited seating. 18+ only. No acting experience required.",
  },
  pass: {
    label: "Digital pass",
    event: "Dec 24 • Sirus Art Cafe",
    facilitator: "Facilitator: M\u00A0Noushad",
    pending: "Payment pending",
    pendingBody: "Your QR code appears here once the payment is confirmed. This usually takes under a minute.",
    refresh: "Refresh",
    used: "Checked in",
    confirmed: "Confirmed",
    rowName: "Name",
    rowEmail: "Email",
    rowPhone: "Phone",
    rowPaid: "Amount paid",
    rowTotal: "Total",
    rowStatus: "Status",
    rowPaymentId: "Payment ID",
    download: "Download Ticket",
    print: "Print Ticket",
    oneEntry: "One entry per pass. Don't share your QR code.",
    loadError: "Couldn't load your pass right now. Refresh in a moment.",
    locked: "This pass opens from the link in your confirmation email. On the device you paid from, it's also in My Pass.",
    openMyPass: "Open My Pass",
  },
  myPass: {
    back: "← Wabi-Sabi workshop",
    title: "My Pass",
    signedInAs: "Signed in as",
    emptyTitle: "No pass on this device yet",
    emptyBody: "Your QR pass shows up here right after you pay on this device. Already booked? Open the link in your confirmation email.",
  },
  sticky: {
    date: "Dec 24",
    cta: "Book Now",
  },
  footer: {
    blurb: "Wabi-Sabi is a one-day experiential learning workshop in the Emotional Aesthetics series.",
    contact: "Call / WhatsApp",
  },
};
