// ExportPanel.tsx
// Handles DOCX and PDF export by calling the Flask backend API.
// Shows loading state and error/success toasts.

import { Button } from "@/components/ui/button";
import { Contact, Section, TEMPLATES } from "@/lib/resumeData";
import { Download, FileText, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface Props {
  contact: Contact;
  sections: Section[];
  selectedTemplate: string;
  onTemplateChange: (id: string) => void;
  backendUrl: string;
}

// Build the resume.md content from current state
function buildMarkdownContent(contact: Contact, sections: Section[]): string {
  const frontMatter = [
    "---",
    `name: ${contact.name}`,
    `location: ${contact.location}`,
    `phone: ${contact.phone}`,
    `email: ${contact.email}`,
    `linkedin: ${contact.linkedin}`,
    "---",
    "",
  ].join("\n");

  const sectionContent = sections
    .map((s) => `# ${s.title}\n\n${s.raw_content}`)
    .join("\n\n");

  return frontMatter + sectionContent + "\n";
}

export default function ExportPanel({
  contact,
  sections,
  selectedTemplate,
  onTemplateChange,
  backendUrl,
}: Props) {
  const [loadingDocx, setLoadingDocx] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);

  async function doExport(fmt: "docx" | "pdf") {
    const setLoading = fmt === "docx" ? setLoadingDocx : setLoadingPdf;
    setLoading(true);

    try {
      const markdownContent = buildMarkdownContent(contact, sections);
      const sectionOrder = sections.map((s) => s.id).join(",");

      const formData = new FormData();
      formData.append("template", selectedTemplate);
      formData.append("format", fmt);
      formData.append("order", sectionOrder);
      formData.append("markdown_content", markdownContent);

      const resp = await fetch(`${backendUrl}/download`, {
        method: "POST",
        body: formData,
      });

      if (!resp.ok) {
        const err = await resp.json().catch(() => ({ error: "Server error" }));
        throw new Error(err.error || `HTTP ${resp.status}`);
      }

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${contact.name.replace(/\s+/g, "_")}_Resume.${fmt}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      toast.success(`${fmt.toUpperCase()} downloaded successfully!`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Export failed";
      toast.error(`Export failed: ${message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Template selector */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Template
        </label>
        <div className="flex flex-col gap-1.5">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => onTemplateChange(t.id)}
              className={`
                flex flex-col gap-0.5 px-3 py-2.5 rounded-md border text-left transition-all duration-150
                ${selectedTemplate === t.id
                  ? "border-primary/50 bg-primary/10 text-primary"
                  : "border-white/8 bg-white/3 text-muted-foreground hover:bg-white/6 hover:text-foreground"
                }
              `}
            >
              <span className="text-sm font-medium">{t.label}</span>
              <span className="text-xs opacity-70">{t.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Export buttons */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Export
        </label>

        <Button
          onClick={() => doExport("docx")}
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
          onClick={() => doExport("pdf")}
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

        <p className="text-xs text-muted-foreground/50 leading-relaxed mt-1">
          PDF export requires LibreOffice on the server.
        </p>
      </div>
    </div>
  );
}
