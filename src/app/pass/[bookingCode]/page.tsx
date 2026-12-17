import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import PassTicket from "@/components/PassTicket";
import { API_URL, ATTENDEE_COOKIE, type Receipt } from "@/lib/api";
import { t } from "@/lib/content";

// The ?t= token in the URL unlocks the pass: keep it out of search engines.
export const metadata: Metadata = { title: "Your Wabi-Sabi pass", robots: { index: false, follow: false } };

// Opens with ?t=<QR token> (the emailed link) or the /my-pass session from the browser that paid. The API answers
// 401 to anything else, so a guessed booking code shows nothing.
export default async function PassPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingCode: string }>;
  searchParams: Promise<{ t?: string | string[] }>;
}) {
  const { bookingCode } = await params;
  const { t: linkToken } = await searchParams;
  const session = (await cookies()).get(ATTENDEE_COOKIE)?.value;
  const query = typeof linkToken === "string" ? `?t=${encodeURIComponent(linkToken)}` : "";
  const res = await fetch(`${API_URL}/api/bookings/${encodeURIComponent(bookingCode)}${query}`, {
    headers: session ? { authorization: `Bearer ${session}` } : undefined,
    cache: "no-store",
  }).catch(() => null);
  const receipt: Receipt | null = res?.ok ? (await res.json()).receipt : null;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[27rem] px-4 pb-10 pt-6">
      <Link href="/" className="text-sm font-semibold text-muted underline-offset-2 hover:text-ink hover:underline print:hidden">
        ← Wabi-Sabi workshop
      </Link>
      <div className="mt-4">
        {receipt ? (
          <>
            <PassTicket receipt={receipt} />
            {receipt.paymentStatus !== "paid" && (
              <a href="" className="btn-primary mt-4 w-full">
                {t.pass.refresh}
              </a>
            )}
          </>
        ) : res?.status === 401 ? (
          <div className="rounded-xl border border-line bg-surface p-5">
            <p>{t.pass.locked}</p>
            <Link href="/my-pass" className="btn-primary mt-4 w-full rounded-lg py-3">
              {t.pass.openMyPass}
            </Link>
          </div>
        ) : (
          <p role="alert" className="rounded-xl border border-vermilion/30 bg-surface p-5 text-vermilion-dark">
            {t.pass.loadError}
          </p>
        )}
      </div>
    </main>
  );
}
