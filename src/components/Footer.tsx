import { Phone } from "lucide-react";
import { t } from "@/lib/content";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/booking";
import { Logo } from "./Art";

export default function Footer() {
  return (
    <footer id="contact" className="border-t border-line">
      <div className="mx-auto flex max-w-[76rem] flex-col gap-8 px-4 pb-32 pt-12 sm:px-8 md:flex-row md:items-end md:justify-between md:pb-12">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{t.footer.blurb}</p>
        </div>
        <div className="text-sm md:text-right">
          <a href={PHONE_TEL} className="inline-flex items-center gap-2 font-semibold hover:text-vermilion">
            <Phone className="size-4 text-vermilion" aria-hidden="true" />
            {t.footer.contact}: {PHONE_DISPLAY}
          </a>
          <p className="mt-2 text-muted">© 2026 Sirus Art Cafe</p>
        </div>
      </div>
    </footer>
  );
}
