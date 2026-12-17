"use client";

import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { CircleCheck, Clock, Download, MessageCircle, Printer } from "lucide-react";
import { t } from "@/lib/content";
import { qrPayload, type Receipt } from "@/lib/api";
import { TIER_CHIP, formatPrice, passLink, passWhatsappUrl, phoneDisplay } from "@/lib/booking";


/** The Wabi-Sabi digital ticket: scannable QR, booking and payment details, save/share actions. */
export default function PassTicket({ receipt: r }: { receipt: Receipt }) {
  const p = t.pass;
  const qrRef = useRef<HTMLCanvasElement>(null);
  const paid = r.paymentStatus === "paid" && r.qrToken;

  const rows: [string, string][] = [
    [p.rowName, r.fullName],
    [p.rowEmail, r.email],
    [p.rowPhone, phoneDisplay(r.phone)],
    [paid ? p.rowPaid : p.rowTotal, formatPrice(r.totalAmountInr)],
    ...(r.razorpayPaymentId ? [[p.rowPaymentId, r.razorpayPaymentId] as [string, string]] : []),
  ];

  async function download() {
    const blob = await ticketPng(r, rows, qrRef.current);
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: `wabi-sabi-pass-${r.bookingCode}.png` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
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

        <div className="flex flex-col items-center px-5 pb-4 pt-5">
          {paid ? (
            <div className="rounded-xl border border-line bg-white p-3">
              <QRCodeCanvas ref={qrRef} value={qrPayload(r)} size={208} level="M" marginSize={1} fgColor="#1C1B1A" title={`QR pass ${r.bookingCode}`} />
            </div>
          ) : (
            <div role="status" className="grid size-[234px] place-items-center rounded-xl border-2 border-dashed border-gold bg-washi p-5 text-center">
              <div>
                <Clock className="mx-auto size-8 text-gold" aria-hidden="true" />
                <p className="mt-2 font-bold">{p.pending}</p>
                <p className="mt-1 text-sm text-muted">{p.pendingBody}</p>
              </div>
            </div>
          )}
          <p className="mt-3 font-mono text-xl font-bold tracking-[0.06em]">{r.bookingCode}</p>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
            <span className={`rounded-md px-2 py-0.5 font-bold ${TIER_CHIP[r.passTier]}`}>{r.passName}</span>
            <span className="font-semibold">
              {t.booking.seatOption(r.seats)}
            </span>
            {r.checkedIn && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F2E9] px-2 py-0.5 font-semibold text-[#116932]">
                <CircleCheck className="size-3.5" aria-hidden="true" /> {p.used}
              </span>
            )}
          </div>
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
                r.checkedIn ? "bg-ink text-white" : paid ? "bg-[#E6F2E9] text-[#116932]" : "bg-[#FAEFD8] text-[#8A5300]"
              }`}
            >
              {r.checkedIn ? p.used : paid ? p.confirmed : r.paymentStatus}
            </span>
          </dd>
        </dl>
      </article>

      {paid && (
        <div className="mt-4 print:hidden">
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={download} className="btn-primary text-base">
              <Download className="size-5" aria-hidden="true" />
              {p.download}
            </button>
            {/* Built on click: the page origin isn't known while /pass renders on the server. */}
            <button
              type="button"
              onClick={() => window.open(passWhatsappUrl(r, passLink(location.origin, r)), "_blank", "noopener")}
              className="inline-flex items-center justify-center gap-2 rounded-[0.625rem] border-2 border-ink px-5 py-3 font-semibold transition-colors hover:bg-ink hover:text-washi"
            >
              <MessageCircle className="size-5" aria-hidden="true" />
              {p.whatsapp}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{p.oneEntry}</span>
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-1.5 underline-offset-2 hover:text-ink hover:underline">
              <Printer className="size-4" aria-hidden="true" />
              {p.print}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A standalone PNG of the ticket, drawn on a canvas: no screenshot library, and the QR stays pixel-sharp. */
function ticketPng(r: Receipt, rows: [string, string][], qr: HTMLCanvasElement | null): Promise<Blob> {
  const W = 720;
  const pad = 48;
  const H = 860 + rows.length * 50;
  const c = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const g = c.getContext("2d")!;
  const font = (size: number, weight = 400) => `${weight} ${size}px Roboto, Arial, sans-serif`;

  g.fillStyle = "#FAF7F2";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#B82925";
  g.fillRect(0, 0, W, 150);
  g.fillStyle = "#FFFFFF";
  g.font = font(20, 600);
  g.fillText("DIGITAL PASS", pad, 58);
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
    g.imageSmoothingEnabled = false;
    g.drawImage(qr, qx, 246, size, size);
  }

  g.textAlign = "center";
  g.fillStyle = "#1C1B1A";
  g.font = `700 40px ui-monospace, Menlo, Consolas, monospace`;
  g.fillText(r.bookingCode, W / 2, 735);
  g.font = font(26, 600);
  g.fillText(`${r.passName} • ${t.booking.seatOption(r.seats)}`, W / 2, 782);

  g.strokeStyle = "#E2D9C8";
  g.setLineDash([10, 8]);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(pad, 815);
  g.lineTo(W - pad, 815);
  g.stroke();

  rows.forEach(([k, v], i) => {
    const y = 870 + i * 50;
    g.textAlign = "left";
    g.fillStyle = "#57534E";
    g.font = font(24);
    g.fillText(k, pad, y);
    g.textAlign = "right";
    g.fillStyle = "#1C1B1A";
    g.font = font(24, 600);
    g.fillText(v, W - pad, y, W - pad * 2 - 200);
  });

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"));
}
