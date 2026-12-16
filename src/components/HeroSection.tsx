import { CalendarDays, MapPin, Mic, Phone } from "lucide-react";
import { t } from "@/lib/content";
import { PHONE_TEL } from "@/lib/booking";
import Image from "next/image";
import { CornerCrack, Enso } from "./Art";

// Phone-only pictures sit in lg:hidden boxes. Sizing them at 1vw on desktop makes the browser fetch the tiniest
// variant instead of the full image (1vw, not 1px, so Next.js keeps its small widths in the srcset), and the
// desktop artwork does the same in reverse on phones.
const PHONE_ONLY = "(min-width: 1024px) 1vw";

export default function HeroSection() {
  const h = t.hero;

  return (
    <section id="top" className="paper-grain relative isolate overflow-hidden border-b border-line bg-paper">
      {/* ---------- Phone decoration: cut-log rings, gold seams, bamboo ink, 侘寂 and seal. ---------- */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 lg:hidden">
        {/* A CSS background, so desktops (where this box is display:none) never download it. */}
        <div className="rings-turn absolute right-[-42%] top-[-30%] aspect-square w-[115%] bg-[url(/images/tree-rings.svg)] bg-contain bg-no-repeat opacity-45 [mask-image:radial-gradient(closest-side,#000_50%,transparent)]" />
        <CornerCrack variant={2} className="absolute left-0 top-0 size-36 -scale-x-100 text-gold/85" />
        <CornerCrack variant={1} className="absolute left-0 top-[38%] size-28 -scale-x-100 text-gold/70" />
        <Image
          src="/images/bamboo.png"
          alt=""
          width={200}
          height={266}
          loading="eager"
          sizes={`${PHONE_ONLY}, 30vw`}
          className="fade-in absolute bottom-0 left-0 w-[30%] max-w-[12rem] select-none"
        />
        {/* 侘寂 and the seal, cut from the phone mockup (no brush font to download). */}
        <Image
          src="/images/kanji.png"
          alt=""
          width={112}
          height={212}
          loading="eager"
          sizes={`${PHONE_ONLY}, 12vw`}
          className="ink-bleed absolute right-[2.5%] top-[43%] w-[clamp(2.25rem,10vw,3.5rem)]"
        />
        <Image
          src="/images/seal.png"
          alt=""
          width={76}
          height={74}
          loading="eager"
          sizes={`${PHONE_ONLY}, 32px`}
          className="absolute bottom-[8%] right-[4%] w-7"
        />
      </div>

      <div className="mx-auto max-w-[76rem] px-4 pb-6 pt-5 sm:px-8 sm:pb-10 lg:pb-14 lg:pt-[4.5rem]">
        <div className="text-center lg:w-[51%] lg:text-left">
          <p className="rise inline-block rounded-md bg-vermilion px-3 py-1 text-[0.8125rem] font-bold uppercase tracking-[0.02em] text-white lg:hidden">
            {h.pill}
          </p>
          <p className="rise hidden text-[0.9375rem] uppercase tracking-[0.16em] text-ink/85 lg:block">{h.presents}</p>
          <Image
            src="/images/sprig.png"
            alt=""
            width={104}
            height={32}
            loading="eager"
            sizes="(min-width: 1024px) 52px, 1vw"
            className="rise mt-1 hidden w-[3.25rem] [--i:1] lg:block"
          />

          {/* Phone: the ensō rings "SABI". */}
          <div className="relative isolate mt-2 lg:mt-2.5">
            <Enso className="pointer-events-none absolute right-[1%] top-1/2 -z-10 w-[30%] max-w-[13rem] -translate-y-1/2 text-vermilion opacity-90 lg:hidden" />
            <h1
              aria-label="Wabi-Sabi"
              className="type-in inline-block whitespace-nowrap font-pixel text-[clamp(1.75rem,8.6vw,3.5rem)] uppercase leading-none lg:text-[clamp(2.75rem,4.1vw,3.75rem)]"
            >
              Wabi-Sabi
            </h1>
          </div>

          <p className="rise mt-3 text-[clamp(0.9375rem,4.2vw,1.25rem)] leading-snug [--i:2] lg:mt-4 lg:font-serif lg:text-[1.625rem] lg:font-semibold">
            {h.subtitle}
          </p>
          <p className="rise mt-2 text-[clamp(0.9375rem,4.2vw,1.25rem)] italic [--i:3] lg:mt-5 lg:font-serif lg:text-xl">
            {h.tagline}
          </p>
          <p className="rise mt-1.5 hidden max-w-[34rem] text-[1.0625rem] leading-relaxed text-ink/75 [--i:4] lg:block">
            {h.description}
          </p>

          {/* Phone: date, length and place in one soft pill. */}
          <p className="rise mx-auto mt-3 inline-flex items-center gap-1.5 rounded-md bg-[#EAE3D5]/90 px-2.5 py-1 text-[clamp(0.6875rem,3.2vw,0.9375rem)] [--i:4] lg:hidden">
            <CalendarDays className="size-3.5 shrink-0 text-muted" aria-hidden="true" />
            {h.meta.map((part, i) => (
              <span key={part} className="whitespace-nowrap">
                {i > 0 && <span className="mx-1 text-ink/50" aria-hidden="true">•</span>}
                {part}
              </span>
            ))}
          </p>

          {/* Phone: facilitator, then the bowl. */}
          <div className="rise mt-4 flex items-center justify-center gap-3 [--i:5] sm:gap-5 lg:hidden">
            <Image
              src="/images/m-noushad-circle.png"
              alt="M Noushad"
              width={144}
              height={144}
              loading="eager"
              sizes={`${PHONE_ONLY}, (min-width: 640px) 96px, 68px`}
              className="size-[4.25rem] shrink-0 rounded-full border-[3px] border-[#E9E1D2] object-cover shadow-[0_10px_22px_-12px_rgb(28_27_26/0.6)] sm:size-24"
            />
            <p className="text-left leading-tight">
              <span className="block text-sm text-ink/75">{h.facilitatedBy}</span>
              <span className="mt-0.5 block text-lg font-bold">{h.name}</span>
            </p>
            <Image
              src="/images/kintsugi-bowl.png"
              alt="Stone bowl mended with gold (kintsugi)"
              width={252}
              height={204}
              loading="eager"
              sizes={`${PHONE_ONLY}, (min-width: 640px) 128px, 92px`}
              className="bowl-in h-auto w-[5.75rem] shrink-0 sm:w-32"
            />
          </div>

          {/* Desktop: the facts, two by two. */}
          <ul className="rise mt-5 hidden w-fit grid-cols-[auto_auto] gap-y-1.5 rounded-lg bg-[#EFE7DA] py-3 text-[1.0625rem] [--i:5] lg:grid">
            <li className="flex items-center gap-2 px-4">
              <CalendarDays className="size-[1.125rem] shrink-0 text-vermilion" strokeWidth={1.75} aria-hidden="true" />
              {h.date}
            </li>
            <li className="flex items-center gap-2 border-l border-[#D8CAB2] px-4">
              <MapPin className="size-[1.125rem] shrink-0 text-vermilion" strokeWidth={1.75} aria-hidden="true" />
              {h.venue}
            </li>
            <li className="flex items-center gap-2 px-4">
              <Mic className="size-[1.125rem] shrink-0 text-vermilion" strokeWidth={1.75} aria-hidden="true" />
              {h.facilitator}
            </li>
            <li className="flex items-center gap-2 border-l border-[#D8CAB2] px-4">
              <Phone className="size-[1.125rem] shrink-0 text-vermilion" strokeWidth={1.75} aria-hidden="true" />
              <a href={PHONE_TEL} className="underline-offset-4 transition-colors hover:text-vermilion hover:underline">
                {h.support}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Desktop: the artwork from the mockup (侘寂, ensō, kintsugi bowl, M Noushad, tree rings).
          Height is capped so the figure always fits the right half; the rings run off the edge. */}
      <Image
        src="/images/hero-art.jpg"
        alt="侘寂 (wabi-sabi) in brush calligraphy, a red ensō, a kintsugi bowl mended with gold, and facilitator M Noushad"
        width={1340}
        height={609}
        preload
        fetchPriority="high"
        sizes="(min-width: 1024px) 80vw, 1vw"
        className="art-in absolute bottom-0 left-[calc(50%+1rem)] -z-10 hidden h-[min(100%,calc((50vw-2.5rem)*0.72))] w-auto max-w-none [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,#000_7%),linear-gradient(to_bottom,transparent,#000_6%),linear-gradient(to_left,transparent,#000_8%)] lg:block"
      />
    </section>
  );
}

