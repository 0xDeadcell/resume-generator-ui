// SectionEditor.tsx
// Markdown textarea editor for a single resume section.
// Shows the section title, a formatting toolbar, and character count.

import { Section } from "@/lib/resumeData";
import { Bold, Italic, List, Minus } from "lucide-react";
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

/** Wrap selected text with a prefix/suffix marker, or unwrap if already wrapped. */
function wrapSelection(
  textarea: HTMLTextAreaElement,
  marker: string,
  onChange: (val: string) => void
) {
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  const selected = value.slice(start, end);

  // Check if already wrapped
  const before = value.slice(start - marker.length, start);
  const after = value.slice(end, end + marker.length);
  if (before === marker && after === marker) {
    // Unwrap
    const next =
      value.slice(0, start - marker.length) +
      selected +
      value.slice(end + marker.length);
    onChange(next);
    requestAnimationFrame(() => {
      textarea.selectionStart = start - marker.length;
      textarea.selectionEnd = end - marker.length;
      textarea.focus();
    });
    return;
  }

  // Wrap
  const next = value.slice(0, start) + marker + selected + marker + value.slice(end);
  onChange(next);
  requestAnimationFrame(() => {
    textarea.selectionStart = start + marker.length;
    textarea.selectionEnd = end + marker.length;
    textarea.focus();
  });
}

/** Prefix each selected line with a bullet "- " or remove it if already present. */
function toggleBulletLines(
  textarea: HTMLTextAreaElement,
  onChange: (val: string) => void
) {
  const { selectionStart: start, selectionEnd: end, value } = textarea;
  // Expand selection to full lines
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = value.indexOf("\n", end);
  const blockEnd = lineEnd === -1 ? value.length : lineEnd;
  const block = value.slice(lineStart, blockEnd);

  const lines = block.split("\n");
  const allBulleted = lines.every((l) => l.startsWith("- "));
  const newLines = allBulleted
    ? lines.map((l) => l.slice(2))
    : lines.map((l) => (l.startsWith("- ") ? l : "- " + l));
  const newBlock = newLines.join("\n");
  const next = value.slice(0, lineStart) + newBlock + value.slice(blockEnd);
  onChange(next);
  requestAnimationFrame(() => {
    textarea.selectionStart = lineStart;
    textarea.selectionEnd = lineStart + newBlock.length;
    textarea.focus();
  });
}

/** Insert a horizontal divider line "---" on a new line. */
function insertDivider(
  textarea: HTMLTextAreaElement,
  onChange: (val: string) => void
) {
  const { selectionStart: start, value } = textarea;
  const insert = "\n---\n";
  const next = value.slice(0, start) + insert + value.slice(start);
  onChange(next);
  requestAnimationFrame(() => {
    textarea.selectionStart = start + insert.length;
    textarea.selectionEnd = start + insert.length;
    textarea.focus();
  });
}

interface ToolbarButtonProps {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}

function ToolbarButton({ onClick, title, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        // Prevent textarea from losing focus
        e.preventDefault();
        onClick();
      }}
      title={title}
      className="flex items-center justify-center w-6 h-6 rounded text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors text-xs font-medium"
    >
      {children}
    </button>
  );
}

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

  const withTextarea = (fn: (ta: HTMLTextAreaElement) => void) => {
    if (textareaRef.current) fn(textareaRef.current);
  };

  return (
    <div className="flex flex-col gap-2 h-full">
      {/* Hint */}
      {hint && (
        <p className="text-xs text-muted-foreground/70 leading-relaxed px-1">
          {hint}
        </p>
      )}

      {/* Formatting Toolbar */}
      <div className="flex items-center gap-0.5 px-1 py-0.5 bg-white/4 rounded border border-white/8">
        <ToolbarButton
          title="Bold (wrap selection in **bold**)"
          onClick={() => withTextarea((ta) => wrapSelection(ta, "**", onChange))}
        >
          <Bold size={12} />
        </ToolbarButton>
        <ToolbarButton
          title="Italic (wrap selection in *italic*)"
          onClick={() => withTextarea((ta) => wrapSelection(ta, "*", onChange))}
        >
          <Italic size={12} />
        </ToolbarButton>
        <div className="w-px h-4 bg-white/10 mx-0.5" />
        <ToolbarButton
          title="Toggle bullet list (prefix lines with '- ')"
          onClick={() => withTextarea((ta) => toggleBulletLines(ta, onChange))}
        >
          <List size={12} />
        </ToolbarButton>
        <ToolbarButton
          title="Insert divider line (---)"
          onClick={() => withTextarea((ta) => insertDivider(ta, onChange))}
        >
          <Minus size={12} />
        </ToolbarButton>
        <div className="ml-auto text-[10px] text-muted-foreground/30 font-mono pr-1">
          Select text, then click
        </div>
      </div>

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
