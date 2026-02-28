// Home.tsx
// Executive Suite — three-pane resume generator layout.
// Left: sidebar (sections / contact / formatting / export) | Center: editor | Right: live preview
//
// Design: Deep navy-slate background, periwinkle blue accent, glass morphism.

import ContactEditor from "@/components/ContactEditor";
import ExportPanel from "@/components/ExportPanel";
import FormattingPanel from "@/components/FormattingPanel";
import ResumePreview from "@/components/ResumePreview";
import SectionEditor from "@/components/SectionEditor";
import SortableSectionList from "@/components/SortableSectionList";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_CONTACT,
  DEFAULT_SECTIONS,
  Contact,
  FormattingOverrides,
  Section,
  TEMPLATES,
} from "@/lib/resumeData";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  FileEdit,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings2,
  Sliders,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

// ── Backend URL config ─────────────────────────────────────────────────────
const BACKEND_URL = "https://5000-i0k6p90zwuc9iqw5z9r35-c04f4c0b.us1.manus.computer";

// ── Sidebar tab definitions ────────────────────────────────────────────────
type SidebarTab = "sections" | "contact" | "formatting" | "export";

const SIDEBAR_TABS: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: "sections",   label: "Sections",   icon: <LayoutTemplate size={14} /> },
  { id: "contact",    label: "Contact",    icon: <User size={14} /> },
  { id: "formatting", label: "Format",     icon: <Sliders size={14} /> },
  { id: "export",     label: "Export",     icon: <Settings2 size={14} /> },
];

const ZOOM_LEVELS = [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 1.0];

// Default formatting overrides — matches Classic template exactly
const DEFAULT_FORMATTING: FormattingOverrides = {
  margin_top: 0.5,
  margin_bottom: 0.5,
  margin_left: 0.5,
  margin_right: 0.5,
  border_sz: 24,
  border_space: 24,
  name_font_name: "Calibri",
  name_font_size: 22,
  contact_font_size: 10,
  heading_font_name: "Calibri",
  heading_font_size: 11,
  heading_fill: "e7e6e6",
  section_overrides: {},
};

