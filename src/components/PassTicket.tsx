"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { CircleCheck, Clock, Download, Printer } from "lucide-react";
import { t } from "@/lib/content";
import { API_URL, qrPayload, type Receipt, type SeatPass } from "@/lib/api";
import { foodSummary, formatPrice, phoneDisplay } from "@/lib/booking";
import { useLiveUpdates } from "@/hooks/useLiveUpdates";

const LIVE_URL = `${API_URL}/api/events/stream`;
const LIVE_EVENTS = ["checkin:updated"];
// Waiting on its payment, a ticket also follows the seat counts: they move whenever any payment lands.
const PENDING_EVENTS = ["checkin:updated", "passes:updated"];
type CheckIn = { pass: string; checkedIn: boolean; checkedInAt: string | null };

/**
 * The Wabi-Sabi digital ticket: one QR per seat (a swipeable row; each guest walks in on their own), booking and
 * payment details, and a PNG per pass to forward. The PNG leaves out the buyer's email and phone.
 */
export default function PassTicket({ receipt: r }: { receipt: Receipt }) {
  const p = t.pass;
  const router = useRouter();
  const [loaded, setLoaded] = useState(r.passes);
  const [live, setLive] = useState(r.passes);
  if (loaded !== r.passes) {
    // A fresh copy from the server (router.refresh) replaces whatever the stream patched in.
    setLoaded(r.passes);
    setLive(r.passes);
  }
  // A door scan flips its pass here at once. Events name passes by a key only their own receipt holds; the rest
  // of the venue's check-ins match nothing and change nothing. Back from a drop or a hidden tab, events may
  // have been missed: reload the receipt.
  // Not paid yet: fresh seat counts (a payment somewhere, maybe this one) reload the receipt through its own session,
  // at most once a second, so it turns into the passes the moment it's paid. The stream itself names no booking.
  // ponytail: one stream per ticket, so /my-pass with several bookings opens several; share one if that grows.
  const pending = r.paymentStatus !== "paid";
  const recheck = useRef<ReturnType<typeof setTimeout> | null>(null);
  useLiveUpdates(LIVE_URL, pending ? PENDING_EVENTS : LIVE_EVENTS, (data) => {
    if (!data) return router.refresh();
    if ("passes" in (data as object)) {
      recheck.current ??= setTimeout(() => {
        recheck.current = null;
        router.refresh();
      }, 1000);
      return;
    }
    const e = data as CheckIn;
    setLive((ps) => (ps.some((x) => x.key === e.pass) ? ps.map((x) => (x.key === e.pass ? { ...x, checkedIn: e.checkedIn, checkedInAt: e.checkedInAt } : x)) : ps));
  });
  const [shown, setShown] = useState(0);
  const track = useRef<HTMLUListElement>(null);

  const passes = r.paymentStatus === "paid" ? live : [];
  const n = passes.length;
  const inside = passes.filter((x) => x.checkedIn).length;

  const rows: [string, string][] = [
    [p.rowName, r.fullName],
    [p.rowEmail, r.email],
    [p.rowPhone, phoneDisplay(r.phone)],
    ...(r.foodItems?.length ? [[p.rowFood, `${foodSummary(r.foodItems)} (${formatPrice(r.foodTotalInr ?? 0)})`] as [string, string]] : []),
    [n ? p.rowPaid : p.rowTotal, formatPrice(r.totalAmountInr)],
    ...(r.razorpayPaymentId ? [[p.rowPaymentId, r.razorpayPaymentId] as [string, string]] : []),
  ];

  async function save(pass: SeatPass) {
    const svg = document.getElementById(`qr-${pass.passCode}`) as SVGSVGElement | null;
    const url = URL.createObjectURL(await passPng(r, pass, n, svg));
    Object.assign(document.createElement("a"), { href: url, download: `wabi-sabi-${pass.passCode}.png` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function saveAll() {
    for (const pass of passes) {
      await save(pass);
      await new Promise((ok) => setTimeout(ok, 400)); // one at a time: browsers drop downloads fired together
    }
  }

  return (
    <div className="print-ticket">
      <article
        aria-label={`${p.label} ${r.bookingCode}`}
        className="relative overflow-hidden rounded-2xl border-2 border-gold bg-surface shadow-[0_24px_50px_-30px_rgb(28_27_26/0.55)]"
      >
        <header className="flex items-center justify-between gap-3 bg-vermilion px-5 py-4 text-white">
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.22em] text-white/80">{p.label}</p>
            <p className="mt-0.5 text-xl font-extrabold tracking-[0.08em]">WABI-SABI</p>
          </div>
          <span lang="ja" aria-hidden="true" className="hanko grid size-12 place-items-center rounded-md border-2 border-white/90 text-[1.125rem] leading-none [writing-mode:vertical-rl]">
            侘寂
          </span>
        </header>
        <p className="border-b border-line px-5 py-2.5 text-sm font-medium">
          {p.event} <span className="text-muted">• {p.facilitator}</span>
        </p>

        {n ? (
          <section aria-labelledby={`passes-${r.bookingCode}`} className="pb-4 pt-4">
            <div className="flex items-baseline justify-between gap-3 px-5">
              <h2 id={`passes-${r.bookingCode}`} className="text-sm font-semibold">
                {p.passesTitle(n)}
              </h2>
              <span aria-live="polite" className="text-xs font-semibold text-[#116932]">
                {inside > 0 && p.arrived(inside, n)}
              </span>
            </div>
            {/* Swiped (or moved by its dots); no scrollbar of its own. */}
            <ul
              ref={track}
              onScroll={(e) => {
                const el = e.currentTarget;
                setShown(Math.round((el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)) * (n - 1)));
              }}
              className={`mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] motion-safe:scroll-smooth [&::-webkit-scrollbar]:hidden print:flex-wrap print:overflow-visible ${n === 1 ? "justify-center" : ""}`}
            >
              {passes.map((pass) => (
                <PassPanel key={pass.passCode} receipt={r} pass={pass} total={n} onSave={() => save(pass)} />
              ))}
            </ul>
            {n > 1 && (
              <div className="mt-1 flex justify-center print:hidden">
                {passes.map((pass, i) => (
                  <button
                    key={pass.passCode}
                    type="button"
                    aria-label={`${p.passOf(pass.seatIndex, n)}: ${pass.checkedIn ? p.used : p.valid}`}
                    aria-current={i === shown ? "true" : undefined}
                    onClick={() => (track.current?.children[i] as HTMLElement | undefined)?.scrollIntoView({ block: "nearest", inline: "center" })}
                    className="grid h-6 min-w-6 place-items-center"
                  >
                    <span
                      data-dot={pass.checkedIn ? "in" : "valid"}
                      className={`block h-2 rounded-full transition-all duration-300 ${i === shown ? "w-5" : "w-2"} ${pass.checkedIn ? "bg-[#116932]" : "bg-gold"}`}
                    />
                  </button>
                ))}
              </div>
            )}
            {n > 1 && <p className="mt-1.5 px-5 text-center text-xs text-muted print:hidden">{p.swipe(n)}</p>}
          </section>
        ) : (
          <div className="flex justify-center px-5 pb-2 pt-5">
            <div role="status" className="grid size-[234px] place-items-center rounded-xl border-2 border-dashed border-gold bg-washi p-5 text-center">
              <div>
                <Clock className="mx-auto size-8 text-gold" aria-hidden="true" />
                <p className="mt-2 font-bold">{p.pending}</p>
                <p className="mt-1 text-sm text-muted">{p.pendingBody}</p>
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col items-center px-5 pb-4">
          <p className="font-mono text-lg font-bold tracking-[0.06em]">{r.bookingCode}</p>
          <p className="mt-1.5 text-sm font-semibold">{t.booking.seatOption(r.seats)}</p>
        </div>

        {/* Perforation, with the ticket's side notches */}
        <div aria-hidden="true" className="relative mx-5 border-t-2 border-dashed border-line">
          <span className="absolute -left-8 -top-3 size-6 rounded-full border-2 border-gold bg-washi" />
          <span className="absolute -right-8 -top-3 size-6 rounded-full border-2 border-gold bg-washi" />
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-5 pb-5 pt-4 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 break-all text-right font-medium">{v}</dd>
            </div>
          ))}
          <dt className="text-muted">{p.rowStatus}</dt>
          <dd className="text-right">
            <span
              className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wider ${
                n ? "bg-[#E6F2E9] text-[#116932]" : "bg-[#FAEFD8] text-[#8A5300]"
              }`}
            >
              {inside ? p.arrived(inside, n) : n ? p.confirmed : r.paymentStatus}
            </span>
          </dd>
        </dl>
      </article>

      {n > 0 && (
        <div className="print:hidden">
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <button type="button" onClick={saveAll} className="inline-flex h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-semibold transition-colors bg-vermilion text-white hover:bg-vermilion-dark">
              <Download className="size-5" aria-hidden="true" />
              {p.downloadAll(n)}
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-semibold transition-colors border border-ink bg-surface text-ink hover:bg-washi">
              <Printer className="size-5" aria-hidden="true" />
              {p.print}
            </button>
          </div>
          <p className="mt-3 text-center text-sm text-muted">{p.oneEntry}</p>
        </div>
      )}
    </div>
  );
}

function PassPanel({ receipt: r, pass, total, onSave }: { receipt: Receipt; pass: SeatPass; total: number; onSave: () => void }) {
  const p = t.pass;
  const label = p.passOf(pass.seatIndex, total);
  return (
    <li
      aria-label={label}
      className={`flex shrink-0 snap-center flex-col items-center rounded-xl border border-line bg-white p-3 text-center print:break-inside-avoid ${total > 1 ? "w-[84%]" : "w-full max-w-[18rem]"}`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-vermilion-dark">{label}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-bold uppercase tracking-wider transition-colors duration-300 ${
            pass.checkedIn ? "bg-[#E6F2E9] text-[#116932]" : "bg-[#FAEFD8] text-[#8A5300]"
          }`}
        >
          {pass.checkedIn && <CircleCheck className="size-3" aria-hidden="true" />}
          {pass.checkedIn ? p.used : p.valid}
        </span>
      </div>
      <QRCodeSVG
        id={`qr-${pass.passCode}`}
        value={qrPayload(r.bookingCode, pass)}
        size={200}
        level="M"
        marginSize={1}
        fgColor="#1C1B1A"
        title={`QR ${pass.passCode}`}
        className={`mt-2 transition-opacity duration-300 ${pass.checkedIn ? "opacity-40" : ""}`}
      />
      <p className="mt-2 font-mono text-[0.9375rem] font-bold tracking-[0.04em]">{pass.passCode}</p>
      <p className="mt-0.5 text-xs text-muted">
        {r.fullName}
      </p>
      <button
        type="button"
        onClick={onSave}
        aria-label={p.saveQrFor(pass.seatIndex, total)}
        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-ink/80 text-sm font-semibold transition-colors hover:bg-washi print:hidden"
      >
        <Download className="size-4" aria-hidden="true" />
        {p.saveQr}
      </button>
    </li>
  );
}

