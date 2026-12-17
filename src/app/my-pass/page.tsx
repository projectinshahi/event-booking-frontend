import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Ticket } from "lucide-react";
import PassTicket from "@/components/PassTicket";
import { LogoutButton } from "@/components/Navbar";
import { API_URL, ATTENDEE_COOKIE, type MyPasses } from "@/lib/api";
import { t } from "@/lib/content";

export const metadata: Metadata = { title: "My pass | Wabi-Sabi workshop", robots: { index: false, follow: false } };

// The buyer's passes, behind the HTTP-only session cookie that /verify-payment set on this site.
export default async function MyPassPage() {
  const m = t.myPass;
  const token = (await cookies()).get(ATTENDEE_COOKIE)?.value;
  const res = token
    ? await fetch(`${API_URL}/api/attendee/me`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" }).catch(() => null)
    : null;
  const data: MyPasses | null = res?.ok ? await res.json() : null;
  const signedOut = !token || res?.status === 401;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-[27rem] px-4 pb-10 pt-6">
      <div className="flex min-h-10 items-center justify-between gap-3">
        <Link href="/" className="text-sm font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
          {m.back}
        </Link>
        {data && <LogoutButton />}
      </div>

      {data?.passes.length ? (
        <>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{m.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {m.signedInAs} <strong className="break-all font-semibold text-ink">{data.email}</strong>
          </p>
          {data.passes.map((pass) => (
            <div key={pass.bookingCode} className="mt-5">
              <PassTicket receipt={pass} />
            </div>
          ))}
        </>
      ) : data || signedOut ? (
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6 text-center shadow-sm">
          <Ticket className="mx-auto size-9 text-gold" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold">{m.emptyTitle}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{m.emptyBody}</p>
          <Link href="/#book-seat" className="btn-primary mt-5 rounded-lg px-6 py-3 text-base">
            {t.nav.reserve}
          </Link>
        </div>
      ) : (
        <p role="alert" className="mt-6 rounded-xl border border-vermilion/30 bg-surface p-5 text-vermilion-dark">
          {t.pass.loadError}
        </p>
      )}
    </main>
  );
}
