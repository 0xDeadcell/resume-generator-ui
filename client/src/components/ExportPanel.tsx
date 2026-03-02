/**
 * ExportPanel.tsx
 * Template selector with detail cards + DOCX/PDF export buttons.
 * Also supports saving the current formatting as a new template (persisted to the repo).
 */

import { Button } from "@/components/ui/button";
import {
  Contact,
  FormattingOverrides,
  Section,
  TEMPLATES,
  TemplateDetail,
} from "@/lib/resumeData";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

interface Props {
  contact: Contact;
  sections: Section[];
  selectedTemplate: string;
  onTemplateChange: (id: string) => void;
  formattingOverrides: FormattingOverrides;
  loadingDocx: boolean;
  loadingPdf: boolean;
  onExport: (fmt: "docx" | "pdf") => void;
}

interface SavedTemplate extends TemplateDetail {
  createdAt?: string;
  isCustom?: boolean;
}

export default function ExportPanel({
  selectedTemplate,
  onTemplateChange,
  formattingOverrides,
  loadingDocx,
  loadingPdf,
  onExport,
}: Props) {
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>("classic");
  const [customTemplates, setCustomTemplates] = useState<SavedTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // Save dialog state
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveMode, setSaveMode] = useState<"save" | "new">("save");
  const [newLabel, setNewLabel] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [hardUpdate, setHardUpdate] = useState(false);
  const [saving, setSaving] = useState(false);
  const labelRef = useRef<HTMLInputElement>(null);

  // Fetch custom templates from server
  async function fetchCustomTemplates() {
    setLoadingTemplates(true);
    try {
      const res = await fetch("/api/templates");
      if (res.ok) {
        const data = await res.json();
        setCustomTemplates((data.templates ?? []).map((t: SavedTemplate) => ({ ...t, isCustom: true })));
      }
    } catch {
      // ignore
    } finally {
      setLoadingTemplates(false);
    }
  }

  useEffect(() => { fetchCustomTemplates(); }, []);

  // All templates: built-in + custom, deduplicated by id.
  // Custom templates with the same id as a built-in override the built-in entry.
  const allTemplates: SavedTemplate[] = (() => {
    const builtIn = TEMPLATES.map(t => ({ ...t, isCustom: false }));
    const customIds = new Set(customTemplates.map(t => t.id));
    // Keep built-ins that don't have a custom override, then append all custom templates
    return [
      ...builtIn.filter(t => !customIds.has(t.id)),
      ...customTemplates,
    ];
  })();

  async function handleSave() {
    const label = saveMode === "save" ? selectedTemplate : newLabel.trim();
    if (!label) {
      toast.error("Please enter a template name");
      labelRef.current?.focus();
      return;
    }
    const id = saveMode === "save"
      ? selectedTemplate
      : label.toLowerCase().replace(/[^a-z0-9]+/g, "_");

    // Don't overwrite built-in templates unless explicitly saving over them
    if (saveMode === "save" && !customTemplates.find(t => t.id === id)) {
      // Saving over a built-in — treat as "new" with same id
    }

    setSaving(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          label: saveMode === "save" ? (allTemplates.find(t => t.id === selectedTemplate)?.label ?? label) : label,
          description: newDesc || `Custom template based on ${selectedTemplate}`,
          details: [],
          defaults: formattingOverrides,
          hardUpdate,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      toast.success(`Template "${label}" saved to repo`);
      setShowSaveDialog(false);
      setNewLabel("");
      setNewDesc("");
      await fetchCustomTemplates();
      // Switch to the newly saved template
      onTemplateChange(id);
    } catch (err: any) {
      toast.error(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(`Delete template "${id}"? This cannot be undone.`)) return;
    try {
      await fetch(`/api/templates/${id}`, { method: "DELETE" });
      toast.success("Template deleted");
      await fetchCustomTemplates();
      if (selectedTemplate === id) onTemplateChange("classic");
    } catch (err: any) {
      toast.error(`Delete failed: ${err.message}`);
    }
  }

  const inputCls =
    "bg-white/5 border border-white/10 rounded-md px-2.5 py-1.5 text-sm text-foreground " +
    "placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 " +
    "focus:ring-1 focus:ring-primary/30 transition-all duration-150 w-full";

  return (
    <div className="flex flex-col gap-4">

      {/* ── Template selector ──────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">
            Template
          </label>
          {loadingTemplates && <Loader2 size={11} className="animate-spin text-muted-foreground/40" />}
        </div>
        <div className="flex flex-col gap-2">
          {allTemplates.map((t) => {
            const isSelected = selectedTemplate === t.id;
            const isExpanded = expandedTemplate === t.id;
            return (
              <div
                key={t.id}
                className={`
                  rounded-md border transition-all duration-150 overflow-hidden
                  ${isSelected
                    ? "border-primary/50 bg-primary/8"
                    : "border-white/8 bg-white/3"
                  }
                `}
              >
                {/* Template header row */}
                <div className="flex items-center gap-2 px-3 py-2.5">
                  <button
                    onClick={() => onTemplateChange(t.id)}
                    className="flex items-center gap-2 flex-1 min-w-0 text-left"
                  >
                    <div
                      className={`
                        w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0
                        ${isSelected ? "border-primary" : "border-white/20"}
                      `}
                    >
                      {isSelected && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className={`text-sm font-medium ${isSelected ? "text-primary" : "text-foreground"}`}>
                        {t.label}
                        {t.isCustom && (
                          <span className="ml-1.5 text-[9px] bg-blue-500/20 text-blue-400 px-1 py-0.5 rounded">
                            custom
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-muted-foreground/60 truncate">
                        {t.description}
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    {t.isCustom && (
                      <button
                        onClick={() => handleDelete(t.id)}
                        className="p-1 text-muted-foreground/30 hover:text-red-400 transition-colors"
                        title="Delete template"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                    {(t.details?.length > 0) && (
                      <button
                        onClick={() => setExpandedTemplate(isExpanded ? null : t.id)}
                        className="text-muted-foreground/40 hover:text-muted-foreground transition-colors p-0.5"
                        title={isExpanded ? "Hide details" : "Show details"}
                      >
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Template detail card */}
                {isExpanded && t.details?.length > 0 && (
                  <div className="px-3 pb-3 pt-1 border-t border-white/6 bg-white/2">
                    <p className="text-[10px] text-muted-foreground/50 mb-2 font-medium uppercase tracking-wider">
                      Template Details
                    </p>
                    <ul className="flex flex-col gap-1">
                      {t.details.map((detail, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 size={10} className="text-primary/60 mt-0.5 flex-shrink-0" />
                          <span className="text-[11px] text-muted-foreground/80 leading-snug">
                            {detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Save / New template buttons */}
        <div className="flex gap-2 mt-1">
          <Button
            size="sm"
            variant="outline"
            className="flex-1 gap-1.5 text-xs h-7 border-white/10 text-muted-foreground hover:text-foreground"
            onClick={() => { setSaveMode("save"); setShowSaveDialog(true); }}
            title="Save current formatting over the selected template"
          >
            <Save size={11} />
            Save
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 gap-1.5 text-xs h-7 border-dashed border-white/20 text-muted-foreground hover:text-foreground"
            onClick={() => { setSaveMode("new"); setShowSaveDialog(true); }}
            title="Create a new template from current formatting"
          >
            <Plus size={11} />
            New Template
          </Button>
        </div>

        {/* Save dialog (inline) */}
        {showSaveDialog && (
          <div className="flex flex-col gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
            <p className="text-xs font-medium text-foreground">
              {saveMode === "save" ? "Save current formatting" : "Create new template"}
            </p>
            {saveMode === "new" && (
              <>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-muted-foreground/70 uppercase tracking-wider">Name</label>
                  <input
                    ref={labelRef}
                    type="text"
                    value={newLabel}
                    placeholder="e.g. My Custom Style"
                    onChange={(e) => setNewLabel(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSave()}
                    className={inputCls}
                    autoFocus
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-muted-foreground/70 uppercase tracking-wider">Description (optional)</label>
                  <input
                    type="text"
                    value={newDesc}
                    placeholder="Brief description"
                    onChange={(e) => setNewDesc(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </>
            )}
            {saveMode === "save" && (
              <p className="text-[11px] text-muted-foreground/60">
                Saves the current formatting overrides over the <strong className="text-foreground/80">{selectedTemplate}</strong> template in the repo.
              </p>
            )}
            {/* Hard update toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={hardUpdate}
                onChange={(e) => setHardUpdate(e.target.checked)}
                className="w-3.5 h-3.5 accent-primary"
              />
              <span className="text-[11px] text-muted-foreground/80">
                Hard update — also write Python template file to repo
              </span>
            </label>
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 gap-1.5 text-xs h-7"
              >
                {saving ? <Loader2 size={11} className="animate-spin" /> : <Save size={11} />}
                {saving ? "Saving…" : "Save"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowSaveDialog(false)}
                className="flex-1 text-xs h-7 border-white/10"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── Export buttons ─────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <label className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">
          Export
        </label>

        <Button
          onClick={() => onExport("docx")}
          disabled={loadingDocx || loadingPdf}
          className="w-full justify-start gap-2 bg-primary/90 hover:bg-primary text-primary-foreground"
        >
          {loadingDocx ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <FileText size={15} />
          )}
          {loadingDocx ? "Generating DOCX…" : "Download DOCX"}
        </Button>

        <Button
          onClick={() => onExport("pdf")}
          disabled={loadingDocx || loadingPdf}
          variant="outline"
          className="w-full justify-start gap-2 border-white/10 bg-white/4 hover:bg-white/8 text-foreground"
        >
          {loadingPdf ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Download size={15} />
          )}
          {loadingPdf ? "Generating PDF…" : "Download PDF"}
        </Button>

        <p className="text-[10px] text-muted-foreground/40 leading-relaxed mt-1">
          PDF export requires LibreOffice on the server. Formatting overrides are applied to both formats.
        </p>
      </div>
    </div>
  );
}
