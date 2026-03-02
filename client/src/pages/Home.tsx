// Home.tsx
// Executive Suite — three-pane resume generator layout.
// Left: sidebar (sections / contact / formatting / export / debug)
// Center: editor | Right: live preview

import ContactEditor from "@/components/ContactEditor";
import ExportPanel from "@/components/ExportPanel";
import FormattingPanel from "@/components/FormattingPanel";
import ResumePreview from "@/components/ResumePreview";
import SectionEditor from "@/components/SectionEditor";
import SortableSectionList from "@/components/SortableSectionList";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_CONTACT,
  DEFAULT_FORMATTING,
  DEFAULT_SECTIONS,
  Contact,
  FormattingOverrides,
  Section,
  SectionVersion,
  TEMPLATES,
} from "@/lib/resumeData";
import {
  Bug,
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
} from "lucide-react";
import { nanoid } from "nanoid";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

// ── localStorage auto-save key ─────────────────────────────────────────────
const LS_KEY = "resume_generator_state_v2";

interface SavedState {
  contact: Contact;
  sections: Section[];
  selectedTemplate: string;
  formattingOverrides: FormattingOverrides;
  savedAt: string;
}

// ── Sidebar tab definitions ────────────────────────────────────────────────
type SidebarTab = "sections" | "contact" | "formatting" | "export" | "debug";

const SIDEBAR_TABS: { id: SidebarTab; label: string; icon: React.ReactNode }[] = [
  { id: "sections",   label: "Sections",   icon: <LayoutTemplate size={13} /> },
  { id: "contact",    label: "Contact",    icon: <User size={13} /> },
  { id: "formatting", label: "Format",     icon: <Sliders size={13} /> },
  { id: "export",     label: "Export",     icon: <Settings2 size={13} /> },
  { id: "debug",      label: "Debug",      icon: <Bug size={13} /> },
];

