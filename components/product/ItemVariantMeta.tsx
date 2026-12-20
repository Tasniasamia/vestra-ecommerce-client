import { cn } from "@/lib/utils";

interface ItemVariantMetaProps {
  size?: string | null;
  color?: string | null;
  /** Shown when both size and color are empty. Pass "" to render nothing. */
  fallback?: string;
  className?: string;
}

/** Compact, high-contrast size/color chips shared by cart, bag and order views. */
export function ItemVariantMeta({
  size,
  color,
  fallback = "Standard",
  className,
}: ItemVariantMetaProps) {
  const sizeText = size?.trim();
  const colorText = color?.trim();

  if (!sizeText && !colorText) {
    return fallback ? (
      <span className={cn("text-[11px] text-muted", className)}>{fallback}</span>
    ) : null;
  }

  return (
    <span className={cn("inline-flex flex-wrap items-center gap-1.5", className)}>
      {sizeText && (
        <span className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-nav px-2 py-0.5 text-[11px] leading-none text-muted">
          Size <span className="font-semibold tracking-[0.02em] text-ink">{sizeText}</span>
        </span>
      )}
      {colorText && (
        <span className="inline-flex items-center gap-1 rounded-md border border-ink/10 bg-white px-2 py-0.5 text-[11px] leading-none text-muted">
          Color <span className="font-medium text-ink">{colorText}</span>
        </span>
      )}
    </span>
  );
}
