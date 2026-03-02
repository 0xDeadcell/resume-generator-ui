/**
 * ResumePreview.tsx
 *
 * Pixel-perfect resume preview using server-side OnlyOffice rendering.
 * Sends resume data to /api/preview which generates a DOCX and renders
 * each page to PNG via OnlyOffice x2t + pdftoppm.
 *
 * Features:
 * - Zoom controls
 * - Page navigation
 * - Manual refresh
 * - Fit-to-one-page: auto-reduces margins until page count = 1
 * - Compare mode: upload an original DOCX and view side-by-side
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  Loader2,
  RefreshCw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
  AlignJustify,
} from "lucide-react";
import type { Contact, Section, FormattingOverrides } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  sections: Section[];
  formatting?: FormattingOverrides;
  template?: string;
  zoom?: number;
  /** Called when fit-to-page finds the optimal margins */
  onFormattingChange?: (overrides: Partial<FormattingOverrides>) => void;
}

const ZOOM_LEVELS = [0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1.0, 1.1, 1.25];
const DEFAULT_ZOOM_IDX = 4; // 0.75

// Margin steps to try for fit-to-one-page (in inches), from current down to minimum
const MARGIN_STEPS = [0.5, 0.45, 0.4, 0.35, 0.3, 0.25];

export default function ResumePreview({
  contact,
  sections,
  formatting,
  template = "classic",
  zoom: externalZoom,
  onFormattingChange,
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
  const [comparePages, setComparePages] = useState<string[]>([]);
  const [comparePageCount, setComparePageCount] = useState(0);
  const [compareCurrentPage, setCompareCurrentPage] = useState(0);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareFileName, setCompareFileName] = useState<string | null>(null);
  const compareInputRef = useRef<HTMLInputElement>(null);

  // Use a ref to track the latest abort controller so we can cancel in-flight requests
  const abortRef = useRef<AbortController | null>(null);
  // Track the last serialized payload to avoid redundant fetches
  const lastPayloadRef = useRef<string>("");

  const zoom = externalZoom ?? ZOOM_LEVELS[zoomIdx];

  // Serialize the current props to a stable string for change detection
  const payload = JSON.stringify({
    template,
    contact,
    sections,
    formatting_overrides: formatting ?? {},
  });

  const doFetch = async (payloadStr: string) => {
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
  };

  // Fire a new preview fetch whenever the serialized payload actually changes
  useEffect(() => {
    if (payload === lastPayloadRef.current) return;
    lastPayloadRef.current = payload;
    doFetch(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, []);

  // Manual refresh
  const handleManualRefresh = () => {
    lastPayloadRef.current = ""; // Force re-fetch
    doFetch(payload);
  };

  // ── Fit-to-one-page ──────────────────────────────────────────────────────
  const handleFitToOnePage = async () => {
    if (fitting || !onFormattingChange) return;
    setFitting(true);
    setFitStatus("Checking page count…");

    const base = formatting ?? {};

    try {
      for (const margin of MARGIN_STEPS) {
        setFitStatus(`Trying ${margin}" margins…`);
        const testFormatting = {
          ...base,
          margin_top: margin,
          margin_bottom: margin,
          margin_left: margin,
          margin_right: margin,
        };
        const testPayload = JSON.stringify({
          template,
          contact,
          sections,
          formatting_overrides: testFormatting,
        });

        const res = await fetch("/api/preview/pagecount", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: testPayload,
        });

        if (!res.ok) {
          setFitStatus("Error checking page count");
          break;
        }

        const { pageCount: pc } = await res.json();
        if (pc <= 1) {
          // Found the smallest margin that fits on one page
          onFormattingChange({
            margin_top: margin,
            margin_bottom: margin,
            margin_left: margin,
            margin_right: margin,
          });
          setFitStatus(`✓ Fits on 1 page at ${margin}" margins`);
          setTimeout(() => setFitStatus(null), 3000);
          return;
        }
      }
      // Couldn't fit on one page even at minimum margins
      setFitStatus("Cannot fit on 1 page (content too long)");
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
      console.error("[ResumePreview] compare upload error:", err);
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
  };

  const canPrev = currentPage > 0;
  const canNext = currentPage < pageCount - 1;
  const compareCanPrev = compareCurrentPage > 0;
  const compareCanNext = compareCurrentPage < comparePageCount - 1;

  return (
    <div className="flex flex-col h-full bg-muted/30">
      {/* Toolbar */}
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
        <Button
          size="sm"
          variant="ghost"
          onClick={handleFitToOnePage}
          disabled={fitting || !onFormattingChange}
          className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground gap-1"
          title="Auto-reduce margins until the resume fits on one page"
        >
          {fitting ? <Loader2 size={11} className="animate-spin" /> : <AlignJustify size={11} />}
          Fit 1 page
        </Button>

        {/* Compare with original */}
        <Button
          size="sm"
          variant={compareMode ? "secondary" : "ghost"}
          onClick={() => {
            if (compareMode && comparePages.length === 0) {
              setCompareMode(false);
            } else {
              setCompareMode(m => !m);
            }
          }}
          className="h-6 px-2 text-[11px] gap-1"
          title="Compare with an uploaded DOCX"
        >
          <Columns2 size={11} />
          Compare
        </Button>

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

      {/* Compare upload area (shown when compare mode is on but no file uploaded yet) */}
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
            }}
          >
            <Upload size={20} className="mx-auto mb-2 text-muted-foreground/40" />
            <p className="text-[11px] text-muted-foreground/70">
              Drop a <strong>.docx</strong> file here or click to upload
            </p>
            <p className="text-[10px] text-muted-foreground/40 mt-1">
              It will be rendered side-by-side with the current preview
            </p>
            <input
              ref={compareInputRef}
              type="file"
              accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0];
                if (file) handleCompareUpload(file);
                e.target.value = "";
              }}
            />
          </div>
          {compareError && (
            <p className="text-[11px] text-red-400 mt-2 text-center">{compareError}</p>
          )}
        </div>
      )}

      {/* Compare loading */}
      {compareLoading && (
        <div className="px-3 py-2 border-b border-white/8 bg-card/20 flex items-center gap-2">
          <Loader2 size={12} className="animate-spin text-primary/60" />
          <span className="text-[11px] text-muted-foreground">Rendering {compareFileName}…</span>
        </div>
      )}

      {/* Compare header bar (when file is loaded) */}
      {compareMode && comparePages.length > 0 && (
        <div className="flex items-center justify-between px-3 py-1 border-b border-white/8 bg-card/20 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="text-primary/70 font-medium">Generated</span>
            <span className="text-white/20">|</span>
            <span className="text-yellow-400/70 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-yellow-400/60 inline-block" />
              {compareFileName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* Compare page nav */}
            <Button size="icon" variant="ghost" className="h-5 w-5" disabled={!compareCanPrev}
              onClick={() => setCompareCurrentPage(p => p - 1)}>
              <ChevronLeft size={11} />
            </Button>
            <span className="font-mono text-[10px]">
              {compareCurrentPage + 1} / {comparePageCount}
            </span>
            <Button size="icon" variant="ghost" className="h-5 w-5" disabled={!compareCanNext}
              onClick={() => setCompareCurrentPage(p => p + 1)}>
              <ChevronRight size={11} />
            </Button>
            <button onClick={handleClearCompare}
              className="ml-2 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
              title="Close compare mode">
              <X size={12} />
            </button>
          </div>
        </div>
      )}

      {/* Preview area */}
      <div className={`flex-1 overflow-auto p-4 ${compareMode && comparePages.length > 0 ? "flex gap-4 items-start justify-center" : "flex items-start justify-center"}`}>

        {/* Generated preview */}
        <div className={compareMode && comparePages.length > 0 ? "flex flex-col items-center gap-2" : ""}>
          {compareMode && comparePages.length > 0 && (
            <div className="text-[10px] text-primary/60 font-medium uppercase tracking-wider">Generated</div>
          )}

          {/* Loading overlay — only shown when no pages yet */}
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

          {pages.length > 0 && (
            <div className="relative">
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
                  width: `${816 * zoom}px`,
                  height: "auto",
                  display: "block",
                  boxShadow: "0 4px 24px rgba(0,0,0,0.35)",
                  borderRadius: "2px",
                  opacity: loading ? 0.6 : 1,
                  transition: "opacity 0.2s ease",
                }}
                draggable={false}
              />
            </div>
          )}
        </div>

        {/* Compare (original) preview */}
        {compareMode && comparePages.length > 0 && (
          <div className="flex flex-col items-center gap-2">
            <div className="text-[10px] text-yellow-400/60 font-medium uppercase tracking-wider">Original</div>
            <div className="relative">
              <img
                key={`cmp-${compareCurrentPage}`}
                src={comparePages[compareCurrentPage]}
                alt={`Original page ${compareCurrentPage + 1}`}
                style={{
                  width: `${816 * zoom}px`,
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
    </div>
  );
}
