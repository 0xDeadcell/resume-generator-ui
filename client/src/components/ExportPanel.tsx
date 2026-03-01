/**
 * ExportPanel.tsx
 * Template selector with detail cards + DOCX/PDF export buttons.
 * Export logic lives in Home.tsx; this component just shows the UI.
 */

import { Button } from "@/components/ui/button";
import {
  Contact,
  FormattingOverrides,
  Section,
  TEMPLATES,
} from "@/lib/resumeData";
import { CheckCircle2, ChevronDown, ChevronUp, Download, FileText, Loader2 } from "lucide-react";
import { useState } from "react";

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

export default function ExportPanel({
  selectedTemplate,
  onTemplateChange,
  loadingDocx,
  loadingPdf,
  onExport,
}: Props) {
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>("classic");

  return (
    <div className="flex flex-col gap-4">

      {/* ── Template selector ──────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <label className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">
          Template
        </label>
        <div className="flex flex-col gap-2">
          {TEMPLATES.map((t) => {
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
                      </div>
                      <div className="text-[10px] text-muted-foreground/60 truncate">
                        {t.description}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => setExpandedTemplate(isExpanded ? null : t.id)}
                    className="text-muted-foreground/40 hover:text-muted-foreground transition-colors flex-shrink-0 p-0.5"
                    title={isExpanded ? "Hide details" : "Show details"}
                  >
                    {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  </button>
                </div>

                {/* Template detail card */}
                {isExpanded && (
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
