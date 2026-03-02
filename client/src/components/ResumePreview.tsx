/**
 * ResumePreview.tsx
 *
 * Pixel-perfect resume preview using server-side LibreOffice rendering.
 * Sends resume data to /api/preview which generates a DOCX and renders
 * each page to PNG via LibreOffice headless + pdftoppm.
 *
 * Fix: Uses JSON.stringify comparison to detect actual content changes
 * rather than object reference equality, preventing spurious re-renders
 * and ensuring every real edit triggers exactly one preview refresh.
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Contact, Section, FormattingOverrides } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  sections: Section[];
  formatting?: FormattingOverrides;
  template?: string;
  zoom?: number;
}

const ZOOM_LEVELS = [0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1.0, 1.1, 1.25];
const DEFAULT_ZOOM_IDX = 4; // 0.75

export default function ResumePreview({ contact, sections, formatting, template = "classic", zoom: externalZoom }: Props) {
  const [pages, setPages] = useState<string[]>([]);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoomIdx, setZoomIdx] = useState(DEFAULT_ZOOM_IDX);

  // Use a ref to track the latest abort controller so we can cancel in-flight requests
  const abortRef = useRef<AbortController | null>(null);
  // Track the last serialized payload to avoid redundant fetches
  const lastPayloadRef = useRef<string>("");
  // Track if a fetch is currently in-flight
  const fetchingRef = useRef(false);

  const zoom = externalZoom ?? ZOOM_LEVELS[zoomIdx];

  // Serialize the current props to a stable string for change detection
  const payload = JSON.stringify({
    template,
    contact,
    sections,
    formatting_overrides: formatting ?? {},
  });

  const doFetch = async (payloadStr: string) => {
    // Cancel any in-flight request
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;
    fetchingRef.current = true;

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
      if (err.name === "AbortError") return; // Cancelled — ignore
      console.error("[ResumePreview] fetch error:", err);
      setError(err.message || "Preview failed");
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  };

  // Fire a new preview fetch whenever the serialized payload actually changes
  useEffect(() => {
    if (payload === lastPayloadRef.current) return; // No real change
    lastPayloadRef.current = payload;
    doFetch(payload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  // Manual refresh button — always re-fetches regardless of cache
  const handleManualRefresh = () => {
    doFetch(payload);
  };

  const canPrev = currentPage > 0;
  const canNext = currentPage < pageCount - 1;

  return (
    <div className="flex flex-col h-full bg-muted/30">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/8 bg-card/40 flex-shrink-0">
        {/* Page navigation */}
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            disabled={!canPrev}
            onClick={() => setCurrentPage(p => p - 1)}
            title="Previous page"
          >
            <ChevronLeft size={13} />
          </Button>
          <span className="text-[11px] text-muted-foreground font-mono min-w-[52px] text-center">
            {pageCount > 0 ? `${currentPage + 1} / ${pageCount}` : "—"}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="h-6 w-6"
            disabled={!canNext}
            onClick={() => setCurrentPage(p => p + 1)}
            title="Next page"
          >
            <ChevronRight size={13} />
          </Button>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-1 bg-white/5 rounded-md px-1 py-0.5 border border-white/8">
          <button
            onClick={() => setZoomIdx(i => Math.max(i - 1, 0))}
            disabled={zoomIdx === 0}
            className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            title="Zoom out"
          >
            <ZoomOut size={12} />
          </button>
          <span className="text-[10px] text-muted-foreground font-mono w-8 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoomIdx(i => Math.min(i + 1, ZOOM_LEVELS.length - 1))}
            disabled={zoomIdx === ZOOM_LEVELS.length - 1}
            className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
            title="Zoom in"
          >
            <ZoomIn size={12} />
          </button>
        </div>

        {/* Refresh button */}
        <Button
          size="icon"
          variant="ghost"
          className="h-6 w-6"
          onClick={handleManualRefresh}
          disabled={loading}
          title="Refresh preview"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
        </Button>
      </div>

      {/* Preview area */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-4">
        {/* Loading overlay — only shown when no pages yet */}
        {loading && pages.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground mt-20">
            <Loader2 size={28} className="animate-spin text-primary/60" />
            <p className="text-sm">Rendering preview…</p>
            <p className="text-[11px] text-muted-foreground/50">LibreOffice is generating the DOCX</p>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="flex flex-col items-center justify-center gap-3 mt-20">
            <p className="text-sm text-red-400">Preview failed: {error}</p>
            <Button size="sm" variant="outline" onClick={handleManualRefresh} className="gap-2">
              <RefreshCw size={12} />
              Retry
            </Button>
          </div>
        )}

        {/* Page image */}
        {pages.length > 0 && (
          <div className="relative">
            {/* Loading shimmer overlay when refreshing existing preview */}
            {loading && (
              <div className="absolute inset-0 bg-background/40 flex items-center justify-center z-10 rounded">
                <Loader2 size={20} className="animate-spin text-primary/60" />
              </div>
            )}
            <img
              key={`${currentPage}-${pages[currentPage]?.slice(-20)}`}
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
    </div>
  );
}
