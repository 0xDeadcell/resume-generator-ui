// ResumePreview.tsx
// Renders a pixel-accurate HTML preview of the resume matching the Classic DOCX template.
// Design: Times New Roman, small-caps headings, page border, justified text.

import { Contact, Section } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  sections: Section[];
}

// ── Inline bold parser ─────────────────────────────────────────────────────
function parseBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

// ── Section renderers ──────────────────────────────────────────────────────
function ProfileSection({ raw }: { raw: string }) {
  return (
    <div className="resume-section-body">
      <p>{parseBold(raw)}</p>
    </div>
  );
}

function TechnicalSkillsSection({ raw }: { raw: string }) {
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  return (
    <div className="resume-section-body">
      {lines.map((line, i) => {
        const clean = line.startsWith("- ") ? line.slice(2) : line;
        return <p key={i} className="skills-line">{parseBold(clean)}</p>;
      })}
    </div>
  );
}

interface WorkEntry {
  header: string;
  dates: string;
  bullets: string[];
}

function parseWorkEntries(raw: string): WorkEntry[] {
  const entries: WorkEntry[] = [];
  let current: WorkEntry | null = null;

  for (const rawLine of raw.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    const titleMatch = line.match(/^\*\*(.+?)\*\*\s*$/);
    const dateMatch = line.match(/^\*(.+?)\*\s*$/);
    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);

    if (titleMatch) {
      if (current) entries.push(current);
      current = { header: titleMatch[1], dates: "", bullets: [] };
    } else if (dateMatch && current && !current.dates) {
      current.dates = dateMatch[1];
    } else if (bulletMatch && current) {
      current.bullets.push(bulletMatch[1]);
    } else if (current && !dateMatch) {
      if (current.bullets.length) {
        current.bullets[current.bullets.length - 1] += " " + line;
      }
    }
  }
  if (current) entries.push(current);
  return entries;
}

function WorkHistorySection({ raw }: { raw: string }) {
  const entries = parseWorkEntries(raw);
  return (
    <div className="resume-section-body">
      {entries.map((entry, i) => (
        <div key={i} className="work-entry">
          <div className="work-header">
            <span className="work-title">{parseBold(entry.header)}</span>
            <span className="work-dates">{entry.dates}</span>
          </div>
          {entry.bullets.length > 0 && (
            <ul className="work-bullets">
              {entry.bullets.map((b, j) => (
                <li key={j}>{parseBold(b)}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

function EducationSection({ raw }: { raw: string }) {
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  return (
    <div className="resume-section-body">
      {lines.map((line, i) => (
        <p key={i} className="education-line">{parseBold(line)}</p>
      ))}
    </div>
  );
}

function ProfessionalDevelopmentSection({ raw }: { raw: string }) {
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  const items = lines.map(l => (l.startsWith("- ") ? l.slice(2) : l));
  const mid = Math.ceil(items.length / 2);
  const left = items.slice(0, mid);
  const right = items.slice(mid);
  const maxRows = Math.max(left.length, right.length);

  return (
    <div className="resume-section-body">
      <div className="prodev-grid">
        {Array.from({ length: maxRows }).map((_, i) => (
          <>
            <div key={`l-${i}`} className="prodev-item">
              {i < left.length ? parseBold(left[i]) : null}
            </div>
            <div key={`r-${i}`} className="prodev-item">
              {i < right.length ? parseBold(right[i]) : null}
            </div>
          </>
        ))}
      </div>
    </div>
  );
}

function GenericSection({ raw }: { raw: string }) {
  const lines = raw.split("\n").map(l => l.trim()).filter(Boolean);
  return (
    <div className="resume-section-body">
      {lines.map((line, i) => {
        const clean = line.startsWith("- ") || line.startsWith("* ") ? line.slice(2) : line;
        return <p key={i}>{parseBold(clean)}</p>;
      })}
    </div>
  );
}

const RENDERERS: Record<string, React.ComponentType<{ raw: string }>> = {
  profile: ProfileSection,
  technical_skills: TechnicalSkillsSection,
  work_history: WorkHistorySection,
  education: EducationSection,
  professional_development: ProfessionalDevelopmentSection,
};

// ── Main component ─────────────────────────────────────────────────────────
export default function ResumePreview({ contact, sections }: Props) {
  const contactParts = [
    contact.location,
    contact.phone,
    contact.email,
    contact.linkedin ? `LinkedIn: ${contact.linkedin}` : "",
  ].filter(Boolean);

  return (
    <div className="resume-doc">
      {/* Name */}
      <div className="resume-name">{contact.name.toUpperCase()}</div>

      {/* Contact line */}
      <div className="resume-contact">
        {contactParts.join(" │ ")}
      </div>

      {/* Sections */}
      {sections.map((sec) => {
        const Renderer = RENDERERS[sec.id] || GenericSection;
        return (
          <div key={sec.id} className="resume-section">
            <div className="resume-section-heading">{sec.title.toUpperCase()}</div>
            <Renderer raw={sec.raw_content} />
          </div>
        );
      })}
    </div>
  );
}