// ── Debug log helper ───────────────────────────────────────────────────────
export interface DebugEntry {
  ts: string;
  level: "info" | "warn" | "error" | "success";
  msg: string;
}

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
  const [versions, setVersions] = useState<SectionVersion[]>([]);
  const [debugLog, setDebugLog] = useState<DebugEntry[]>([]);
  const [loadingDocx, setLoadingDocx] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const debugEndRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── localStorage restore on mount ────────────────────────────────────────
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const saved: SavedState = JSON.parse(raw);
      if (!saved.contact || !saved.sections) return;
      setContact(saved.contact);
      setSections(saved.sections);
      setActiveSectionId(saved.sections[0]?.id ?? "");
      if (saved.selectedTemplate) setSelectedTemplate(saved.selectedTemplate);
      if (saved.formattingOverrides) setFormattingOverrides(saved.formattingOverrides);
      const when = saved.savedAt
        ? new Date(saved.savedAt).toLocaleString()
        : "previously";
      toast.success(`Resume restored from auto-save (${when})`, {
        duration: 6000,
        action: {
          label: "Clear saved data",
          onClick: () => {
            localStorage.removeItem(LS_KEY);
            setContact(DEFAULT_CONTACT);
            setSections(DEFAULT_SECTIONS);
            setActiveSectionId(DEFAULT_SECTIONS[0]?.id ?? "");
            setFormattingOverrides(DEFAULT_FORMATTING);
            setSelectedTemplate("classic");
            toast.info("Cleared — using default resume");
          },
        },
      });
    } catch {
      // ignore parse errors
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── localStorage auto-save on every change (debounced 1.5s) ──────────────
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      try {
        const state: SavedState = {
          contact,
          sections,
          selectedTemplate,
          formattingOverrides,
          savedAt: new Date().toISOString(),
        };
        localStorage.setItem(LS_KEY, JSON.stringify(state));
      } catch {
        // storage full or unavailable — silently ignore
      }
    }, 1500);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [contact, sections, selectedTemplate, formattingOverrides]);

  const addDebug = useCallback((level: DebugEntry["level"], msg: string) => {
    const entry: DebugEntry = { ts: new Date().toLocaleTimeString(), level, msg };
    setDebugLog(prev => [...prev.slice(-199), entry]);
    setTimeout(() => debugEndRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, []);

  // When template changes, reset formatting to that template's defaults
  const handleTemplateChange = useCallback((id: string) => {
    setSelectedTemplate(id);
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (tpl) {
      setFormattingOverrides({ ...tpl.defaults, section_overrides: {} });
      addDebug("info", `Template changed to "${tpl.label}" — formatting reset to defaults`);
    }
  }, [addDebug]);

  // ── Derived ──────────────────────────────────────────────────────────────
  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) ?? null,
    [sections, activeSectionId]
  );

  const selectedTemplateLabel = useMemo(
    () => TEMPLATES.find(t => t.id === selectedTemplate)?.label ?? selectedTemplate,
    [selectedTemplate]
  );

  // ── Section content handler ───────────────────────────────────────────────
  const handleSectionContentChange = useCallback(
    (raw: string) => {
      setSections((prev) =>
        prev.map((s) => (s.id === activeSectionId ? { ...s, raw_content: raw } : s))
      );
    },
    [activeSectionId]
  );

  // ── Section version handlers ──────────────────────────────────────────────
  const handleSaveVersion = useCallback((sectionId: string, label: string) => {
    const section = sections.find(s => s.id === sectionId);
    if (!section) return;
    const v: SectionVersion = {
      id: nanoid(),
      section_id: sectionId,
      label,
      raw_content: section.raw_content,
      saved_at: new Date().toISOString(),
      template_id: selectedTemplate,
      template_label: selectedTemplateLabel,
    };
    setVersions(prev => [...prev, v]);
    addDebug("success", `Saved version "${label}" for section "${section.title}" (template: ${selectedTemplateLabel})`);
    toast.success(`Version "${label}" saved`);
  }, [sections, selectedTemplate, selectedTemplateLabel, addDebug]);

  const handleLoadVersion = useCallback((version: SectionVersion) => {
    setSections(prev =>
      prev.map(s => s.id === version.section_id ? { ...s, raw_content: version.raw_content } : s)
    );
    setActiveSectionId(version.section_id);
    addDebug("info", `Loaded version "${version.label}" for section ${version.section_id}`);
    toast.success(`Loaded version "${version.label}"`);
  }, [addDebug]);

  const handleDeleteVersion = useCallback((versionId: string) => {
    const v = versions.find(v => v.id === versionId);
    setVersions(prev => prev.filter(v => v.id !== versionId));
    if (v) addDebug("warn", `Deleted version "${v.label}"`);
  }, [versions, addDebug]);

  // ── Export handler ────────────────────────────────────────────────────────
  const doExport = useCallback(async (fmt: "docx" | "pdf") => {
    const setLoading = fmt === "docx" ? setLoadingDocx : setLoadingPdf;
    setLoading(true);
    addDebug("info", `Starting ${fmt.toUpperCase()} export (template: ${selectedTemplate})…`);

    try {
      // Only include non-deleted sections
      const activeSections = sections.filter(s => !(s as any)._deleted);
      addDebug("info", `Sections: ${activeSections.map(s => s.title).join(", ")}`);
      addDebug("info", `Formatting overrides: ${JSON.stringify(formattingOverrides, null, 2)}`);

      const resp = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: fmt,
          template: selectedTemplate,
          contact,
          sections: activeSections,
          formatting_overrides: formattingOverrides,
        }),
      });

      addDebug("info", `Response status: ${resp.status} ${resp.statusText}`);

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
        addDebug("error", `Export failed: ${err.error || err.detail || "Unknown error"}`);
        if (err.detail) addDebug("error", `Detail: ${err.detail}`);
        throw new Error(err.error || `HTTP ${resp.status}`);
      }

      const blob = await resp.blob();
      addDebug("success", `Received ${fmt.toUpperCase()} blob: ${(blob.size / 1024).toFixed(1)} KB`);

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${contact.name.replace(/\s+/g, "_")}_Resume.${fmt}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success(`${fmt.toUpperCase()} downloaded successfully!`);
      addDebug("success", `${fmt.toUpperCase()} download triggered`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Export failed";
      toast.error(`Export failed: ${message}`);
      addDebug("error", `Exception: ${message}`);
    } finally {
      setLoading(false);
    }
  }, [sections, contact, formattingOverrides, selectedTemplate, addDebug]);

  // ── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = useCallback(() => {
    if (confirm("Reset all content and formatting to the default resume? This cannot be undone.")) {
      localStorage.removeItem(LS_KEY);
      setContact(DEFAULT_CONTACT);
      setSections(DEFAULT_SECTIONS);
      setActiveSectionId(DEFAULT_SECTIONS[0]?.id ?? "");
      setFormattingOverrides(DEFAULT_FORMATTING);
      setSelectedTemplate("classic");
      addDebug("warn", "Reset to defaults");
      toast.info("Reset to default resume");
    }
  }, [addDebug]);

  // ── Navigate-to-section from preview click/right-click ────────────────────
  const handleNavigateToSection = useCallback((target: string) => {
    if (target === "contact") {
      setSidebarTab("contact");
      setSidebarCollapsed(false);
    } else if (target === "formatting") {
      setSidebarTab("formatting");
      setSidebarCollapsed(false);
    } else {
      // Find the section by id
      const sec = sections.find(s => s.id === target);
      if (sec) {
        setSidebarTab("sections");
        setSidebarCollapsed(false);
        setActiveSectionId(target);
        if (previewMode === "split") {
          // Editor is visible — nothing else needed
        }
        toast.info(`Navigated to "${sec.title}" section`);
      }
    }
  }, [sections, previewMode]);


  // ── Debug tab ─────────────────────────────────────────────────────────────
  const debugColors: Record<DebugEntry["level"], string> = {
    info:    "text-blue-400/80",
    warn:    "text-yellow-400/80",
    error:   "text-red-400/80",
    success: "text-green-400/80",
  };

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
            {/* Tab bar — 5 tabs */}
            <div className="flex border-b border-white/8">
              {SIDEBAR_TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setSidebarTab(tab.id)}
                  className={`
                    flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors relative
                    ${sidebarTab === tab.id
                      ? "text-primary border-b-2 border-primary bg-primary/5"
                      : "text-muted-foreground hover:text-foreground border-b-2 border-transparent hover:bg-white/3"
                    }
                  `}
                >
                  {tab.icon}
                  <span className="text-[8px] font-medium">{tab.label}</span>
                  {tab.id === "debug" && debugLog.some(d => d.level === "error") && (
                    <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500" />
                  )}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-3">
              {sidebarTab === "sections" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2 px-1">
                    <div className="w-1 h-3 rounded-full bg-primary/60" />
                    <p className="text-[10px] text-muted-foreground/60">
                      Drag to reorder · Click to edit · ✏️ rename · 🗑 remove
                    </p>
                  </div>
                  <SortableSectionList
                    sections={sections}
                    activeSectionId={activeSectionId}
                    onSectionsChange={setSections}
                    onSectionClick={setActiveSectionId}
                    versions={versions}
                    onSaveVersion={handleSaveVersion}
                    onLoadVersion={handleLoadVersion}
                    onDeleteVersion={handleDeleteVersion}
                    currentTemplateId={selectedTemplate}
                    currentTemplateLabel={selectedTemplateLabel}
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
                  formattingOverrides={formattingOverrides}
                  loadingDocx={loadingDocx}
                  loadingPdf={loadingPdf}
                  onExport={doExport}
                />
              )}

              {sidebarTab === "debug" && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider">
                      Debug Output
                    </span>
                    <button
                      onClick={() => setDebugLog([])}
                      className="text-[10px] text-muted-foreground/30 hover:text-muted-foreground transition-colors"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="bg-black/30 rounded-md border border-white/6 p-2 font-mono text-[10px] min-h-[200px] max-h-[calc(100vh-200px)] overflow-y-auto">
                    {debugLog.length === 0 ? (
                      <span className="text-muted-foreground/20">No log entries yet. Try exporting a resume.</span>
                    ) : (
                      debugLog.map((entry, i) => (
                        <div key={i} className="flex gap-1.5 mb-0.5 leading-relaxed">
                          <span className="text-muted-foreground/25 flex-shrink-0">{entry.ts}</span>
                          <span className={`${debugColors[entry.level]} flex-shrink-0 uppercase text-[9px] font-bold w-12`}>
                            [{entry.level}]
                          </span>
                          <span className="text-foreground/70 break-all whitespace-pre-wrap">{entry.msg}</span>
                        </div>
                      ))
                    )}
                    <div ref={debugEndRef} />
                  </div>
                  <div className="text-[10px] text-muted-foreground/30 mt-1">
                    {debugLog.length} entries · {debugLog.filter(d => d.level === "error").length} errors
                  </div>
                </div>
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
              {activeSection && (sections as any[]).find(s => s.id === activeSection.id)?._deleted && (
                <span className="text-[9px] bg-destructive/20 text-destructive px-1.5 py-0.5 rounded-full flex-shrink-0">
                  removed
                </span>
              )}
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
                      ${(s as any)._deleted ? "opacity-30 line-through" : ""}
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
          </div>
        </div>

        {/* Preview body — OnlyOffice-rendered, managed inside ResumePreview */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <ResumePreview
            contact={contact}
            sections={sections.filter(s => !(s as any)._deleted)}
            formatting={formattingOverrides}
            template={selectedTemplate}
            onFormattingChange={(overrides) => {
              setFormattingOverrides(prev => ({ ...prev, ...overrides }));
              addDebug("success", `Fit-to-page applied: ${JSON.stringify(overrides)}`);
            }}
            onNavigateToSection={handleNavigateToSection}
          />
        </div>
      </div>
    </div>
  );
}
