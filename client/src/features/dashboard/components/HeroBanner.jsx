import { HeroLandscapeIllustration } from '../../../components/Illustrations.jsx';

export function HeroBanner() {
  return (
    <section
      aria-label="Daily motivation"
      className="relative overflow-hidden rounded-2xl border border-peach-soft bg-gradient-to-br from-peach-soft via-[#fdf6ef] to-mint-pale"
    >
      <div className="relative z-10 max-w-[66%] px-5 py-5 sm:py-6">
        <h2 className="text-[22px] font-bold leading-tight tracking-tight text-ink">
          Make progress
          <br />
          <span className="text-primary-deep">feel good.</span>
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
          Turn your goals into focused action with the power of AI.
        </p>
      </div>

      <div className="pointer-events-none absolute inset-y-0 right-0 w-[62%]">
        <HeroLandscapeIllustration className="h-full w-full" />
      </div>
    </section>
  );
}
