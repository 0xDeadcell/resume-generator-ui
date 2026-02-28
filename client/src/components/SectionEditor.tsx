// SectionEditor.tsx
// Markdown textarea editor for a single resume section.
// Shows the section title, a monospace textarea, and character count.

import { Section } from "@/lib/resumeData";
import { useEffect, useRef } from "react";

interface Props {
  section: Section;
  onChange: (raw: string) => void;
}

const SECTION_HINTS: Record<string, string> = {
  profile: "Write a paragraph summary. Use **bold** for emphasis.",
  technical_skills:
    "Use '- **Category:** items' format for each skill line.",
  work_history:
    "Format: **Job Title, Company – Location** on one line, *Date – Date* on the next, then bullet points with '- '.",
  education:
    "Use **Degree** | Institution – Location format.",
  professional_development:
    "List certifications with '- ' prefix. They will be displayed in two columns.",
};

export default function SectionEditor({ section, onChange }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(ta.scrollHeight, 120) + "px";
  }, [section.raw_content]);

  const hint = SECTION_HINTS[section.id];
  const charCount = section.raw_content.length;

  return (
    <div className="flex flex-col gap-2 h-full">
      {/* Hint */}
      {hint && (
        <p className="text-xs text-muted-foreground/70 leading-relaxed px-1">
          {hint}
        </p>
      )}

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        className="section-editor flex-1 min-h-[120px]"
        value={section.raw_content}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        placeholder={`Enter ${section.title} content in markdown...`}
      />

      {/* Footer */}
      <div className="flex justify-end px-1">
        <span className="text-xs text-muted-foreground/40">
          {charCount.toLocaleString()} chars
        </span>
      </div>
    </div>
  );
}
