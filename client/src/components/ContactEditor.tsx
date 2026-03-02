// ContactEditor.tsx
// Editable contact info with support for:
//   - Editable field labels (e.g. "LinkedIn", "GitHub", "Portfolio")
//   - Editable values
//   - Optional hyperlink URLs (renders as blue underlined link in DOCX)
//   - Add / remove / reorder fields

import { Contact, ContactField } from "@/lib/resumeData";
import { Button } from "@/components/ui/button";
import { GripVertical, Link, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";

interface Props {
  contact: Contact;
  onChange: (contact: Contact) => void;
}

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

  const inputCls =
    "bg-white/5 border border-white/10 rounded-md px-2.5 py-1.5 text-sm text-foreground " +
    "placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 " +
    "focus:ring-1 focus:ring-primary/30 transition-all duration-150 w-full";

  return (
    <div
      className="group flex flex-col gap-1.5 p-2.5 rounded-lg bg-white/3 border border-white/6 hover:border-white/12 transition-all"
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => { e.preventDefault(); onDragOver(e, index); }}
      onDrop={() => onDrop(index)}
    >
      {/* Row 1: drag handle + label + value + remove */}
      <div className="flex items-center gap-1.5">
        <GripVertical
          size={13}
          className="text-muted-foreground/30 group-hover:text-muted-foreground/60 cursor-grab flex-shrink-0 mt-0.5"
        />
        {/* Label (editable) */}
        <input
          type="text"
          value={field.label}
          placeholder="Label (optional)"
          onChange={(e) => onChange({ ...field, label: e.target.value })}
          className={`${inputCls} w-28 flex-shrink-0`}
          title="Field label (shown before value, e.g. 'LinkedIn')"
        />
        {/* Value */}
        <input
          type="text"
          value={field.value}
          placeholder="Value"
          onChange={(e) => onChange({ ...field, value: e.target.value })}
          className={inputCls}
        />
        {/* Link toggle */}
        <button
          onClick={() => setShowUrl((v) => !v)}
          className={`p-1 rounded transition-colors flex-shrink-0 ${
            showUrl || field.url
              ? "text-blue-400 hover:text-blue-300"
              : "text-muted-foreground/40 hover:text-muted-foreground"
          }`}
          title={showUrl ? "Hide URL" : "Add hyperlink URL"}
        >
          <Link size={13} />
        </button>
        {/* Remove */}
        <button
          onClick={onRemove}
          disabled={total <= 1}
          className="p-1 rounded text-muted-foreground/40 hover:text-red-400 disabled:opacity-20 transition-colors flex-shrink-0"
          title="Remove field"
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* Row 2: URL input (shown when toggled) */}
      {(showUrl || field.url) && (
        <div className="flex items-center gap-1.5 pl-5">
          <span className="text-[10px] text-blue-400/70 flex-shrink-0 w-28">URL</span>
          <div className="flex items-center gap-1 flex-1">
            <input
              type="url"
              value={field.url}
              placeholder="https://..."
              onChange={(e) => onChange({ ...field, url: e.target.value })}
              className={`${inputCls} text-blue-300/80`}
            />
            {field.url && (
              <button
                onClick={() => { onChange({ ...field, url: "" }); setShowUrl(false); }}
                className="p-1 text-muted-foreground/40 hover:text-red-400 transition-colors flex-shrink-0"
                title="Clear URL"
              >
                <X size={11} />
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

  const inputCls =
    "bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm text-foreground " +
    "placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary/50 " +
    "focus:ring-1 focus:ring-primary/30 transition-all duration-150 w-full";

  return (
    <div className="flex flex-col gap-3">
      {/* Name field */}
      <div className="flex flex-col gap-1">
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

      {/* Contact fields */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            Contact Fields
          </label>
          <span className="text-[10px] text-muted-foreground/50">drag to reorder</span>
        </div>
        <p className="text-[10px] text-muted-foreground/50 mb-1">
          Click <Link size={10} className="inline" /> to add a hyperlink URL — the value will appear blue &amp; underlined in the DOCX.
        </p>
        <div className="flex flex-col gap-2">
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
          className="mt-1 gap-1.5 text-xs h-7 border-dashed border-white/20 text-muted-foreground hover:text-foreground"
          onClick={handleAdd}
        >
          <Plus size={12} />
          Add field
        </Button>
      </div>
    </div>
  );
}
