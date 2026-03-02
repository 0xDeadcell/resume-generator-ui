/**
 * FormattingPanel.tsx
 * Granular formatting controls matching Word's paragraph dialog:
 * line spacing, paragraph spacing before/after, indents — per section.
 */

import { FormattingOverrides, Section, SectionOverride, SpacingOverride } from "@/lib/resumeData";
import { ChevronDown, ChevronRight, RotateCcw } from "lucide-react";
import { useState } from "react";

const FONT_FAMILIES = [
  "Calibri", "Arial", "Times New Roman", "Georgia", "Garamond",
  "Cambria", "Helvetica", "Verdana", "Trebuchet MS", "Palatino Linotype",
];

const LINE_RULES = [
  { value: "auto",    label: "Multiple (auto)" },
  { value: "exact",   label: "Exactly" },
  { value: "atLeast", label: "At Least" },
];

const DEFAULT_OVERRIDES: FormattingOverrides = {
  margin_top: 0.5625, margin_bottom: 0.5, margin_left: 0.5, margin_right: 0.5,
  border_sz: 24, border_space: 24,
  name_font_name: "Calibri", name_font_size: 22,
  name_line_rule: "exact", name_line_cm: 0.4,
  name_space_before_cm: 0, name_space_after_cm: 0,
  contact_font_size: 10,
  contact_line_rule: "atLeast", contact_line_cm: 0.65,
  contact_space_before_cm: 0, contact_space_after_cm: 0,
  heading_font_name: "Calibri", heading_font_size: 11, heading_fill: "e7e6e6",
  section_overrides: {},
};

interface Props {
  overrides: FormattingOverrides;
  sections: Section[];
  onChange: (overrides: FormattingOverrides) => void;
}

// ── Primitive controls ─────────────────────────────────────────────────────

function NumInput({ value, onChange, step = 0.05, min = 0, max = 10, unit = "" }: {
  value: number; onChange: (v: number) => void;
  step?: number; min?: number; max?: number; unit?: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <input
        type="number" value={value} step={step} min={min} max={max}
        onChange={e => { const v = parseFloat(e.target.value); if (!isNaN(v)) onChange(v); }}
        className="w-[60px] text-[11px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-primary/50 font-mono"
      />
      {unit && <span className="text-[10px] text-muted-foreground/40">{unit}</span>}
    </div>
  );
}

function Sel({ value, onChange, options }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="text-[11px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-primary/50 max-w-[130px]">
      {options.map(o => <option key={o.value} value={o.value} className="bg-[oklch(0.18_0.01_260)]">{o.label}</option>)}
    </select>
  );
}

function FontSel({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="flex-1 min-w-0 text-[11px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-primary/50">
      {FONT_FAMILIES.map(f => <option key={f} value={f} className="bg-[oklch(0.18_0.01_260)]">{f}</option>)}
    </select>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 py-[3px]">
      <span className="text-[10px] text-muted-foreground/60 shrink-0">{label}</span>
      <div className="flex items-center gap-1">{children}</div>
    </div>
  );
}

function Sep({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 mt-2.5 mb-0.5">
      <span className="text-[9px] text-muted-foreground/35 uppercase tracking-widest font-semibold whitespace-nowrap">{label}</span>
      <div className="flex-1 h-px bg-white/6" />
    </div>
  );
}

