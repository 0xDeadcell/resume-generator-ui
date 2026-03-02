// ContactEditor.tsx
// Editable contact info with support for:
//   - Editable field labels (e.g. "LinkedIn", "GitHub", "Portfolio")
//   - Editable values (full-width, stacked below label)
//   - Optional hyperlink URLs (renders as blue underlined link in DOCX)
//   - Add / remove / reorder fields via drag-and-drop

import { Contact, ContactField } from "@/lib/resumeData";
import { Button } from "@/components/ui/button";
import { GripVertical, Link, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";

interface Props {
  contact: Contact;
  onChange: (contact: Contact) => void;
}

const inputCls =
  "bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm text-foreground " +
  "placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 " +
  "focus:ring-1 focus:ring-primary/30 transition-all duration-150 w-full";

function FieldRow({
  field,
  index,
  total,
  onChange,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  field: ContactField;
  index: number;
  total: number;
  onChange: (f: ContactField) => void;
  onRemove: () => void;
  onDragStart: (i: number) => void;
  onDragOver: (e: React.DragEvent, i: number) => void;
  onDrop: (i: number) => void;
}) {
  const [showUrl, setShowUrl] = useState(!!field.url);

  return (
    <div
      className="group flex flex-col gap-2.5 p-3 rounded-lg bg-white/4 border border-white/8 hover:border-white/16 transition-all"
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => { e.preventDefault(); onDragOver(e, index); }}
      onDrop={() => onDrop(index)}
    >
      {/* Header row: drag handle + field number + actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <GripVertical
            size={14}
            className="text-muted-foreground/30 group-hover:text-muted-foreground/60 cursor-grab flex-shrink-0"
          />
          <span className="text-[10px] text-muted-foreground/40 font-mono">
            Field {index + 1}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {/* Link toggle */}
          <button
            onClick={() => setShowUrl((v) => !v)}
            className={`p-1.5 rounded-md transition-colors ${
              showUrl || field.url
                ? "text-blue-400 bg-blue-400/10 hover:bg-blue-400/20"
                : "text-muted-foreground/40 hover:text-muted-foreground hover:bg-white/5"
            }`}
            title={showUrl ? "Hide URL" : "Add hyperlink URL"}
          >
            <Link size={13} />
          </button>
          {/* Remove */}
          <button
            onClick={onRemove}
            disabled={total <= 1}
            className="p-1.5 rounded-md text-muted-foreground/40 hover:text-red-400 hover:bg-red-400/10 disabled:opacity-20 transition-colors"
            title="Remove field"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Label input — full width */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider">
          Label <span className="normal-case font-normal">(optional — shown before value)</span>
        </span>
        <input
          type="text"
          value={field.label}
          placeholder="e.g. LinkedIn, GitHub, Portfolio"
          onChange={(e) => onChange({ ...field, label: e.target.value })}
          className={inputCls}
          title="Field label shown before the value in the contact line"
        />
      </div>

      {/* Value input — full width */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wider">
          Value
        </span>
        <input
          type="text"
          value={field.value}
          placeholder="e.g. Austin, TX  |  (916) 555-1234  |  Matthew Wise"
          onChange={(e) => onChange({ ...field, value: e.target.value })}
          className={inputCls}
        />
      </div>

      {/* URL input — shown when link icon is toggled or URL already set */}
      {(showUrl || field.url) && (
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium text-blue-400/70 uppercase tracking-wider">
            Hyperlink URL <span className="normal-case font-normal text-muted-foreground/50">(value will appear blue &amp; underlined in DOCX)</span>
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="url"
              value={field.url}
              placeholder="https://linkedin.com/in/your-profile"
              onChange={(e) => onChange({ ...field, url: e.target.value })}
              className={`${inputCls} text-blue-300/80 border-blue-400/20 focus:border-blue-400/50`}
            />
            {field.url && (
              <button
                onClick={() => { onChange({ ...field, url: "" }); setShowUrl(false); }}
                className="p-1.5 text-muted-foreground/40 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors flex-shrink-0"
                title="Clear URL"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ContactEditor({ contact, onChange }: Props) {
  const dragIdx = useRef<number | null>(null);

  function handleNameChange(value: string) {
    onChange({ ...contact, name: value });
  }

  function handleFieldChange(index: number, field: ContactField) {
    const fields = [...(contact.fields ?? [])];
    fields[index] = field;
    onChange({ ...contact, fields });
  }

  function handleRemove(index: number) {
    const fields = (contact.fields ?? []).filter((_, i) => i !== index);
    onChange({ ...contact, fields });
  }

  function handleAdd() {
    const fields = [...(contact.fields ?? []), { label: "", value: "", url: "" }];
    onChange({ ...contact, fields });
  }

  function handleDragStart(i: number) {
    dragIdx.current = i;
  }

  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault();
  }

  function handleDrop(targetIdx: number) {
    if (dragIdx.current === null || dragIdx.current === targetIdx) return;
    const fields = [...(contact.fields ?? [])];
    const [moved] = fields.splice(dragIdx.current, 1);
    fields.splice(targetIdx, 0, moved);
    onChange({ ...contact, fields });
    dragIdx.current = null;
  }

  const fields = contact.fields ?? [];

  return (
    <div className="flex flex-col gap-4">
      {/* Name field */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
          Full Name
        </label>
        <input
          type="text"
          value={contact.name}
          placeholder="Your Name"
          onChange={(e) => handleNameChange(e.target.value)}
          className={inputCls}
        />
      </div>

      {/* Divider */}
      <div className="border-t border-white/8" />

      {/* Contact fields */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Contact Fields
          </label>
          <span className="text-[10px] text-muted-foreground/40">drag to reorder</span>
        </div>

        <div className="flex flex-col gap-3">
          {fields.map((field, idx) => (
            <FieldRow
              key={idx}
              field={field}
              index={idx}
              total={fields.length}
              onChange={(f) => handleFieldChange(idx, f)}
              onRemove={() => handleRemove(idx)}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            />
          ))}
        </div>

        <Button
          size="sm"
          variant="outline"
          className="mt-1 gap-2 text-xs h-8 border-dashed border-white/20 text-muted-foreground hover:text-foreground hover:border-white/40"
          onClick={handleAdd}
        >
          <Plus size={13} />
          Add field
        </Button>
      </div>
    </div>
  );
}
