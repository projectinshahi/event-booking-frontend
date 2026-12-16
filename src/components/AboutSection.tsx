import { t } from "@/lib/content";
import { Crack } from "./Art";

export default function AboutSection() {
  return (
    <section id="about" className="mx-auto max-w-[76rem] px-4 pb-16 pt-6 [contain-intrinsic-size:auto_42rem] [content-visibility:auto] sm:px-8 md:pb-24 md:pt-10">
      <Crack className="h-6 w-full text-gold" />
      <div className="mt-12 grid grid-cols-1 gap-8 md:mt-16 lg:grid-cols-12 lg:gap-12">
        <h2 className="reveal lg:col-span-5">
          <span className="block font-display text-[clamp(2.25rem,6vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.02em]">
            {t.about.heading}
          </span>
          <span className="mt-3 block font-serif text-[clamp(1.75rem,4vw,2.5rem)] font-medium italic leading-tight text-vermilion">
            {t.about.accent}
          </span>
        </h2>
        <div className="reveal max-w-[62ch] space-y-5 text-[1.0625rem] leading-relaxed text-muted lg:col-span-7">
          <p className="text-xl leading-relaxed text-ink">{t.about.lead}</p>
          {t.about.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
