export type PassId = "normal" | "standard" | "premium";

export interface BookingFormData {
  fullName: string;
  /** Indian mobile number as typed; +91 or a leading 0 is fine. */
  phone: string;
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
    items: {
      normal: {
        tagline: "Full-Day Workshop Access",
        perks: [
          "Full-day workshop access",
          "Standard seating",
          "All theater activities",
          "Digital certificate",
          "General tea break",
        ],
      },
      standard: {
        tagline: "Enhanced Experiential Pass",
        perks: [
          "Front-row seating",
          "Artisan tea & traditional lunch",
          "Workshop workbook & journal",
          "Experiential learning kit",
          "Full-day access & certificate",
        ],
      },
      premium: {
        tagline: "VIP Experience",
        perks: [
          "VIP seating & intimate circle",
          "1-on-1 reflection circle with M\u00A0Noushad",
          "Signed Kintsugi keepsake gift",
          "Premium full meals & refreshments",
          "Priority entry & resource pack",
        ],
      },
    } satisfies Record<PassId, { tagline: string; perks: string[] }>,
  },
  booking: {
    heading: "Reserve Your Seat",
    nameLabel: "Full Name",
    namePlaceholder: "Enter your full name",
    nameError: "Enter your full name.",
    phoneLabel: "WhatsApp Number",
    phoneLabelLong: "WhatsApp / Phone Number",
    phonePlaceholder: "+91 98765 43210",
    phoneError: "Enter a 10-digit Indian mobile number, like 98765 43210.",
    tierLabel: "Selected Tier:",
    seatsLabel: "Number of Seats",
    seatOption: (n: number) => `${n} ${n === 1 ? "Seat" : "Seats"}`,
    total: (seats: number, price: string) => `Total for ${seats} ${seats === 1 ? "seat" : "seats"}: ${price}`,
    selected: "Selected:",
    submit: "Confirm Reservation",
    submitPhone: "Reserve Seat Now",
    note: "Limited seating. 18+ only. No acting experience required.",
    limited: "Limited seating.",
    helpline: "Helpline:",
    allWelcome: "All 18+ Welcome",
    confirmTitle: "One step left: confirm on WhatsApp",
    confirmBody:
      "Your reservation request is ready. Send it on WhatsApp so the team can hold your seat, or call the helpline.",
    refLabel: "Booking reference",
    rowName: "Name",
    rowPhone: "Phone",
    rowPass: "Pass",
    rowSeats: "Seats",
    rowTotal: "Total",
    whatsapp: "Confirm via WhatsApp",
    callHelpline: "Call helpline",
    close: "Close",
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