/** One pass as a standalone PNG to forward, drawn on a canvas: no screenshot library, and the QR stays pixel-sharp. */
function passPng(r: Receipt, pass: SeatPass, total: number, qr: SVGSVGElement | null): Promise<Blob> {
  const W = 720;
  const H = 1000;
  const pad = 48;
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = c.getContext("2d")!;
  const font = (size: number, weight = 400) => `${weight} ${size}px Roboto, Arial, sans-serif`;

  g.fillStyle = "#FAF7F2";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#B82925";
  g.fillRect(0, 0, W, 150);
  g.fillStyle = "#FFFFFF";
  g.font = font(20, 600);
  g.fillText(t.pass.passOf(pass.seatIndex, total).toUpperCase(), pad, 58);
  g.font = font(48, 800);
  g.fillText("WABI-SABI", pad, 112);

  g.fillStyle = "#1C1B1A";
  g.font = font(24, 500);
  g.fillText(`${t.pass.event} • Facilitator: M Noushad`, pad, 200, W - pad * 2);

  const size = 420;
  const qx = (W - size) / 2;
  g.fillStyle = "#FFFFFF";
  g.fillRect(qx - 16, 230, size + 32, size + 32);
  if (qr) {
    // Whole pixels per module: a stretched screen QR gets soft, uneven modules that door scanners misread.
    const cells = qr.viewBox.baseVal.width;
    const k = Math.floor(size / cells);
    const off = Math.round((size - cells * k) / 2);
    g.save();
    g.translate(qx + off, 246 + off);
    g.scale(k, k);
    g.fillStyle = "#1C1B1A";
    g.fill(new Path2D(qr.querySelectorAll("path")[1].getAttribute("d")!));
    g.restore();
  }

  g.textAlign = "center";
  g.fillStyle = "#1C1B1A";
  g.font = `700 38px ui-monospace, Menlo, Consolas, monospace`;
  g.fillText(pass.passCode, W / 2, 735, W - pad * 2);
  g.font = font(26, 600);
  g.fillText(r.fullName, W / 2, 782, W - pad * 2);

  g.strokeStyle = "#E2D9C8";
  g.setLineDash([10, 8]);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(pad, 830);
  g.lineTo(W - pad, 830);
  g.stroke();

  g.fillStyle = "#57534E";
  g.font = font(24);
  g.fillText(`${t.pass.admitsOne} • ${r.bookingCode}`, W / 2, 885);
  g.fillText(t.pass.oneEntry, W / 2, 925, W - pad * 2);

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"));
}
