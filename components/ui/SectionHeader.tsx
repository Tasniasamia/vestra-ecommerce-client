import type { ReactNode } from "react";

interface SectionHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

/**
 * Unified VESTRA section header — matches the Hero ("Try the Look.")
 * quiet-luxury typography: Inter 400, tight tracking, calm muted copy.
 */
export default function SectionHeader({
  eyebrow,
  title,
  subtitle,
  action,
  className = "",
}: SectionHeaderProps) {
  return (
    <div
      className={`container-vestra flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end ${className}`}
    >
      <div className="flex max-w-[540px] flex-col gap-2.5">
        {eyebrow && (
          <span className="text-[11px] font-medium tracking-[0.18em] text-muted uppercase">
            {eyebrow}
          </span>
        )}
        <h2 className="m-0 text-[24px] leading-[1.08] font-normal tracking-[-0.025em] text-ink sm:text-[30px] md:text-[34px]">
          {title}
        </h2>
        {subtitle && (
          <p className="m-0 max-w-[46ch] text-[13px] leading-[1.55] text-muted">
            {subtitle}
          </p>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
