# Resume Generator UI — TODO

## Critical Fixes
- [x] Fix download endpoint (Failed to fetch) — move DOCX/PDF generation to /api/generate Express route
- [x] Fix live preview to reflect formatting overrides in real-time
- [x] Show page border in live preview (toggle on/off via border_sz=0)

## Formatting Controls
- [x] Add granular line spacing controls (Exactly / At Least / Multiple) per section
- [x] Add paragraph spacing before/after controls per section
- [x] Add left/right indent controls per section
- [x] Add subsection (bullet/body line) indent controls
- [x] Match exact spacing from original DOCX (name: 0.4cm Exactly, contact: 0.65cm At Least)
- [x] Fix Classic template backend spacing to match screenshots exactly

## Section Management
- [x] Add section title editing (inline rename)
- [x] Add section title deletion (non-permanent, can restore)
- [x] Add section version saving (global, with template tag on hover)
- [x] Add version dropdown per section to switch between saved versions

## Debug Tab
- [x] Add Debug tab showing live console output and API call logs

## App.tsx / Home.tsx
- [x] Resolve merge conflicts from web-db-user upgrade
- [x] Keep dark theme and existing layout
- [x] Wire DOCX/PDF generation through /api/generate instead of external Flask URL

## Tests
- [x] Vitest tests for Python DOCX generation (3 scenarios)
- [x] Vitest tests for resume data defaults and TEMPLATES
- [x] All 7 tests passing

## Export Fix & Template Accuracy (Round 2)
- [x] Diagnose and fix DOCX generation failure (server generate.ts)
- [x] Extract all metadata from original DOCX (margins, border, fonts, line rules, indents, spacing)
- [x] Rewrite Classic template to match original DOCX metadata exactly
- [x] Generate test DOCX and compare visually with original

## Bullet Formatting Fix (Round 3)
- [x] Replace manual bullet character with proper Word numbering definition
- [x] Create abstractNum with Symbol font U+00B7, left=709 twips, hanging=360 twips
- [x] Apply numPr to bullet paragraphs using OxmlElement
- [x] Add vitest test verifying numbering.xml contains Symbol font bullet definition
- [x] All 8 tests passing

## Visual Match Fixes (Round 4)
- [x] Add bottom border (sz=12, space=1) to section headings matching original style 915
- [x] Change bullet from Symbol U+00B7 (circle) to Wingdings \uf0a7 (filled square ▪) with left=720
- [x] Confirmed: Wingdings \uf0a7 matches 14/16 bullets in original DOCX (majority style)
- [x] Update vitest test to verify Wingdings bullet definition in numbering.xml
- [x] All 8 tests passing

## Preview vs DOCX Matching (Round 5)
- [x] Generate DOCX and render to image via LibreOffice for ground truth
- [x] Capture live preview screenshot
- [x] Identify all visual differences between preview and DOCX render
- [x] Fix HTML preview renderer: section heading bottom border, bullet indent (left=48px, hanging=24px), line height 1.08
- [x] All 8 tests passing
