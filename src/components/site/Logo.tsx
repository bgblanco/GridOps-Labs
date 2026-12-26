/**
 * Official GridOps Labs brand assets (copied into public/brand from the brand kit):
 *  - Mark      — the flask-and-bolt emblem on its own.
 *  - Compact   — emblem + "GridOps Labs" wordmark (default lockup).
 *  - Full      — emblem + "Grid Operations Laboratories" full name.
 * Navy is for light surfaces; Reverse (white) is for dark surfaces.
 */

export function LogoMark({ className = "h-8 w-auto", reverse = false }: { className?: string; reverse?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/brand/GridOps-Mark-${reverse ? "Reverse" : "Navy"}.svg`} alt="" aria-hidden="true" width={40} height={40} className={className} />
  );
}

/** Primary lockup used in the header and footer. */
export function Wordmark({ className = "h-8 w-auto sm:h-9", reverse = false, full = false }: { className?: string; reverse?: boolean; full?: boolean }) {
  const variant = full ? "Full" : "Compact";
  const tone = reverse ? "Reverse" : "Navy";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`/brand/GridOps-${variant}-${tone}.svg`} alt="GridOps Labs" width={full ? 2260 : 1790} height={620} className={className} />
  );
}
