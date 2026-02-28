# Resume Generator UI — Design Brainstorm

## Approach A — "Terminal Craft" (Brutalist Monospace)
<response>
<text>
**Design Movement:** Neo-Brutalist Developer Tool
**Core Principles:** Raw utility, monospace typography, high contrast borders, zero decoration
**Color Philosophy:** Off-white (#F5F0E8) background, near-black (#111) text, electric amber (#F59E0B) accent — feels like a terminal but warm
**Layout Paradigm:** Three-column fixed layout: narrow icon rail | wide editor pane | document preview — no curves, hard edges
**Signature Elements:** Thick 2px black borders everywhere, monospace font for all text including UI labels, section tabs styled like file tabs in a code editor
**Interaction Philosophy:** Everything feels like editing code — sections are "files", reordering is "moving lines"
**Animation:** Instant, no easing — things snap into place
**Typography System:** JetBrains Mono for all UI + editor; Georgia for the resume preview itself
</text>
<probability>0.07</probability>
</response>

## Approach B — "Executive Suite" (Dark Premium)
<response>
<text>
**Design Movement:** High-end SaaS / Notion-meets-Linear dark theme
**Core Principles:** Deep navy/slate dark background, generous whitespace, subtle glass morphism, precise micro-interactions
**Color Philosophy:** Background oklch(0.13 0.02 260) — deep navy-slate. Accent: oklch(0.65 0.18 250) — cool periwinkle blue. Surface cards with subtle border glow. Conveys authority and precision — fitting for a cybersecurity professional's tool.
**Layout Paradigm:** Left sidebar (controls + section order) | Center editor (markdown textarea per section) | Right panel (live resume preview) — three-pane resizable layout
**Signature Elements:** Frosted glass cards for section items, subtle gradient borders on active states, animated drag handles with spring physics
**Interaction Philosophy:** Drag-and-drop feels tactile with spring animations; editor auto-saves; preview updates with a smooth fade
**Animation:** Spring physics on drag, 200ms ease-out on panel transitions, subtle shimmer on loading states
**Typography System:** Sora (700) for headings, Inter (400/500) for UI labels, Times New Roman in the resume preview to match the document
</text>
<probability>0.08</probability>
</response>

## Approach C — "Blueprint" (Technical Document Aesthetic)
<response>
<text>
**Design Movement:** Technical Blueprint / Engineering Document
**Core Principles:** Grid-ruled background, precise measurement-style UI, document-first layout, structured hierarchy
**Color Philosophy:** Warm white (#FAFAF8) with blueprint blue (#1E3A5F) accents and subtle grid lines — like a drafting table
**Layout Paradigm:** Full-width document editor on left (60%), live preview on right (40%) — the preview IS the resume, no separate panel
**Signature Elements:** Ruler-style section dividers, numbered section badges, grid-dot background on editor area
**Interaction Philosophy:** Sections feel like document blocks — click to expand/edit, drag to reorder with a "snap to grid" feel
**Animation:** Smooth 150ms slide animations, sections expand with accordion motion
**Typography System:** DM Serif Display for headings, DM Sans for body, Times New Roman in preview
</text>
<probability>0.06</probability>
</response>

---

## Selected: Approach B — "Executive Suite"
Dark premium three-pane layout. Fitting for a cybersecurity professional. Deep navy background, periwinkle accent, glass morphism cards, spring drag physics.
