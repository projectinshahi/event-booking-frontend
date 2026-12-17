"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Ticket, X } from "lucide-react";
import { api } from "@/lib/api";
import { t } from "@/lib/content";
import { Logo } from "./Art";
import { confirm } from "./ConfirmModal";

const links = [
  { href: "#about", label: t.nav.about },
  { href: "#passes", label: t.nav.passes },
];

export default function Navbar() {
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = () => menuRef.current?.hidePopover();
  // Paid on this device: show the pass button and Logout. Signed out costs no API call (the proxy answers 401).
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    api.attendee.me().then(
      () => setSignedIn(true),
      () => {},
    );
  }, []);

  return (
    <header className="nav-lift sticky top-0 z-40 border-b border-line bg-washi">
      <nav className="mx-auto grid h-[4.25rem] max-w-[76rem] grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-8">
        <a href="#top" className="justify-self-start rounded-md" aria-label="Sirus Art Cafe, back to top">
          <Logo />
        </a>

        <ul className="hidden items-center justify-center gap-10 text-[1.0625rem] lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="decoration-gold decoration-2 underline-offset-[6px] transition-colors hover:text-vermilion hover:underline"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="col-start-3 flex items-center gap-1 justify-self-end sm:gap-2">
          <a href="#book-seat" className="btn-primary hidden rounded-full px-5 py-2 text-[0.9375rem] sm:mr-1 sm:inline-flex">
            {t.nav.reserve}
          </a>
          {signedIn && (
            <>
              <Link
                href="/my-pass"
                aria-label={t.nav.myPass}
                title={t.nav.myPass}
                className="relative grid size-10 place-items-center rounded-lg text-ink transition-colors hover:bg-surface hover:text-vermilion"
              >
                <Ticket className="size-[1.375rem]" aria-hidden="true" />
                <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-[#1E9E55] ring-2 ring-washi" />
              </Link>
              <LogoutButton onDone={() => setSignedIn(false)} />
            </>
          )}
          <button
            type="button"
            popoverTarget="site-menu"
            aria-label={t.nav.menu}
            className="grid size-10 place-items-center rounded-lg text-ink transition-colors hover:bg-surface lg:hidden"
          >
            <Menu className="size-6 [header:has(:popover-open)_&]:hidden" aria-hidden="true" />
            <X className="hidden size-6 [header:has(:popover-open)_&]:block" aria-hidden="true" />
          </button>
        </div>
      </nav>

      <div
        id="site-menu"
        ref={menuRef}
        popover="auto"
        className="menu-pop inset-x-3 bottom-auto top-[4.75rem] m-0 w-auto rounded-2xl border border-line bg-surface p-3 text-ink shadow-[0_24px_48px_-24px_rgb(28_27_26/0.5)] sm:left-auto sm:w-72 lg:hidden"
      >
        <ul className="grid">
          {links.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                onClick={closeMenu}
                className="block rounded-lg px-3 py-3 text-base font-medium transition-colors hover:bg-washi hover:text-vermilion"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <a href="#book-seat" onClick={closeMenu} className="btn-primary mt-2 flex w-full rounded-full py-3 text-base">
          {t.nav.reserve}
        </a>
      </div>
    </header>
  );
}

/** Ends the attendee session (the API clears the HTTP-only cookie) and goes home. Icon only on phones. */
export function LogoutButton({ onDone }: { onDone?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={t.nav.logout}
      onClick={async () => {
        const ok = await confirm({ icon: LogOut, title: t.nav.logoutTitle, message: t.nav.logoutBody, confirmLabel: t.nav.logout });
        if (!ok) return;
        setBusy(true);
        try {
          await api.attendee.logout();
        } catch {
          return setBusy(false); // still signed in: let them try again
        }
        onDone?.();
        router.push("/");
        router.refresh();
      }}
      className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-[0.9375rem] font-medium text-ink transition-colors hover:bg-surface hover:text-vermilion disabled:cursor-wait disabled:opacity-60 sm:px-3"
    >
      <LogOut className="size-5" aria-hidden="true" />
      <span className="hidden sm:inline">{t.nav.logout}</span>
    </button>
  );
}