// ── Main component ─────────────────────────────────────────────────────────
export default function Home() {
  // ── State ────────────────────────────────────────────────────────────────
  const [contact, setContact] = useState<Contact>(DEFAULT_CONTACT);
  const [sections, setSections] = useState<Section[]>(DEFAULT_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState<string>(sections[0]?.id ?? "");
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("sections");
  const [selectedTemplate, setSelectedTemplate] = useState("classic");
  const [formattingOverrides, setFormattingOverrides] = useState<FormattingOverrides>(DEFAULT_FORMATTING);
  const [previewMode, setPreviewMode] = useState<"split" | "preview">("split");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(3); // default 0.75

  const zoom = ZOOM_LEVELS[zoomIndex];

  // When template changes, reset formatting to that template's defaults
  const handleTemplateChange = useCallback((id: string) => {
    setSelectedTemplate(id);
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (tpl) {
      setFormattingOverrides({ ...tpl.defaults, section_overrides: {} });
    }
  }, []);

  // ── Derived ──────────────────────────────────────────────────────────────
  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) ?? null,
    [sections, activeSectionId]
  );

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleSectionContentChange = useCallback(
    (raw: string) => {
      setSections((prev) =>
        prev.map((s) => (s.id === activeSectionId ? { ...s, raw_content: raw } : s))
      );
    },
    [activeSectionId]
  );

  const handleReset = useCallback(() => {
    if (confirm("Reset all content and formatting to the default resume? This cannot be undone.")) {
      setContact(DEFAULT_CONTACT);
      setSections(DEFAULT_SECTIONS);
      setActiveSectionId(DEFAULT_SECTIONS[0]?.id ?? "");
      setFormattingOverrides(DEFAULT_FORMATTING);
    }
  }, []);

  const zoomIn = () => setZoomIndex((i) => Math.min(i + 1, ZOOM_LEVELS.length - 1));
  const zoomOut = () => setZoomIndex((i) => Math.max(i - 1, 0));

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex h-screen overflow-hidden bg-background">

      {/* ── Left Sidebar ──────────────────────────────────────────────── */}
      <aside
        className={`
          flex flex-col border-r border-white/8 bg-sidebar transition-all duration-300 flex-shrink-0
          ${sidebarCollapsed ? "w-12" : "w-64"}
        `}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-3 py-3 border-b border-white/8 min-h-[48px]">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0">
                <FileEdit size={14} className="text-primary" />
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground leading-tight">Resume Gen</div>
                <div className="text-[10px] text-muted-foreground/60 leading-tight">Markdown → DOCX/PDF</div>
              </div>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="text-muted-foreground hover:text-foreground transition-colors ml-auto flex-shrink-0 p-1 rounded hover:bg-white/5"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        </div>

        {!sidebarCollapsed && (
          <>
            {/* Tab bar — 4 tabs, smaller labels */}
            <div className="flex border-b border-white/8">
              {SIDEBAR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSidebarTab(tab.id)}
                  className={`
                    flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors
                    ${sidebarTab === tab.id
                      ? "text-primary border-b-2 border-primary bg-primary/5"
                      : "text-muted-foreground hover:text-foreground border-b-2 border-transparent hover:bg-white/3"
                    }
                  `}
                >
                  {tab.icon}
                  <span className="text-[9px] font-medium">{tab.label}</span>
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-3">
              {sidebarTab === "sections" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 px-1">
                    <div className="w-1 h-3 rounded-full bg-primary/60" />
                    <p className="text-xs text-muted-foreground/70">
                      Drag to reorder · Click to edit
                    </p>
                  </div>
                  <SortableSectionList
                    sections={sections}
                    activeSectionId={activeSectionId}
                    onSectionsChange={setSections}
                    onSectionClick={setActiveSectionId}
                  />
                </div>
              )}

              {sidebarTab === "contact" && (
                <ContactEditor contact={contact} onChange={setContact} />
              )}

              {sidebarTab === "formatting" && (
                <FormattingPanel
                  overrides={formattingOverrides}
                  sections={sections}
                  onChange={setFormattingOverrides}
                />
              )}

              {sidebarTab === "export" && (
                <ExportPanel
                  contact={contact}
                  sections={sections}
                  selectedTemplate={selectedTemplate}
                  onTemplateChange={handleTemplateChange}
                  backendUrl={BACKEND_URL}
                  formattingOverrides={formattingOverrides}
                />
              )}
            </div>

            {/* Sidebar footer */}
            <div className="p-3 border-t border-white/8">
              <button
                onClick={handleReset}
                className="flex items-center gap-2 text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors w-full py-1 px-1 rounded hover:bg-white/4"
              >
                <RefreshCw size={11} />
                Reset to defaults
              </button>
            </div>
          </>
        )}
      </aside>

      {/* ── Center: Editor ────────────────────────────────────────────── */}
      {previewMode === "split" && (
        <div className="flex flex-col min-w-0 border-r border-white/8" style={{ width: "38%" }}>
          {/* Editor header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/8 bg-card/30 flex-shrink-0 min-h-[48px]">
            <div className="flex items-center gap-2 min-w-0">
              <FileEdit size={13} className="text-primary/70 flex-shrink-0" />
              <span className="text-sm font-medium text-foreground truncate">
                {activeSection?.title ?? "Select a section"}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
              {/* Section quick-nav pills */}
              <div className="flex items-center gap-0.5">
                {sections.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setActiveSectionId(s.id)}
                    className={`
                      px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors
                      ${activeSectionId === s.id
                        ? "bg-primary/20 text-primary"
                        : "text-muted-foreground/60 hover:text-foreground hover:bg-white/5"
                      }
                    `}
                    title={s.title}
                  >
                    {s.title.charAt(0)}
                  </button>
                ))}
              </div>
              <div className="w-px h-4 bg-white/10 mx-1" />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewMode("preview")}
                className="text-[11px] text-muted-foreground hover:text-foreground gap-1 h-6 px-2"
              >
                <Maximize2 size={11} />
                Expand
              </Button>
            </div>
          </div>

          {/* Editor body */}
          <div className="flex-1 overflow-y-auto p-4 bg-background/30">
            {activeSection ? (
              <SectionEditor
                key={activeSection.id}
                section={activeSection}
                onChange={handleSectionContentChange}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <LayoutTemplate size={32} className="text-muted-foreground/20" />
                <p className="text-sm text-muted-foreground/50">
                  Select a section from the sidebar to start editing.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Right: Live Preview ───────────────────────────────────────── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Preview header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/8 bg-card/30 flex-shrink-0 min-h-[48px]">
          <div className="flex items-center gap-2">
            <Eye size={13} className="text-primary/70" />
            <span className="text-sm font-medium text-foreground">Live Preview</span>
            <span className="text-[10px] text-muted-foreground/40 bg-white/5 px-1.5 py-0.5 rounded border border-white/8 font-mono">
              {selectedTemplate}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {/* Zoom controls */}
            <div className="flex items-center gap-1 bg-white/5 rounded-md px-1 py-0.5 border border-white/8">
              <button
                onClick={zoomOut}
                disabled={zoomIndex === 0}
                className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                title="Zoom out"
              >
                <ZoomOut size={12} />
              </button>
              <span className="text-[10px] text-muted-foreground font-mono w-8 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={zoomIn}
                disabled={zoomIndex === ZOOM_LEVELS.length - 1}
                className="p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-30 transition-colors"
                title="Zoom in"
              >
                <ZoomIn size={12} />
              </button>
            </div>
            {previewMode === "preview" && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setPreviewMode("split")}
                className="text-[11px] text-muted-foreground hover:text-foreground gap-1 h-6 px-2"
              >
                <Minimize2 size={11} />
                Split view
              </Button>
            )}
            <span className="text-[10px] text-muted-foreground/30 hidden lg:block">
              Updates live
            </span>
          </div>
        </div>

        {/* Preview body — scrollable, centered with zoom */}
        <div
          className="flex-1 overflow-auto bg-[oklch(0.11_0.018_260)]"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, oklch(1 0 0 / 0.03) 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        >
          <div className="flex justify-center py-8 px-4">
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "top center",
                marginBottom: `calc((${zoom} - 1) * 11in)`,
              }}
            >
              <ResumePreview contact={contact} sections={sections} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
