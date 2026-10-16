import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";

/**
 * Fragrance-family filter that stays elegant with 5 or 50 categories.
 *
 * Laptop / tablet (≥ 640px)
 *   Up to two centred lines of pills — only as many as fit — followed by a "+N more" pill that opens a
 *   panel with every family (searchable when the list is long). A selected family that isn't in
 *   the line is swapped into it, so the current choice is always visible.
 *
 * Phones (< 640px)
 *   A heading with "All families" on the right, a swipeable row with the first few families and a
 *   trailing "+N more" chip. Both open a bottom sheet with the full, searchable list.
 *
 * Props: categories [{ id, label }] (first = "all"), selected, onSelect(id), counts? { [id]: n }
 */
const MOBILE_CHIPS = 6;
const SEARCH_FROM = 9; // show a search box in the panel when there are this many families

const chipBase =
  "shrink-0 whitespace-nowrap rounded-full border transition-all duration-300 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60";
const chipSize = "h-10 sm:h-auto px-[18px] sm:px-4 sm:py-2 text-[13px] sm:text-xs tracking-[0.01em] sm:tracking-wider";
const chipOn = "bg-white text-black border-white font-medium shadow-[0_2px_10px_-4px_rgba(255,255,255,0.5)] sm:shadow-md";
const chipOff =
  "bg-white/[0.045] sm:bg-white/[0.03] text-white/75 sm:text-white/70 border-white/[0.14] sm:border-white/10 hover:border-white/30 hover:text-white active:bg-white/[0.1]";

