// SortableSectionList.tsx
// Drag-and-drop section reordering using @dnd-kit with spring physics.

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useState } from "react";
import { Section } from "@/lib/resumeData";

// ── Section icons ──────────────────────────────────────────────────────────
const SECTION_ICONS: Record<string, string> = {
  profile: "👤",
  technical_skills: "⚙️",
  work_history: "💼",
  education: "🎓",
  professional_development: "🏅",
};

// ── Single sortable item ───────────────────────────────────────────────────
function SortableItem({
  section,
  isActive,
  onClick,
}: {
  section: Section;
  isActive: boolean;
  onClick: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onClick}
      className={`
        group flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer
        transition-all duration-150 select-none
        ${isActive
          ? "bg-primary/15 border border-primary/40 text-primary"
          : "hover:bg-white/5 border border-transparent text-muted-foreground hover:text-foreground"
        }
      `}
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        className="drag-handle text-muted-foreground/40 hover:text-muted-foreground transition-colors flex-shrink-0"
        onClick={(e) => e.stopPropagation()}
        aria-label="Drag to reorder"
      >
        <GripVertical size={14} />
      </button>

      {/* Icon */}
      <span className="text-sm flex-shrink-0">
        {SECTION_ICONS[section.id] ?? "📄"}
      </span>

      {/* Title */}
      <span className="text-sm font-medium truncate flex-1">{section.title}</span>

      {/* Active indicator */}
      {isActive && (
        <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
      )}
    </div>
  );
}

// ── Drag overlay item ──────────────────────────────────────────────────────
function DragOverlayItem({ section }: { section: Section }) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-md bg-card border border-primary/40 shadow-2xl text-foreground">
      <GripVertical size={14} className="text-muted-foreground" />
      <span className="text-sm">{SECTION_ICONS[section.id] ?? "📄"}</span>
      <span className="text-sm font-medium">{section.title}</span>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────
interface Props {
  sections: Section[];
  activeSectionId: string | null;
  onSectionsChange: (sections: Section[]) => void;
  onSectionClick: (id: string) => void;
}

export default function SortableSectionList({
  sections,
  activeSectionId,
  onSectionsChange,
  onSectionClick,
}: Props) {
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragStart(event: DragStartEvent) {
    setDraggingId(event.active.id as string);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setDraggingId(null);
    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex((s) => s.id === active.id);
      const newIndex = sections.findIndex((s) => s.id === over.id);
      onSectionsChange(arrayMove(sections, oldIndex, newIndex));
    }
  }

  const draggingSection = sections.find((s) => s.id === draggingId);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={sections.map((s) => s.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-0.5">
          {sections.map((section) => (
            <SortableItem
              key={section.id}
              section={section}
              isActive={activeSectionId === section.id}
              onClick={() => onSectionClick(section.id)}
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
