import type { InformationItem } from "@/lib/scenario/schema";
import { fillTokens } from "@/lib/scenario/engine";
import { InfoQualityChip } from "./InfoQuality";

/** An information category the learner can open. Tracks nothing itself. */
export function InformationCard({
  item,
  open,
  onOpen,
  tokens,
  onFocusItem,
}: {
  item: InformationItem;
  open: boolean;
  onOpen: (id: string) => void;
  tokens?: Record<string, string>;
  /** Fired on hover/focus so the one-line can light the element this fact points at. */
  onFocusItem?: (id: string | undefined) => void;
}) {
  return (
    <div
      className={`border ${open ? "border-desk-muted bg-desk-3" : "border-desk-rule bg-desk"} rounded-[3px] transition-colors`}
      onMouseEnter={() => onFocusItem?.(item.id)}
      onMouseLeave={() => onFocusItem?.(undefined)}
    >
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        onFocus={() => onFocusItem?.(item.id)}
        onBlur={() => onFocusItem?.(undefined)}
        aria-expanded={open}
        className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span className="font-display text-[1.05rem] font-semibold">{item.title}</span>
        {open ? <InfoQualityChip quality={item.quality} /> : <span className="nameplate text-desk-muted">Review</span>}
      </button>
      {open && (
        <div className="rise-in border-t border-desk-rule px-4 pb-4 pt-3">
          {item.value && <p className="mono text-[1.02rem] text-desk-ink">{fillTokens(item.value, tokens)}</p>}
          <p className="mt-1.5 text-sm leading-relaxed text-desk-muted">{fillTokens(item.body, tokens)}</p>
          <p className="mt-2 flex flex-wrap gap-x-2 text-xs text-desk-muted">
            <span>Source: {item.source}</span>
            {item.at && item.at !== "—" && <span className="text-desk-rule">· observed {item.at}</span>}
          </p>
        </div>
      )}
    </div>
  );
}
