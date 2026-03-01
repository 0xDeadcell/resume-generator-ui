/**
 * SortableSectionList.tsx
 * Drag-and-drop section reordering with inline title editing, delete toggle, and version management.
 */

import { Section, SectionVersion } from "@/lib/resumeData";
import {
  DndContext, DragEndEvent, DragOverlay, DragStartEvent,
  KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, ChevronDown, Clock, GripVertical, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";

const SECTION_ICONS: Record<string, string> = {
  profile: "👤", technical_skills: "⚙️", work_history: "💼",
  education: "🎓", professional_development: "🏅",
};

interface Props {
  sections: Section[];
  activeSectionId: string | null;
  onSectionsChange: (sections: Section[]) => void;
  onSectionClick: (id: string) => void;
  versions: SectionVersion[];
  onSaveVersion: (sectionId: string, label: string) => void;
  onLoadVersion: (version: SectionVersion) => void;
  onDeleteVersion: (versionId: string) => void;
  currentTemplateId: string;
  currentTemplateLabel: string;
}

function SortableItem({
  section, isActive, onClick, onTitleChange, onToggleDelete,
  versions, onSaveVersion, onLoadVersion, onDeleteVersion,
  currentTemplateId, currentTemplateLabel,
}: {
  section: Section; isActive: boolean; onClick: () => void;
  onTitleChange: (id: string, title: string) => void;
  onToggleDelete: (id: string) => void;
  versions: SectionVersion[];
  onSaveVersion: (sectionId: string, label: string) => void;
  onLoadVersion: (version: SectionVersion) => void;
  onDeleteVersion: (versionId: string) => void;
  currentTemplateId: string;
  currentTemplateLabel: string;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: section.id });

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(section.title);
  const [showVersions, setShowVersions] = useState(false);
  const [savingLabel, setSavingLabel] = useState("");
  const [showSaveInput, setShowSaveInput] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const saveInputRef = useRef<HTMLInputElement>(null);

  const isDeleted = !!(section as any)._deleted;

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : undefined,
  };

  const startEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDraft(section.title);
    setEditing(true);
    setTimeout(() => inputRef.current?.select(), 30);
  };

  const commitEdit = () => {
    const t = draft.trim();
    if (t) onTitleChange(section.id, t);
    setEditing(false);
  };

  const sectionVersions = versions.filter(v => v.section_id === section.id);

  const handleSaveVersion = () => {
    const label = savingLabel.trim() || `Version ${sectionVersions.length + 1}`;
    onSaveVersion(section.id, label);
    setSavingLabel("");
    setShowSaveInput(false);
  };

  return (
    <div ref={setNodeRef} style={style} className="mb-0.5">
      <div
        onClick={() => !editing && onClick()}
        className={`
          group flex items-center gap-1.5 rounded-md px-2 py-1.5 cursor-pointer select-none
          transition-colors duration-100
          ${isActive ? "bg-primary/15 border border-primary/30" : "hover:bg-white/5 border border-transparent"}
          ${isDeleted ? "opacity-40" : ""}
        `}
      >
        {/* Drag handle */}
        <button {...attributes} {...listeners}
          className="text-muted-foreground/30 hover:text-muted-foreground/60 transition-colors cursor-grab active:cursor-grabbing flex-shrink-0 touch-none"
          onClick={e => e.stopPropagation()}>
          <GripVertical size={13} />
        </button>

        <span className="text-sm flex-shrink-0">{SECTION_ICONS[section.id] ?? "📄"}</span>

        {editing ? (
          <input ref={inputRef} value={draft} onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") { setDraft(section.title); setEditing(false); } }}
            onBlur={commitEdit} onClick={e => e.stopPropagation()}
            className="flex-1 min-w-0 text-xs bg-background/70 border border-primary/40 rounded px-1.5 py-0.5 text-foreground focus:outline-none"
            autoFocus />
        ) : (
          <span className={`flex-1 min-w-0 text-xs font-medium truncate ${isDeleted ? "line-through text-muted-foreground/40" : "text-foreground"}`}>
            {section.title}
          </span>
        )}

        {/* Action buttons */}
        {editing ? (
          <div className="flex items-center gap-0.5 flex-shrink-0">
            <button onClick={e => { e.stopPropagation(); commitEdit(); }} className="p-0.5 text-green-400 hover:text-green-300 transition-colors" title="Save">
              <Check size={11} />
            </button>
            <button onClick={e => { e.stopPropagation(); setDraft(section.title); setEditing(false); }} className="p-0.5 text-muted-foreground/50 hover:text-muted-foreground transition-colors" title="Cancel">
              <X size={11} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-0.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            {sectionVersions.length > 0 && (
              <button onClick={e => { e.stopPropagation(); setShowVersions(!showVersions); }}
                className="p-0.5 text-muted-foreground/40 hover:text-primary transition-colors relative" title="Versions">
                <Clock size={10} />
                <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-primary/80 rounded-full text-[7px] text-white flex items-center justify-center font-bold">
                  {sectionVersions.length}
                </span>
              </button>
            )}
            <button onClick={startEdit} className="p-0.5 text-muted-foreground/40 hover:text-primary transition-colors" title="Edit title">
              <Pencil size={10} />
            </button>
            <button onClick={e => { e.stopPropagation(); onToggleDelete(section.id); }}
              className={`p-0.5 transition-colors ${isDeleted ? "text-green-400 hover:text-green-300" : "text-muted-foreground/40 hover:text-destructive"}`}
              title={isDeleted ? "Restore section" : "Remove section (not permanent)"}>
              {isDeleted ? <Check size={10} /> : <Trash2 size={10} />}
            </button>
          </div>
        )}

        {!editing && (
          <button onClick={e => { e.stopPropagation(); setShowVersions(!showVersions); setShowSaveInput(false); }}
            className={`p-0.5 flex-shrink-0 transition-colors ${showVersions ? "text-primary" : "text-muted-foreground/20 hover:text-muted-foreground/50"}`}
            title="Manage versions">
            <ChevronDown size={10} className={`transition-transform ${showVersions ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      {/* Versions panel */}
      {showVersions && (
        <div className="ml-5 mr-1 mb-1 border border-white/8 rounded-md overflow-hidden bg-white/2">
          <div className="px-2 py-1.5 border-b border-white/6 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground/50 font-medium">Saved versions</span>
            <button onClick={() => { setShowSaveInput(!showSaveInput); setTimeout(() => saveInputRef.current?.focus(), 30); }}
              className="flex items-center gap-0.5 text-[10px] text-primary/70 hover:text-primary transition-colors">
              <Plus size={9} /> Save current
            </button>
          </div>

          {showSaveInput && (
            <div className="flex items-center gap-1 px-2 py-1.5 border-b border-white/6">
              <input ref={saveInputRef} value={savingLabel} onChange={e => setSavingLabel(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSaveVersion(); if (e.key === "Escape") setShowSaveInput(false); }}
                placeholder="Version label…"
                className="flex-1 min-w-0 text-[11px] bg-background/50 border border-white/10 rounded px-1.5 py-0.5 text-foreground focus:outline-none focus:border-primary/50" />
              <button onClick={handleSaveVersion} className="p-0.5 text-green-400 hover:text-green-300 transition-colors"><Check size={11} /></button>
              <button onClick={() => setShowSaveInput(false)} className="p-0.5 text-muted-foreground/40 hover:text-muted-foreground transition-colors"><X size={11} /></button>
            </div>
          )}

          {sectionVersions.length === 0 ? (
            <div className="px-2 py-2 text-[10px] text-muted-foreground/30 text-center">No saved versions yet</div>
          ) : (
            <div className="flex flex-col">
              {sectionVersions.map(v => (
                <div key={v.id}
                  className="group/v flex items-center gap-1.5 px-2 py-1.5 hover:bg-white/4 transition-colors border-b border-white/4 last:border-0">
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-foreground/80 truncate">{v.label}</div>
                    <div className="text-[9px] text-muted-foreground/30 truncate"
                      title={`Saved under template: ${v.template_label}`}>
                      {new Date(v.saved_at).toLocaleDateString()} · {v.template_label}
                    </div>
                  </div>
                  <button onClick={() => onLoadVersion(v)}
                    className="opacity-0 group-hover/v:opacity-100 text-[10px] text-primary/70 hover:text-primary transition-all px-1.5 py-0.5 rounded border border-primary/20 hover:border-primary/50"
                    title="Load this version">
                    Load
                  </button>
                  <button onClick={() => onDeleteVersion(v.id)}
                    className="opacity-0 group-hover/v:opacity-100 p-0.5 text-muted-foreground/30 hover:text-destructive transition-all"
                    title="Delete version">
                    <X size={9} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function DragOverlayItem({ section }: { section: Section }) {
  return (
    <div className="flex items-center gap-2 px-2 py-1.5 rounded-md bg-card border border-primary/40 shadow-2xl text-foreground">
      <GripVertical size={13} className="text-muted-foreground" />
      <span className="text-sm">{SECTION_ICONS[section.id] ?? "📄"}</span>
      <span className="text-xs font-medium">{section.title}</span>
    </div>
  );
}

export default function SortableSectionList({
  sections, activeSectionId, onSectionsChange, onSectionClick,
  versions, onSaveVersion, onLoadVersion, onDeleteVersion,
  currentTemplateId, currentTemplateLabel,
}: Props) {
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggingId(null);
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex(s => s.id === active.id);
      const newIndex = sections.findIndex(s => s.id === over.id);
      onSectionsChange(arrayMove(sections, oldIndex, newIndex));
    }
  };

  const handleTitleChange = (id: string, title: string) =>
    onSectionsChange(sections.map(s => s.id === id ? { ...s, title } : s));

  const handleToggleDelete = (id: string) =>
    onSectionsChange(sections.map(s => s.id === id ? { ...s, _deleted: !(s as any)._deleted } : s));

  const draggingSection = sections.find(s => s.id === draggingId);

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragStart={(e: DragStartEvent) => setDraggingId(e.active.id as string)}
      onDragEnd={handleDragEnd}>
      <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col">
          {sections.map(section => (
            <SortableItem
              key={section.id} section={section}
              isActive={activeSectionId === section.id}
              onClick={() => onSectionClick(section.id)}
              onTitleChange={handleTitleChange}
              onToggleDelete={handleToggleDelete}
              versions={versions}
              onSaveVersion={onSaveVersion}
              onLoadVersion={onLoadVersion}
              onDeleteVersion={onDeleteVersion}
              currentTemplateId={currentTemplateId}
              currentTemplateLabel={currentTemplateLabel}
            />
          ))}
        </div>
      </SortableContext>
      <DragOverlay>
        {draggingSection ? <DragOverlayItem section={draggingSection} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