function useIsPhone() {
  const q = "(max-width: 639px)";
  const [m, setM] = useState(() => typeof window !== "undefined" && window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return Boolean(m);
}

/** First `n` items, making sure the selected one is included (it replaces the last slot) */
function withSelected(list, n, selected) {
  if (n >= list.length) return list;
  const head = list.slice(0, Math.max(1, n));
  if (head.some((c) => c.id === selected)) return head;
  const sel = list.find((c) => c.id === selected);
  return sel ? [...head.slice(0, -1), sel] : head;
}

/* ------------------------------------------------------------------ */
/*  Full list (popover on laptop, bottom sheet on phones)              */
/* ------------------------------------------------------------------ */
function FamilyList({ categories, selected, counts, onPick, query, setQuery, phone }) {
  const q = query.trim().toLowerCase();
  const list = q ? categories.filter((c) => c.label.toLowerCase().includes(q)) : categories;
  return (
    <>
      {categories.length >= SEARCH_FROM && (
        <div className="relative mb-3">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/35 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a family…"
            aria-label="Find a fragrance family"
            autoFocus={!phone}
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white/[0.05] border border-white/10 focus:border-amber-300/70 text-white placeholder-white/35 text-[13px] outline-none transition-colors"
          />
        </div>
      )}
      {list.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-white/40">No family matches “{query}”.</p>
      ) : (
        <ul className={phone ? "divide-y divide-white/[0.06]" : "grid grid-cols-2 md:grid-cols-3 gap-1.5"} role="listbox" aria-label="Fragrance families">
          {list.map((c) => {
            const on = c.id === selected;
            const n = counts?.[c.id];
            const empty = n === 0;
            return (
              <li key={c.id} role="option" aria-selected={on}>
                <button
                  type="button"
                  onClick={() => onPick(c.id)}
                  className={`w-full flex items-center gap-3 text-left cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-amber-300/60 ${
                    phone ? "h-[52px] px-1" : "h-11 px-3.5 rounded-xl border"
                  } ${
                    on
                      ? phone
                        ? "text-white"
                        : "bg-white text-black border-white"
                      : phone
                      ? "text-white/80 active:bg-white/[0.04]"
                      : "border-transparent text-white/75 hover:bg-white/[0.05] hover:border-white/10 hover:text-white"
                  }`}
                >
                  <span className={`min-w-0 flex-1 truncate ${phone ? "text-[15px]" : "text-[13px]"} ${on ? "font-medium" : ""} ${empty && !on ? "opacity-45" : ""}`}>
                    {c.label}
                  </span>
                  {typeof n === "number" && (
                    <span
                      className={`shrink-0 text-[11px] tabular-nums ${
                        on ? (phone ? "text-amber-200" : "text-black/55") : "text-white/35"
                      }`}
                    >
                      {n}
                    </span>
                  )}
                  {phone && (
                    <span
                      className={`shrink-0 w-5 h-5 rounded-full border flex items-center justify-center ${
                        on ? "bg-amber-300 border-amber-300 text-black" : "border-white/20"
                      }`}
                    >
                      {on && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function PhoneSheet({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet"
          className="fixed inset-0 z-[9995] flex items-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-h-[82dvh] flex flex-col rounded-t-[28px] bg-[#17181c] border-t border-white/10 shadow-[0_-20px_60px_rgba(0,0,0,0.6)]"
          >
            <div className="flex justify-center pt-2.5">
              <span className="w-10 h-1 rounded-full bg-white/15" />
            </div>
            <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-4">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.26em] text-amber-200/75">Filter</span>
                <h3 className="font-serif text-xl text-white mt-0.5">{title}</h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-10 h-10 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-white/70 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                     */
/* ------------------------------------------------------------------ */
export default function CategoryRail({
  categories,
  selected,
  onSelect,
  counts,
  ariaLabel = "Filter by category",
  label = "Browse by family",
}) {
  const phone = useIsPhone();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const close = useCallback(() => setOpen(false), []);
  const pick = (id) => {
    setOpen(false);
    setQuery("");
    if (id !== selected) onSelect(id);
  };

  /* ---------- Laptop: fit as many pills as one line allows ---------- */
  const lineRef = useRef(null);
  const measureRef = useRef(null);
  const wrapRef = useRef(null);
  const [fit, setFit] = useState(categories.length);

  const MAX_LINES = 2;
  const measure = useCallback(() => {
    const line = lineRef.current;
    const m = measureRef.current;
    if (!line || !m) return;
    const avail = line.clientWidth;
    const kids = [...m.children];
    const moreW = kids.pop().offsetWidth; // last child = widest "+NN more" pill
    const gap = 8;
    const widths = kids.map((k) => k.offsetWidth);
    // Lay pills out greedily over up to MAX_LINES lines
    const lines = [[]];
    const lineW = [0];
    let placed = 0;
    for (const w of widths) {
      let li = lines.length - 1;
      const need = lines[li].length ? lineW[li] + gap + w : w;
      if (need <= avail) {
        lines[li].push(w);
        lineW[li] = need;
      } else if (lines.length < MAX_LINES) {
        lines.push([w]);
        lineW.push(w);
      } else break;
      placed++;
    }
    if (placed === widths.length) return setFit(placed);
    // Make room for the "+N more" pill at the end of the last line
    const li = lines.length - 1;
    while (lines[li].length && lineW[li] + gap + moreW > avail) {
      const w = lines[li].pop();
      lineW[li] -= lines[li].length ? gap + w : w;
      placed--;
    }
    setFit(Math.max(1, placed));
  }, []);

  useLayoutEffect(() => {
    if (phone) return;
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (lineRef.current) ro?.observe(lineRef.current);
    document.fonts?.ready?.then(measure).catch(() => {});
    return () => ro?.disconnect();
  }, [phone, measure, categories]);

  // Close the laptop popover on outside click / Escape
  useEffect(() => {
    if (!open || phone) return;
    const onDown = (e) => wrapRef.current && !wrapRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, phone]);

  /* ---------- Phones: swipe row with fades ---------- */
  const railRef = useRef(null);
  const [fade, setFade] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setFade({ left: el.scrollLeft > 4, right: max > 4 && el.scrollLeft < max - 4 });
  }, []);
  useEffect(() => {
    if (!phone) return;
    update();
    const el = railRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [phone, update, categories.length]);

  const phoneChips = useMemo(() => withSelected(categories, MOBILE_CHIPS, selected), [categories, selected]);
  const lineChips = useMemo(() => withSelected(categories, fit, selected), [categories, fit, selected]);
  const hiddenPhone = categories.length - phoneChips.length;
  const hiddenLine = categories.length - lineChips.length;

  // Keep the selected chip fully visible in the phone row (scrolls only the row)
  useEffect(() => {
    const el = railRef.current;
    if (!phone || !el) return;
    const chip = el.querySelector(`[data-cat="${CSS.escape(String(selected))}"]`);
    if (!chip || el.scrollWidth <= el.clientWidth) return;
    const r = el.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    const left = c.left - r.left + el.scrollLeft;
    const right = left + c.width;
    if (left - 24 < el.scrollLeft || right + 24 > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: Math.max(0, left - 48), behavior: "smooth" });
    }
  }, [selected, phone]);

  const mask =
    fade.left || fade.right
      ? `linear-gradient(to right, ${fade.left ? "transparent 0, #000 44px" : "#000 0"}, ${
          fade.right ? "#000 calc(100% - 44px), transparent 100%" : "#000 100%"
        })`
      : undefined;

  const chip = (cat) => {
    const on = selected === cat.id;
    return (
      <button
        key={cat.id}
        type="button"
        data-cat={cat.id}
        aria-pressed={on}
        onClick={() => onSelect(cat.id)}
        className={`${chipBase} ${chipSize} snap-start ${on ? chipOn : chipOff}`}
      >
        {cat.label}
      </button>
    );
  };

  const selectedLabel = categories.find((c) => c.id === selected)?.label;
  const familyCount = Math.max(0, categories.length - 1); // without "all"

  /* ============================ Phones ============================ */
  if (phone) {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-[10px] uppercase tracking-[0.26em] text-amber-200/75 font-medium">{label}</span>
          {categories.length > 2 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 pl-3 pr-3.5 rounded-full border border-white/15 bg-white/[0.05] text-white/85 text-[11px] tracking-wide active:bg-white/[0.12] cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300" />
              All families
              <span className="text-white/45 tabular-nums">{familyCount}</span>
            </button>
          )}
        </div>

        <div
          ref={railRef}
          role="toolbar"
          aria-label={ariaLabel}
          style={mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined}
          className="-mx-4 px-4 pt-1.5 pb-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar snap-x snap-proximity scroll-pl-12 scroll-pr-4 overscroll-x-contain"
        >
          {phoneChips.map(chip)}
          {hiddenPhone > 0 && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className={`${chipBase} ${chipSize} snap-start inline-flex items-center gap-1.5 border-dashed border-amber-300/35 text-amber-100/90 bg-amber-300/[0.05] active:bg-amber-300/[0.12]`}
            >
              +{hiddenPhone} more
            </button>
          )}
          <span aria-hidden="true" className="shrink-0 w-2" />
        </div>

        <PhoneSheet open={open} onClose={close} title="Fragrance families">
          <FamilyList categories={categories} selected={selected} counts={counts} onPick={pick} query={query} setQuery={setQuery} phone />
        </PhoneSheet>
      </div>
    );
  }

  /* ======================== Laptop / tablet ======================== */
  return (
    <div ref={wrapRef} className="relative z-30 left-1/2 -translate-x-1/2 w-[min(1080px,calc(100vw-64px))]">
      {/* Invisible copy used to measure pill widths */}
      <div ref={measureRef} aria-hidden="true" className="absolute left-0 top-0 h-0 overflow-hidden invisible flex gap-2 pointer-events-none">
        {categories.map((c) => (
          <span key={c.id} className={`${chipBase} ${chipSize} inline-block ${chipOff}`}>
            {c.label}
          </span>
        ))}
        <span className={`${chipBase} ${chipSize} inline-flex items-center gap-1.5 ${chipOff}`}>
          +{categories.length} more
          <ChevronDown className="w-3.5 h-3.5" />
        </span>
      </div>

      <div ref={lineRef} role="toolbar" aria-label={ariaLabel} className="pt-1 flex items-center justify-center flex-wrap gap-2">
        {lineChips.map(chip)}
        {hiddenLine > 0 && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="dialog"
            aria-expanded={open}
            className={`${chipBase} ${chipSize} inline-flex items-center gap-1.5 ${
              open ? "bg-white/[0.1] text-white border-white/30" : "border-amber-300/30 text-amber-100/90 bg-amber-300/[0.04] hover:bg-amber-300/[0.1] hover:border-amber-300/50"
            }`}
          >
            +{hiddenLine} more
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-label="All fragrance families"
            initial={{ opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-1/2 -translate-x-1/2 top-full mt-3 z-30 w-[min(760px,calc(100vw-48px))] origin-top rounded-3xl bg-[#17181c]/95 backdrop-blur-2xl border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)] p-5"
          >
            <div className="flex items-end justify-between gap-4 mb-4 px-0.5">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.26em] text-amber-200/75">Fragrance families</span>
                <span className="block font-serif text-lg text-white mt-1">
                  {familyCount} families{selectedLabel && selected !== categories[0]?.id ? ` · ${selectedLabel}` : ""}
                </span>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="w-9 h-9 rounded-full text-white/50 hover:text-white hover:bg-white/[0.06] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[min(420px,55vh)] overflow-y-auto overscroll-contain pr-1">
              <FamilyList categories={categories} selected={selected} counts={counts} onPick={pick} query={query} setQuery={setQuery} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
