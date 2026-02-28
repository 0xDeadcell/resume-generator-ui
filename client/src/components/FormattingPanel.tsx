// FormattingPanel.tsx
// Controls for page margins, page border, global fonts, and per-section font overrides.
// Executive Suite design — dark glass morphism panels.

import { FormattingOverrides, Section, SectionOverride } from "@/lib/resumeData";
import { RotateCcw } from "lucide-react";
import { useState } from "react";

const FONT_FAMILIES = [
  "Calibri",
  "Arial",
  "Times New Roman",
  "Georgia",
  "Garamond",
  "Cambria",
  "Helvetica",
  "Verdana",
  "Trebuchet MS",
  "Palatino Linotype",
];

const DEFAULT_OVERRIDES: FormattingOverrides = {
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

interface Props {
  overrides: FormattingOverrides;
  sections: Section[];
  onChange: (overrides: FormattingOverrides) => void;
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider">
      {children}
    </span>
  );
}

function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  unit,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  unit?: string;
}) {
  return (
    <div className="flex items-center gap-1">
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          if (!isNaN(v)) onChange(Math.min(max, Math.max(min, v)));
        }}
        className="w-16 text-xs bg-white/5 border border-white/10 rounded px-2 py-1 text-foreground focus:outline-none focus:border-primary/50 font-mono"
      />
      {unit && <span className="text-[10px] text-muted-foreground/50">{unit}</span>}
    </div>
  );
}

function FontSelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="flex-1 text-xs bg-white/5 border border-white/10 rounded px-2 py-1 text-foreground focus:outline-none focus:border-primary/50 min-w-0"
    >
      {FONT_FAMILIES.map((f) => (
        <option key={f} value={f} className="bg-[oklch(0.18_0.01_260)] text-foreground">
          {f}
        </option>
      ))}
    </select>
  );
}

