/**
 * ResumePreview.tsx
 *
 * Full-featured resume preview using server-side OnlyOffice rendering.
 *
 * Features:
 * - Zoom controls with correct page-size-aware width
 * - Page navigation
 * - Manual refresh
 * - Fit-to-one-page: auto-reduces margins, then font size as fallback
 * - Compare mode: side-by-side OR overlay (blend slider) with diff highlight
 * - Click-to-edit: clicking a region navigates to the relevant sidebar section
 * - Right-click context menu: section-specific formatting options inline
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Layers,
  Loader2,
  RefreshCw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  AlignJustify,
  Diff,
} from "lucide-react";
import type { Contact, Section, FormattingOverrides } from "@/lib/resumeData";

// Page size dimensions in inches (width × height)
const PAGE_SIZES: Record<string, [number, number]> = {
  us_letter: [8.5, 11.0],
  a4:        [8.27, 11.69],
  legal:     [8.5, 14.0],
  a5:        [5.83, 8.27],
  b5:        [6.93, 9.84],
};
const BASE_DPI = 96; // CSS pixels per inch for layout

interface Props {
  contact: Contact;
  sections: Section[];
  formatting?: FormattingOverrides;
  template?: string;
  /** Called when fit-to-page finds the optimal margins/fonts */
  onFormattingChange?: (overrides: Partial<FormattingOverrides>) => void;
  /** Called when user clicks a region in the preview — navigate to this sidebar tab */
  onNavigateToSection?: (tab: "contact" | "formatting" | string) => void;
}

const ZOOM_LEVELS = [0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1.0, 1.1, 1.25];
const DEFAULT_ZOOM_IDX = 4; // 0.75

// Margin steps for fit-to-one-page (inches)
const MARGIN_STEPS = [0.5, 0.45, 0.4, 0.35, 0.3, 0.25];
// Font size steps for fit-font-size fallback (pt)
const FONT_STEPS = [9.5, 9.0, 8.5, 8.0];

// Approximate section regions as fractions of page height (for click-to-edit)
// These are rough estimates based on the classic template layout
const SECTION_REGIONS = [
  { from: 0.00, to: 0.06, target: "contact",    label: "Contact" },
  { from: 0.06, to: 0.09, target: "contact",    label: "Contact line" },
  { from: 0.09, to: 0.17, target: "profile",    label: "Profile" },
  { from: 0.17, to: 0.28, target: "technical_skills", label: "Technical Skills" },
  { from: 0.28, to: 0.80, target: "work_history", label: "Work History" },
  { from: 0.80, to: 0.90, target: "education",  label: "Education" },
  { from: 0.90, to: 1.00, target: "professional_development", label: "Professional Development" },
];

type CompareDisplayMode = "side-by-side" | "overlay" | "diff";

