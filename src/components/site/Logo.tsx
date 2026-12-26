/**
 * Official GridOps Labs brand assets (copied into public/brand from the brand kit):
 *  - Mark      — the flask-and-bolt emblem on its own.
 *  - Compact   — emblem + "GridOps Labs" wordmark (default lockup).
 *  - Full      — emblem + "Grid Operations Laboratories" full name.
 * Navy is for light surfaces; Reverse (white) is for dark surfaces.
 */

export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <span className="inline-flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/GridOps-Mark-Navy.svg" alt="" aria-hidden="true" width={40} height={40} className={`logo-light ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/GridOps-Mark-Reverse.svg" alt="" aria-hidden="true" width={40} height={40} className={`logo-dark ${className}`} />
    </span>
  );
}

/**
 * Primary lockup used in the header and footer. Renders both the navy and the
 * reverse (white) lockup; CSS shows the one that fits the current theme so the
 * mark is legible on both light and dark surfaces.
 */
export function Wordmark({ className = "h-10 w-auto sm:h-12", full = false }: { className?: string; full?: boolean }) {
  const variant = full ? "Full" : "Compact";
  const w = full ? 2260 : 1790;
  return (
    <span className="inline-flex items-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/GridOps-${variant}-Navy.svg`} alt="GridOps Labs" width={w} height={620} className={`logo-light ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/GridOps-${variant}-Reverse.svg`} alt="GridOps Labs" width={w} height={620} className={`logo-dark ${className}`} />
    </span>
  );
}
