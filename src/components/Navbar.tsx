"use client";

import { useRef } from "react";
import { Menu, X } from "lucide-react";
import { t } from "@/lib/content";
import { Logo } from "./Art";

const links = [
  { href: "#about", label: t.nav.about },
  { href: "#passes", label: t.nav.passes },
];

export default function Navbar() {
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = () => menuRef.current?.hidePopover();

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

        <div className="col-start-3 flex items-center gap-2 justify-self-end sm:gap-3">
          <a href="#book-seat" className="btn-primary hidden rounded-full px-5 py-2 text-[0.9375rem] sm:inline-flex">
            {t.nav.reserve}
          </a>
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
