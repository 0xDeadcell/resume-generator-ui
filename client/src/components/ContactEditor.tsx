// ContactEditor.tsx
// Inline form for editing contact info fields.

import { Contact } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  onChange: (contact: Contact) => void;
}

const FIELDS: { key: keyof Contact; label: string; placeholder: string }[] = [
  { key: "name", label: "Full Name", placeholder: "Matthew Wise" },
  { key: "location", label: "Location", placeholder: "Austin, TX" },
  { key: "phone", label: "Phone", placeholder: "(916) 792-2861" },
  { key: "email", label: "Email", placeholder: "you@example.com" },
  { key: "linkedin", label: "LinkedIn", placeholder: "Display Name" },
];

export default function ContactEditor({ contact, onChange }: Props) {
  function handleChange(key: keyof Contact, value: string) {
    onChange({ ...contact, [key]: value });
  }

  return (
    <div className="flex flex-col gap-3">
      {FIELDS.map(({ key, label, placeholder }) => (
        <div key={key} className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {label}
          </label>
          <input
            type="text"
            value={contact[key]}
            placeholder={placeholder}
            onChange={(e) => handleChange(key, e.target.value)}
            className="
              bg-white/5 border border-white/10 rounded-md px-3 py-2
              text-sm text-foreground placeholder:text-muted-foreground/50
              focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30
              transition-all duration-150
            "
          />
        </div>
      ))}
    </div>
  );
}
