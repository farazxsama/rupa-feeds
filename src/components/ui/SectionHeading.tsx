import type { ReactNode } from "react";

/**
 * Shared heading for the content sections: gold kicker, display title and an
 * optional lead paragraph. `tone="dark"` is for navy backgrounds.
 */
export function SectionHeading({
  id,
  kicker,
  title,
  body,
  align = "center",
  tone = "light",
  className = "",
}: {
  id: string;
  kicker?: string;
  title: ReactNode;
  body?: ReactNode;
  align?: "center" | "left";
  tone?: "light" | "dark";
  className?: string;
}) {
  const center = align === "center";
  const dark = tone === "dark";
  return (
    <div className={`${center ? "mx-auto max-w-3xl text-center" : "max-w-2xl"} ${className}`}>
      {kicker && (
        <p className={`kicker ${center ? "kicker-center" : ""} ${dark ? "text-gold-300" : "text-gold-600"}`}>{kicker}</p>
      )}
      <h2
        id={id}
        className={`mt-4 font-display text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-5xl ${
          dark ? "text-white" : "text-pond-950"
        }`}
      >
        {title}
      </h2>
      {body && (
        <p className={`mt-5 text-base leading-relaxed sm:text-lg ${center ? "mx-auto max-w-2xl" : ""} ${dark ? "text-white/70" : "text-ink/65"}`}>
          {body}
        </p>
      )}
    </div>
  );
}