function SectionRow({
  section,
  override,
  onChange,
}: {
  section: Section;
  override: SectionOverride;
  onChange: (o: SectionOverride) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasOverride =
    override.font_name ||
    override.font_size ||
    override.heading_font_name ||
    override.heading_font_size ||
    override.heading_fill;

  return (
    <div className="border border-white/8 rounded-md overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-white/4 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-medium text-foreground truncate">{section.title}</span>
          {hasOverride && (
            <span className="text-[9px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full font-medium flex-shrink-0">
              custom
            </span>
          )}
        </div>
        <span className="text-muted-foreground/40 text-xs ml-2">{expanded ? "▲" : "▼"}</span>
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1 flex flex-col gap-2.5 border-t border-white/6 bg-white/2">
          {/* Body font */}
          <div className="flex flex-col gap-1">
            <Label>Body Font</Label>
            <div className="flex items-center gap-2">
              <FontSelect
                value={override.font_name ?? "Calibri"}
                onChange={(v) => onChange({ ...override, font_name: v })}
              />
              <NumberInput
                value={override.font_size ?? 9.5}
                onChange={(v) => onChange({ ...override, font_size: v })}
                min={6}
                max={24}
                step={0.5}
                unit="pt"
              />
            </div>
          </div>

          {/* Heading font */}
          <div className="flex flex-col gap-1">
            <Label>Heading Font</Label>
            <div className="flex items-center gap-2">
              <FontSelect
                value={override.heading_font_name ?? "Calibri"}
                onChange={(v) => onChange({ ...override, heading_font_name: v })}
              />
              <NumberInput
                value={override.heading_font_size ?? 11}
                onChange={(v) => onChange({ ...override, heading_font_size: v })}
                min={6}
                max={24}
                step={0.5}
                unit="pt"
              />
            </div>
          </div>

          {/* Heading fill */}
          <div className="flex flex-col gap-1">
            <Label>Heading Fill Color</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={`#${override.heading_fill ?? "e7e6e6"}`}
                onChange={(e) =>
                  onChange({ ...override, heading_fill: e.target.value.replace("#", "") })
                }
                className="w-8 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
              />
              <span className="text-xs text-muted-foreground/50 font-mono">
                #{override.heading_fill ?? "e7e6e6"}
              </span>
              <button
                onClick={() => {
                  const { font_name, font_size, heading_font_name, heading_font_size, heading_fill, ...rest } = override;
                  onChange(rest);
                }}
                className="ml-auto text-[10px] text-muted-foreground/40 hover:text-destructive transition-colors"
                title="Clear section overrides"
              >
                clear
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function FormattingPanel({ overrides, sections, onChange }: Props) {
  const set = (key: keyof FormattingOverrides, value: unknown) =>
    onChange({ ...overrides, [key]: value });

  const setSectionOverride = (sectionId: string, override: SectionOverride) => {
    onChange({
      ...overrides,
      section_overrides: {
        ...(overrides.section_overrides ?? {}),
        [sectionId]: override,
      },
    });
  };

  const handleReset = () => {
    if (confirm("Reset all formatting to template defaults?")) {
      onChange({ ...DEFAULT_OVERRIDES });
    }
  };

  return (
    <div className="flex flex-col gap-4">

      {/* ── Page Margins ─────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label>Page Margins</Label>
          <button
            onClick={handleReset}
            className="flex items-center gap-1 text-[10px] text-muted-foreground/40 hover:text-muted-foreground transition-colors"
            title="Reset all to defaults"
          >
            <RotateCcw size={9} />
            reset all
          </button>
        </div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {(["top", "bottom", "left", "right"] as const).map((side) => {
            const key = `margin_${side}` as keyof FormattingOverrides;
            return (
              <div key={side} className="flex flex-col gap-0.5">
                <span className="text-[10px] text-muted-foreground/50 capitalize">{side}</span>
                <NumberInput
                  value={(overrides[key] as number) ?? 0.5}
                  onChange={(v) => set(key, v)}
                  min={0}
                  max={2}
                  step={0.05}
                  unit="in"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Page Border ──────────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label>Page Border</Label>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Thickness (0 = none)</span>
            <NumberInput
              value={overrides.border_sz ?? 24}
              onChange={(v) => set("border_sz", v)}
              min={0}
              max={72}
              step={2}
              unit="½pt"
            />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Space from edge</span>
            <NumberInput
              value={overrides.border_space ?? 24}
              onChange={(v) => set("border_space", v)}
              min={0}
              max={60}
              step={2}
              unit="pt"
            />
          </div>
        </div>
      </div>

      {/* ── Name & Contact ───────────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label>Name & Contact</Label>
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Name font</span>
            <div className="flex items-center gap-2">
              <FontSelect
                value={overrides.name_font_name ?? "Calibri"}
                onChange={(v) => set("name_font_name", v)}
              />
              <NumberInput
                value={overrides.name_font_size ?? 22}
                onChange={(v) => set("name_font_size", v)}
                min={10}
                max={48}
                step={0.5}
                unit="pt"
              />
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Contact font size</span>
            <NumberInput
              value={overrides.contact_font_size ?? 10}
              onChange={(v) => set("contact_font_size", v)}
              min={6}
              max={16}
              step={0.5}
              unit="pt"
            />
          </div>
        </div>
      </div>

      {/* ── Global Section Headings ───────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label>Global Section Headings</Label>
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Heading font</span>
            <div className="flex items-center gap-2">
              <FontSelect
                value={overrides.heading_font_name ?? "Calibri"}
                onChange={(v) => set("heading_font_name", v)}
              />
              <NumberInput
                value={overrides.heading_font_size ?? 11}
                onChange={(v) => set("heading_font_size", v)}
                min={6}
                max={24}
                step={0.5}
                unit="pt"
              />
            </div>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] text-muted-foreground/50">Heading fill color</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={`#${overrides.heading_fill ?? "e7e6e6"}`}
                onChange={(e) => set("heading_fill", e.target.value.replace("#", ""))}
                className="w-8 h-7 rounded border border-white/10 bg-transparent cursor-pointer"
              />
              <span className="text-xs text-muted-foreground/50 font-mono">
                #{overrides.heading_fill ?? "e7e6e6"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Per-Section Overrides ─────────────────────────────────────── */}
      <div className="flex flex-col gap-2">
        <Label>Per-Section Overrides</Label>
        <p className="text-[10px] text-muted-foreground/50 leading-relaxed">
          Override font and heading style for individual sections.
        </p>
        <div className="flex flex-col gap-1.5">
          {sections.map((s) => (
            <SectionRow
              key={s.id}
              section={s}
              override={(overrides.section_overrides ?? {})[s.id] ?? {}}
              onChange={(o) => setSectionOverride(s.id, o)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