function Card({ title, children, defaultOpen = false }: {
  title: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-white/8 rounded-md overflow-hidden mb-1.5">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-medium text-foreground/80 hover:bg-white/4 transition-colors">
        <span>{title}</span>
        {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
      </button>
      {open && <div className="px-2.5 pb-2.5 pt-1 border-t border-white/6">{children}</div>}
    </div>
  );
}

// ── Spacing sub-panel (matches Word paragraph dialog) ─────────────────────

function SpacingBlock({ label, sp, onChange, showIndent = false }: {
  label: string; sp: SpacingOverride; onChange: (s: SpacingOverride) => void; showIndent?: boolean;
}) {
  const s = (k: keyof SpacingOverride, v: any) => onChange({ ...sp, [k]: v });
  return (
    <div>
      {label && <Sep label={label} />}
      <Row label="Line spacing">
        <Sel value={sp.line_rule ?? "auto"} onChange={v => s("line_rule", v)} options={LINE_RULES} />
      </Row>
      {(sp.line_rule === "exact" || sp.line_rule === "atLeast") && (
        <Row label="Line value (cm)">
          <NumInput value={sp.line_cm ?? 0} onChange={v => s("line_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
      )}
      <Row label="Before (cm)">
        <NumInput value={sp.space_before_cm ?? 0} onChange={v => s("space_before_cm", v)} step={0.05} min={0} max={5} unit="cm" />
      </Row>
      <Row label="After (cm)">
        <NumInput value={sp.space_after_cm ?? 0} onChange={v => s("space_after_cm", v)} step={0.05} min={0} max={5} unit="cm" />
      </Row>
      {showIndent && (
        <>
          <Row label="Left indent (cm)">
            <NumInput value={sp.indent_left_cm ?? 0} onChange={v => s("indent_left_cm", v)} step={0.05} min={0} max={5} unit="cm" />
          </Row>
          <Row label="Right indent (cm)">
            <NumInput value={sp.indent_right_cm ?? 0} onChange={v => s("indent_right_cm", v)} step={0.05} min={0} max={5} unit="cm" />
          </Row>
          <Row label="Hanging (cm)">
            <NumInput value={sp.indent_hanging_cm ?? 0} onChange={v => s("indent_hanging_cm", v)} step={0.05} min={0} max={5} unit="cm" />
          </Row>
        </>
      )}
    </div>
  );
}

// ── Per-section card ───────────────────────────────────────────────────────

function SectionCard({ section, ov, onChange }: {
  section: Section; ov: SectionOverride; onChange: (o: SectionOverride) => void;
}) {
  const s = (k: keyof SectionOverride, v: any) => onChange({ ...ov, [k]: v });
  const hasCustom = !!(ov.font_name || ov.font_size || ov.heading_font_name || ov.heading_font_size || ov.heading_fill || ov.body_spacing || ov.bullet_spacing || ov.heading_spacing);

  return (
    <Card title={
      <span className="flex items-center gap-1.5">
        {section.title}
        {hasCustom && <span className="text-[9px] bg-primary/20 text-primary px-1 py-0.5 rounded-full">custom</span>}
      </span> as any
    }>
      <Sep label="Body Font" />
      <Row label="Family">
        <FontSel value={ov.font_name ?? "Calibri"} onChange={v => s("font_name", v)} />
      </Row>
      <Row label="Size (pt)">
        <NumInput value={ov.font_size ?? 9.5} onChange={v => s("font_size", v)} step={0.5} min={6} max={24} unit="pt" />
      </Row>

      <Sep label="Heading" />
      <Row label="Family">
        <FontSel value={ov.heading_font_name ?? "Calibri"} onChange={v => s("heading_font_name", v)} />
      </Row>
      <Row label="Size (pt)">
        <NumInput value={ov.heading_font_size ?? 11} onChange={v => s("heading_font_size", v)} step={0.5} min={6} max={24} unit="pt" />
      </Row>
      <Row label="Fill color">
        <div className="flex items-center gap-1">
          <input type="color" value={`#${ov.heading_fill ?? "e7e6e6"}`}
            onChange={e => s("heading_fill", e.target.value.replace("#", ""))}
            className="w-6 h-6 rounded border border-white/10 cursor-pointer bg-transparent" />
          <span className="text-[10px] font-mono text-muted-foreground/50">#{ov.heading_fill ?? "e7e6e6"}</span>
        </div>
      </Row>

      <SpacingBlock label="Heading Spacing" sp={ov.heading_spacing ?? {}} onChange={v => s("heading_spacing", v)} />
      <SpacingBlock label="Body Paragraph Spacing" sp={ov.body_spacing ?? {}} onChange={v => s("body_spacing", v)} showIndent />
      <SpacingBlock label="Bullet Spacing" sp={ov.bullet_spacing ?? {}} onChange={v => s("bullet_spacing", v)} showIndent />

      {hasCustom && (
        <button onClick={() => onChange({})}
          className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground/35 hover:text-destructive transition-colors">
          <RotateCcw size={9} /> Reset section
        </button>
      )}
    </Card>
  );
}

// ── Main ───────────────────────────────────────────────────────────────────

export default function FormattingPanel({ overrides, sections, onChange }: Props) {
  const set = (k: keyof FormattingOverrides, v: any) => onChange({ ...overrides, [k]: v });
  const setSO = (id: string, ov: SectionOverride) =>
    onChange({ ...overrides, section_overrides: { ...(overrides.section_overrides ?? {}), [id]: ov } });

  return (
    <div className="flex flex-col gap-0.5 text-foreground">

      {/* Page Size */}
      <Card title="Page Size" defaultOpen>
        <Row label="Size">
          <select
            value={overrides.page_size ?? "us_letter"}
            onChange={e => set("page_size", e.target.value)}
            className="flex-1 text-[11px] bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-primary/50">
            <option value="us_letter" className="bg-[oklch(0.18_0.01_260)]">US Letter (8.5 × 11 in)</option>
            <option value="a4" className="bg-[oklch(0.18_0.01_260)]">A4 (8.27 × 11.69 in)</option>
            <option value="legal" className="bg-[oklch(0.18_0.01_260)]">US Legal (8.5 × 14 in)</option>
            <option value="a5" className="bg-[oklch(0.18_0.01_260)]">A5 (5.83 × 8.27 in)</option>
            <option value="b5" className="bg-[oklch(0.18_0.01_260)]">B5 (6.93 × 9.84 in)</option>
            <option value="custom" className="bg-[oklch(0.18_0.01_260)]">Custom…</option>
          </select>
        </Row>
        {(overrides.page_size ?? "us_letter") === "custom" && (
          <>
            <Row label="Width (in)">
              <NumInput value={overrides.page_width_in ?? 8.5} onChange={v => set("page_width_in", v)} step={0.1} min={3} max={24} unit="in" />
            </Row>
            <Row label="Height (in)">
              <NumInput value={overrides.page_height_in ?? 11.0} onChange={v => set("page_height_in", v)} step={0.1} min={3} max={36} unit="in" />
            </Row>
          </>
        )}
      </Card>

      {/* Page Margins */}
      <Card title="Page Margins" defaultOpen>
        <Row label="Top (in)">    <NumInput value={overrides.margin_top    ?? 0.5} onChange={v => set("margin_top",    v)} step={0.05} min={0} max={3} unit="in" /></Row>
        <Row label="Bottom (in)"> <NumInput value={overrides.margin_bottom ?? 0.5} onChange={v => set("margin_bottom", v)} step={0.05} min={0} max={3} unit="in" /></Row>
        <Row label="Left (in)">   <NumInput value={overrides.margin_left   ?? 0.5} onChange={v => set("margin_left",   v)} step={0.05} min={0} max={3} unit="in" /></Row>
        <Row label="Right (in)">  <NumInput value={overrides.margin_right  ?? 0.5} onChange={v => set("margin_right",  v)} step={0.05} min={0} max={3} unit="in" /></Row>
      </Card>

      {/* Page Border */}
      <Card title="Page Border">
        <Row label="Thickness (0 = off)">
          <NumInput value={overrides.border_sz ?? 24} onChange={v => set("border_sz", v)} step={2} min={0} max={96} />
        </Row>
        <Row label="Space from edge">
          <NumInput value={overrides.border_space ?? 24} onChange={v => set("border_space", v)} step={2} min={0} max={96} />
        </Row>
      </Card>

      {/* Name */}
      <Card title="Name">
        <Row label="Font family">
          <FontSel value={overrides.name_font_name ?? "Calibri"} onChange={v => set("name_font_name", v)} />
        </Row>
        <Row label="Font size (pt)">
          <NumInput value={overrides.name_font_size ?? 22} onChange={v => set("name_font_size", v)} step={0.5} min={8} max={48} unit="pt" />
        </Row>
        <Sep label="Paragraph Spacing" />
        <Row label="Line rule">
          <Sel value={overrides.name_line_rule ?? "exact"} onChange={v => set("name_line_rule", v)} options={LINE_RULES} />
        </Row>
        <Row label="Line (cm)">
          <NumInput value={overrides.name_line_cm ?? 0.4} onChange={v => set("name_line_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
        <Row label="Before (cm)">
          <NumInput value={overrides.name_space_before_cm ?? 0} onChange={v => set("name_space_before_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
        <Row label="After (cm)">
          <NumInput value={overrides.name_space_after_cm ?? 0} onChange={v => set("name_space_after_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
      </Card>

      {/* Contact Line */}
      <Card title="Contact Line">
        <Row label="Font size (pt)">
          <NumInput value={overrides.contact_font_size ?? 10} onChange={v => set("contact_font_size", v)} step={0.5} min={6} max={24} unit="pt" />
        </Row>
        <Sep label="Paragraph Spacing" />
        <Row label="Line rule">
          <Sel value={overrides.contact_line_rule ?? "atLeast"} onChange={v => set("contact_line_rule", v)} options={LINE_RULES} />
        </Row>
        <Row label="Line (cm)">
          <NumInput value={overrides.contact_line_cm ?? 0.65} onChange={v => set("contact_line_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
        <Row label="Before (cm)">
          <NumInput value={overrides.contact_space_before_cm ?? 0} onChange={v => set("contact_space_before_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
        <Row label="After (cm)">
          <NumInput value={overrides.contact_space_after_cm ?? 0} onChange={v => set("contact_space_after_cm", v)} step={0.05} min={0} max={5} unit="cm" />
        </Row>
      </Card>

      {/* Global Section Headings */}
      <Card title="Section Headings (Global)">
        <Row label="Font family">
          <FontSel value={overrides.heading_font_name ?? "Calibri"} onChange={v => set("heading_font_name", v)} />
        </Row>
        <Row label="Font size (pt)">
          <NumInput value={overrides.heading_font_size ?? 11} onChange={v => set("heading_font_size", v)} step={0.5} min={6} max={24} unit="pt" />
        </Row>
        <Row label="Fill color">
          <div className="flex items-center gap-1">
            <input type="color" value={`#${overrides.heading_fill ?? "e7e6e6"}`}
              onChange={e => set("heading_fill", e.target.value.replace("#", ""))}
              className="w-6 h-6 rounded border border-white/10 cursor-pointer bg-transparent" />
            <span className="text-[10px] font-mono text-muted-foreground/50">#{overrides.heading_fill ?? "e7e6e6"}</span>
          </div>
        </Row>
      </Card>

      {/* Per-Section Overrides */}
      <div className="flex items-center gap-2 mt-3 mb-1">
        <span className="text-[9px] text-muted-foreground/35 uppercase tracking-widest font-semibold whitespace-nowrap">Per-Section Overrides</span>
        <div className="flex-1 h-px bg-white/6" />
      </div>
      <p className="text-[10px] text-muted-foreground/40 mb-1.5 px-0.5 leading-relaxed">
        Expand any section to override its font, spacing, and indents individually.
      </p>
      {sections.map(s => (
        <SectionCard
          key={s.id} section={s}
          ov={(overrides.section_overrides ?? {})[s.id] ?? {}}
          onChange={ov => setSO(s.id, ov)}
        />
      ))}

      <button onClick={() => { if (confirm("Reset all formatting to template defaults?")) onChange({ ...DEFAULT_OVERRIDES }); }}
        className="mt-3 flex items-center gap-1.5 text-[10px] text-muted-foreground/35 hover:text-muted-foreground transition-colors self-start">
        <RotateCcw size={10} /> Reset all formatting
      </button>
    </div>
  );
}