export default function ResumePreview({
  contact,
  sections,
  formatting,
  template = "classic",
  onFormattingChange,
  onNavigateToSection,
}: Props) {
  const [pages, setPages] = useState<string[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM_IDX);

  // Fit-to-one-page state
  const [fitting, setFitting] = useState(false);
  const [fitStatus, setFitStatus] = useState<string | null>(null);

  // Compare mode state
  const [compareMode, setCompareMode] = useState(false);
  const [compareDisplay, setCompareDisplay] = useState<CompareDisplayMode>("side-by-side");
  const [comparePages, setComparePages] = useState<string[]>([]);
  const [comparePageCount, setComparePageCount] = useState(0);
  const [compareCurrentPage, setCompareCurrentPage] = useState(0);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareFileName, setCompareFileName] = useState<string | null>(null);
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);
  const [showDiff, setShowDiff] = useState(false);
  const compareInputRef = useRef<HTMLInputElement>(null);

  // Right-click context menu state
  const [ctxMenu, setCtxMenu] = useState<{
    x: number; y: number;
    region: typeof SECTION_REGIONS[0] | null;
  } | null>(null);

  // Use a ref to track the latest abort controller
  const abortRef = useRef<AbortController | null>(null);
  const lastPayloadRef = useRef<string>("");

  const zoom = ZOOM_LEVELS[zoomIdx];

  // Get page dimensions based on page_size setting
  const pageSizeKey = (formatting?.page_size ?? "us_letter").toLowerCase();
  const [pageWidthIn, pageHeightIn] = pageSizeKey === "custom"
    ? [formatting?.page_width_in ?? 8.5, formatting?.page_height_in ?? 11.0]
    : (PAGE_SIZES[pageSizeKey] ?? PAGE_SIZES.us_letter);
  const pageWidthPx = pageWidthIn * BASE_DPI; // at 96dpi

  // Serialize the current props to a stable string for change detection
  const payload = JSON.stringify({
    template,
    contact,
    sections,
    formatting_overrides: formatting ?? {},
  });

  const doFetch = useCallback(async (payloadStr: string) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadStr,
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(body.error || `HTTP ${res.status}`);
      }

      const data: { pages: string[]; pageCount: number } = await res.json();
      setPages(data.pages);
      setPageCount(data.pageCount);
      setCurrentPage(prev => Math.min(prev, data.pageCount - 1));
      setError(null);
    } catch (err: any) {
      if (err.name === "AbortError") return;
      console.error("[ResumePreview] fetch error:", err);
      setError(err.message || "Preview failed");
    } finally {
      setLoading(false);
    }
  }, []);

  // Fire a new preview fetch whenever the serialized payload actually changes
  useEffect(() => {
    if (payload === lastPayloadRef.current) return;
    lastPayloadRef.current = payload;
    doFetch(payload);
  }, [payload, doFetch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, []);

  // Manual refresh
  const handleManualRefresh = () => {
    lastPayloadRef.current = "";
    doFetch(payload);
  };

  // ── Fit-to-one-page with font-size fallback ──────────────────────────────
  const handleFitToOnePage = async () => {
    if (fitting || !onFormattingChange) return;
    setFitting(true);
    setFitStatus("Checking page count…");

    const base = formatting ?? {};

    try {
      // Step 1: Try reducing margins
      for (const margin of MARGIN_STEPS) {
        setFitStatus(`Trying ${margin}" margins…`);
        const testFormatting = {
          ...base,
          margin_top: margin,
          margin_bottom: margin,
          margin_left: margin,
          margin_right: margin,
        };
        const testPayload = JSON.stringify({ template, contact, sections, formatting_overrides: testFormatting });
        const res = await fetch("/api/preview/pagecount", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: testPayload,
        });
        if (!res.ok) { setFitStatus("Error checking page count"); break; }
        const { pageCount: pc } = await res.json();
        if (pc <= 1) {
          onFormattingChange({ margin_top: margin, margin_bottom: margin, margin_left: margin, margin_right: margin });
          setFitStatus(`✓ Fits on 1 page at ${margin}" margins`);
          setTimeout(() => setFitStatus(null), 3000);
          return;
        }
      }

      // Step 2: Font size fallback (margins already at minimum 0.25")
      setFitStatus("Margins at minimum — trying smaller font sizes…");
      const minMargins = { margin_top: 0.25, margin_bottom: 0.25, margin_left: 0.25, margin_right: 0.25 };
      for (const fontSize of FONT_STEPS) {
        setFitStatus(`Trying ${fontSize}pt body font…`);
        const testFormatting = { ...base, ...minMargins, body_font_size: fontSize };
        const testPayload = JSON.stringify({ template, contact, sections, formatting_overrides: testFormatting });
        const res = await fetch("/api/preview/pagecount", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: testPayload,
        });
        if (!res.ok) break;
        const { pageCount: pc } = await res.json();
        if (pc <= 1) {
          onFormattingChange({ ...minMargins, body_font_size: fontSize });
          setFitStatus(`✓ Fits on 1 page at ${fontSize}pt font, 0.25" margins`);
          setTimeout(() => setFitStatus(null), 3000);
          return;
        }
      }

      setFitStatus("Cannot fit on 1 page — content too long");
      setTimeout(() => setFitStatus(null), 4000);
    } catch (err: any) {
      setFitStatus(`Error: ${err.message}`);
      setTimeout(() => setFitStatus(null), 4000);
    } finally {
      setFitting(false);
    }
  };

  // ── Compare mode ─────────────────────────────────────────────────────────
  const handleCompareUpload = async (file: File) => {
    setCompareLoading(true);
    setCompareError(null);
    setCompareFileName(file.name);
    try {
      const arrayBuf = await file.arrayBuffer();
      const res = await fetch("/api/preview/upload", {
        method: "POST",
        headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
        body: arrayBuf,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Upload failed" }));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      const data: { pages: string[]; pageCount: number } = await res.json();
      setComparePages(data.pages);
      setComparePageCount(data.pageCount);
      setCompareCurrentPage(0);
    } catch (err: any) {
      setCompareError(err.message || "Upload failed");
    } finally {
      setCompareLoading(false);
    }
  };

  const handleClearCompare = () => {
    setComparePages([]);
    setComparePageCount(0);
    setCompareCurrentPage(0);
    setCompareError(null);
    setCompareFileName(null);
    setCompareMode(false);
    setShowDiff(false);
  };

  // ── Click-to-edit ─────────────────────────────────────────────────────────
  const handlePreviewClick = useCallback((e: React.MouseEvent<HTMLImageElement>) => {
    if (!onNavigateToSection) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const yFrac = (e.clientY - rect.top) / rect.height;
    const region = SECTION_REGIONS.find(r => yFrac >= r.from && yFrac < r.to);
    if (!region) return;
    // Map to sidebar tab
    if (region.target === "contact") {
      onNavigateToSection("contact");
    } else if (region.target === "formatting") {
      onNavigateToSection("formatting");
    } else {
      // Navigate to the section in the sections tab
      onNavigateToSection(region.target);
    }
  }, [onNavigateToSection]);

  // ── Right-click context menu ──────────────────────────────────────────────
  const handlePreviewContextMenu = useCallback((e: React.MouseEvent<HTMLImageElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const yFrac = (e.clientY - rect.top) / rect.height;
    const region = SECTION_REGIONS.find(r => yFrac >= r.from && yFrac < r.to) ?? null;
    setCtxMenu({ x: e.clientX, y: e.clientY, region });
  }, []);

  // Close context menu on outside click
  useEffect(() => {
    if (!ctxMenu) return;
    const close = () => setCtxMenu(null);
    window.addEventListener("click", close);
    window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    return () => window.removeEventListener("click", close);
  }, [ctxMenu]);

  const canPrev = currentPage > 0;
  const canNext = currentPage < pageCount - 1;
  const compareCanPrev = compareCurrentPage > 0;
  const compareCanNext = compareCurrentPage < comparePageCount - 1;
  const hasCompare = compareMode && comparePages.length > 0;

  return (
    <div className="flex flex-col h-full bg-muted/30 relative" onClick={() => setCtxMenu(null)}>
      {/* ── Toolbar ── */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-white/8 bg-card/40 flex-shrink-0 flex-wrap">
        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="h-6 w-6" disabled={!canPrev}
            onClick={() => setCurrentPage(p => p - 1)} title="Previous page">
            <ChevronLeft size={13} />
          </Button>
          <span className="text-[11px] text-muted-foreground font-mono min-w-[52px] text-center">
            {pageCount > 0 ? `${currentPage + 1} / ${pageCount}` : "—"}
          </span>
          <Button size="icon" variant="ghost" className="h-6 w-6" disabled={!canNext}
            onClick={() => setCurrentPage(p => p + 1)} title="Next page">
            <ChevronRight size={13} />
          </Button>
        </div>

        <div className="w-px h-4 bg-white/10" />

        {/* Zoom controls */}
        <div className="flex items-center gap-1 bg-white/5 rounded-md px-1 py-0.5 border border-white/8">
          <button onClick={() => setZoomIdx(i => Math.max(i - 1, 0))} disabled={zoomIdx === 0}
            className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors" title="Zoom out">
            <ZoomOut size={12} />
          </button>
          <span className="text-[10px] text-muted-foreground font-mono w-8 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button onClick={() => setZoomIdx(i => Math.min(i + 1, ZOOM_LEVELS.length - 1))}
            disabled={zoomIdx === ZOOM_LEVELS.length - 1}
            className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors" title="Zoom in">
            <ZoomIn size={12} />
          </button>
        </div>

        <div className="w-px h-4 bg-white/10" />

        {/* Fit to one page */}
        <Button size="sm" variant="ghost" onClick={handleFitToOnePage}
          disabled={fitting || !onFormattingChange}
          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
          title="Auto-reduce margins (then font size) until resume fits on one page">
          {fitting ? <Loader2 size={11} className="animate-spin" /> : <AlignJustify size={11} />}
          Fit 1 page
        </Button>

        {/* Compare with original */}
        <Button size="sm" variant={compareMode ? "secondary" : "ghost"}
          onClick={() => {
            if (compareMode && comparePages.length === 0) setCompareMode(false);
            else setCompareMode(m => !m);
          }}
          className="h-6 px-2 text-[11px] gap-1" title="Compare with an uploaded DOCX">
          <Columns2 size={11} />
          Compare
        </Button>

        {/* Compare display mode toggle (only when compare file is loaded) */}
        {hasCompare && (
          <div className="flex items-center gap-0.5 bg-white/5 rounded-md border border-white/8 p-0.5">
            {(["side-by-side", "overlay", "diff"] as CompareDisplayMode[]).map(mode => (
              <button key={mode}
                onClick={() => setCompareDisplay(mode)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                  compareDisplay === mode ? "bg-primary/20 text-primary" : "text-muted-foreground/60 hover:text-foreground"
                }`}
                title={mode === "side-by-side" ? "Side by side" : mode === "overlay" ? "Overlay blend" : "Diff highlight"}>
                {mode === "side-by-side" ? <Columns2 size={11} /> : mode === "overlay" ? <Layers size={11} /> : <Diff size={11} />}
              </button>
            ))}
          </div>
        )}

        {/* Refresh */}
        <Button size="icon" variant="ghost" className="h-6 w-6 ml-auto" onClick={handleManualRefresh}
          disabled={loading} title="Refresh preview">
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
        </Button>
      </div>

      {/* Fit status message */}
      {fitStatus && (
        <div className="px-3 py-1 text-[11px] text-muted-foreground bg-primary/10 border-b border-white/8 flex items-center gap-2">
          {fitting && <Loader2 size={10} className="animate-spin flex-shrink-0" />}
          {fitStatus}
        </div>
      )}

      {/* Overlay opacity slider (only in overlay mode) */}
      {hasCompare && compareDisplay === "overlay" && (
        <div className="flex items-center gap-3 px-3 py-1.5 border-b border-white/8 bg-card/20">
          <span className="text-[10px] text-muted-foreground/60 flex-shrink-0">Generated</span>
          <input type="range" min={0} max={1} step={0.01} value={overlayOpacity}
            onChange={e => setOverlayOpacity(parseFloat(e.target.value))}
            className="flex-1 h-1 accent-primary" />
          <span className="text-[10px] text-yellow-400/60 flex-shrink-0">Original</span>
        </div>
      )}

      {/* Compare upload area */}
      {compareMode && comparePages.length === 0 && !compareLoading && (
        <div className="px-3 py-2 border-b border-white/8 bg-card/20">
          <div
            className="border-2 border-dashed border-white/20 rounded-lg p-4 text-center cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
            onClick={() => compareInputRef.current?.click()}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file && file.name.endsWith(".docx")) handleCompareUpload(file);
            }}>
            <Upload size={20} className="mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-[11px] text-muted-foreground/70">
              Drop a <strong>.docx</strong> file here or click to upload
            </p>
            <p className="text-[10px] text-muted-foreground/40 mt-1">
              Compare side-by-side, overlay blend, or diff highlight
            </p>
            <input ref={compareInputRef} type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleCompareUpload(file);
                e.target.value = "";
              }} />
          </div>
          {compareError && <p className="text-[11px] text-red-400 mt-2 text-center">{compareError}</p>}
        </div>
      )}

      {/* Compare loading */}
      {compareLoading && (
        <div className="px-3 py-2 border-b border-white/8 bg-card/20 flex items-center gap-2">
          <Loader2 size={12} className="animate-spin text-primary/60" />
          <span className="text-[11px] text-muted-foreground">Rendering {compareFileName}…</span>
        </div>
      )}

      {/* Compare header bar */}
      {hasCompare && (
        <div className="flex items-center justify-between px-3 py-1 border-b border-white/8 bg-card/20 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="text-primary/70 font-medium">Generated</span>
            {compareDisplay !== "overlay" && (
              <>
                <span className="text-white/20">|</span>
                <span className="text-yellow-400/70 font-medium flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-400/60 inline-block" />
                  {compareFileName}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {compareDisplay === "side-by-side" && (
              <>
                <Button size="icon" variant="ghost" className="h-5 w-5" disabled={!compareCanPrev}
                  onClick={() => setCompareCurrentPage(p => p - 1)}>
                  <ChevronLeft size={11} />
                </Button>
                <span className="font-mono text-[10px]">{compareCurrentPage + 1} / {comparePageCount}</span>
                <Button size="icon" variant="ghost" className="h-5 w-5" disabled={!compareCanNext}
                  onClick={() => setCompareCurrentPage(p => p + 1)}>
                  <ChevronRight size={11} />
                </Button>
              </>
            )}
            <button onClick={handleClearCompare}
              className="ml-2 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
              title="Close compare mode">
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* ── Preview area ── */}
      <div className={`flex-1 overflow-auto p-4 ${hasCompare && compareDisplay === "side-by-side" ? "flex gap-4 items-start justify-center" : "flex items-start justify-center"}`}>

        {/* Loading state */}
        {loading && pages.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground mt-20">
            <Loader2 size={28} className="animate-spin text-primary/60" />
            <p className="text-sm">Rendering preview…</p>
            <p className="text-[11px] text-muted-foreground/50">OnlyOffice is generating the DOCX</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center gap-3 mt-20">
            <p className="text-sm text-red-400">Preview failed: {error}</p>
            <Button size="sm" variant="outline" onClick={handleManualRefresh} className="gap-2">
              <RefreshCw size={12} /> Retry
            </Button>
          </div>
        )}

        {/* Generated preview */}
        {pages.length > 0 && (
          <div className={`flex flex-col items-center gap-2 ${hasCompare && compareDisplay === "side-by-side" ? "" : "w-full flex items-center justify-center"}`}>
            {hasCompare && compareDisplay === "side-by-side" && (
              <div className="text-[10px] text-primary/60 font-medium uppercase tracking-wider">Generated</div>
            )}

            {/* Overlay / Diff mode */}
            {hasCompare && (compareDisplay === "overlay" || compareDisplay === "diff") ? (
              <div className="relative" style={{ width: `${pageWidthPx * zoom}px` }}
                title="Click to navigate to section · Right-click for options">
                {loading && (
                  <div className="absolute inset-0 bg-background/40 flex items-center justify-center z-20 rounded">
                    <Loader2 size={20} className="animate-spin text-primary/60" />
                  </div>
                )}
                {/* Base: generated */}
                <img
                  src={pages[currentPage]}
                  alt={`Resume page ${currentPage + 1}`}
                  style={{ width: "100%", height: "auto", display: "block", boxShadow: "0 4px 24px rgba(0,0,0,0.35)", borderRadius: "2px" }}
                  onClick={handlePreviewClick}
                  onContextMenu={handlePreviewContextMenu}
                  draggable={false}
                />
                {/* Overlay: original on top with opacity */}
                {compareDisplay === "overlay" && comparePages[compareCurrentPage] && (
                  <img
                    src={comparePages[compareCurrentPage]}
                    alt="Original overlay"
                    style={{
                      position: "absolute", inset: 0, width: "100%", height: "auto",
                      opacity: overlayOpacity,
                      mixBlendMode: "normal",
                      borderRadius: "2px",
                      pointerEvents: "none",
                    }}
                    draggable={false}
                  />
                )}
                {/* Diff: original on top with difference blend mode */}
                {compareDisplay === "diff" && comparePages[compareCurrentPage] && (
                  <img
                    src={comparePages[compareCurrentPage]}
                    alt="Diff overlay"
                    style={{
                      position: "absolute", inset: 0, width: "100%", height: "auto",
                      opacity: 1,
                      mixBlendMode: "difference",
                      borderRadius: "2px",
                      pointerEvents: "none",
                      filter: "invert(1) brightness(3)",
                    }}
                    draggable={false}
                  />
                )}
                {/* Click hint */}
                {onNavigateToSection && (
                  <div className="absolute bottom-2 right-2 text-[9px] text-white/30 bg-black/30 px-1.5 py-0.5 rounded pointer-events-none">
                    Click to edit · Right-click for options
                  </div>
                )}
              </div>
            ) : (
              /* Normal / side-by-side generated */
              <div className="relative" style={{ width: `${pageWidthPx * zoom}px` }}>
                {loading && (
                  <div className="absolute inset-0 bg-background/40 flex items-center justify-center z-10 rounded">
                    <Loader2 size={20} className="animate-spin text-primary/60" />
                  </div>
                )}
                <img
                  key={`gen-${currentPage}-${pages[currentPage]?.slice(-20)}`}
                  src={pages[currentPage]}
                  alt={`Resume page ${currentPage + 1}`}
                  style={{
                    width: "100%",
                    height: "auto",
                    display: "block",
                    boxShadow: "0 4px 24px rgba(0,0,0,0.35)",
                    borderRadius: "2px",
                    opacity: loading ? 0.6 : 1,
                    transition: "opacity 0.2s ease",
                    cursor: onNavigateToSection ? "pointer" : "default",
                  }}
                  onClick={handlePreviewClick}
                  onContextMenu={handlePreviewContextMenu}
                  draggable={false}
                />
                {onNavigateToSection && pages.length > 0 && !loading && (
                  <div className="absolute bottom-2 right-2 text-[9px] text-white/30 bg-black/30 px-1.5 py-0.5 rounded pointer-events-none">
                    Click to edit · Right-click for options
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Compare (original) preview — side-by-side only */}
        {hasCompare && compareDisplay === "side-by-side" && (
          <div className="flex flex-col items-center gap-2">
            <div className="text-[10px] text-yellow-400/60 font-medium uppercase tracking-wider">Original</div>
            <div className="relative" style={{ width: `${pageWidthPx * zoom}px` }}>
              <img
                key={`cmp-${compareCurrentPage}`}
                src={comparePages[compareCurrentPage]}
                alt={`Original page ${compareCurrentPage + 1}`}
                style={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  boxShadow: "0 4px 24px rgba(0,0,0,0.35)",
                  borderRadius: "2px",
                  border: "2px solid rgba(250,204,21,0.2)",
                }}
                draggable={false}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Right-click context menu ── */}
      {ctxMenu && (
        <div
          className="fixed z-50 bg-card border border-white/12 rounded-lg shadow-2xl py-1 min-w-[200px] text-[12px]"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          onClick={e => e.stopPropagation()}>
          {ctxMenu.region && (
            <div className="px-3 py-1.5 text-[10px] text-muted-foreground/50 border-b border-white/8 font-medium uppercase tracking-wider">
              {ctxMenu.region.label}
            </div>
          )}
          {ctxMenu.region?.target === "contact" && (
            <>
              <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
                onClick={() => { onNavigateToSection?.("contact"); setCtxMenu(null); }}>
                Edit contact info
              </button>
              <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
                onClick={() => { onNavigateToSection?.("formatting"); setCtxMenu(null); }}>
                Format name &amp; contact line
              </button>
            </>
          )}
          {ctxMenu.region && ctxMenu.region.target !== "contact" && (
            <>
              <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
                onClick={() => { onNavigateToSection?.(ctxMenu.region!.target); setCtxMenu(null); }}>
                Edit section content
              </button>
              <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
                onClick={() => { onNavigateToSection?.("formatting"); setCtxMenu(null); }}>
                Format this section
              </button>
            </>
          )}
          <div className="border-t border-white/8 mt-1 pt-1">
            <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
              onClick={() => { onNavigateToSection?.("formatting"); setCtxMenu(null); }}>
              Page margins &amp; size
            </button>
            <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
              onClick={() => { handleFitToOnePage(); setCtxMenu(null); }}>
              Fit to one page
            </button>
            <button className="w-full text-left px-3 py-1.5 hover:bg-white/6 transition-colors text-foreground/80"
              onClick={() => { handleManualRefresh(); setCtxMenu(null); }}>
              Refresh preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
