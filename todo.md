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

## LibreOffice Server-Side Preview (Round 6)
- [x] Add /api/preview Express endpoint: accepts resume JSON, generates DOCX, renders to PNG via LibreOffice headless, returns image bytes
- [x] Add debounced preview refresh in frontend (600ms after last edit)
- [x] Replace HTML ResumePreview component with image-based preview that fetches from /api/preview
- [x] Add loading spinner while preview is rendering
- [x] Add page navigation for multi-page resumes (prev/next page buttons)
- [x] Add zoom controls (40%–125%) and refresh button in preview toolbar
- [x] Add LRU cache (max 20 entries) keyed by content hash for fast re-renders
- [x] Remove unused zoom state/functions from Home.tsx
- [x] Write vitest test for LibreOffice DOCX→PDF→PNG pipeline
- [x] All 9 tests passing

## Round 7: Exact Formatting Match + Instant Preview + Hyperlinks + Template System
- [x] Analyze reference PDF to extract exact formatting values (margin_top=0.5625in, body 9.5pt, tech skills 9pt, profile after=6pt)
- [x] Fix default formatting to match reference exactly
- [x] Remove preview debounce for instant refresh on every change
- [x] Add ContactField type with label/value/url; rewrite ContactEditor with editable labels, values, URLs, add/remove/reorder
- [x] Support hyperlinks in DOCX contact line (LinkedIn and email verified in generated DOCX)
- [x] Add /api/templates GET/POST/DELETE endpoints
- [x] Add template save/create UI in ExportPanel with hard-update option (writes Python file to repo)
- [x] All 9 tests passing

## Round 8: Contact Editor Fix + Calibri Default + DOCX Comparison
- [x] Fix ContactEditor layout: stacked label → value → URL vertically, full-width inputs, larger cards, drag-to-reorder
- [x] Calibri confirmed as only font in both generated and reference DOCX
- [x] Fixed name line spacing: exact 226 twips (was 225 due to cm→pt rounding)
- [x] Fixed contact line spacing: atLeast 368 twips (was 367 due to cm→pt rounding)
- [x] Fixed section heading before spacing: first 2 sections get before=0, rest get before=3pt (matches reference exactly)
- [x] All 9 tests passing

## Round 9: Comprehensive Formatting Match
- [x] Extract ALL paragraph/run/table formatting from original DOCX XML (spacing, word spacing, char spacing, tab stops, justification, borders, shading, fonts)
- [x] Generate current output DOCX and extract same properties
- [x] Diff all properties and identify every discrepancy
- [x] Fix all discrepancies in template_classic.py (char spacing: 1pt name, 1.5pt headings; Professional Development bold items; WD_ALIGN_PARAGRAPH.JUSTIFY fix)
- [x] Render side-by-side comparison and verify visual match
- [x] All tests passing (9/9)

## Round 10: Preview Refresh Fix + Page Border Match
- [x] Diagnose why live preview is not updating on edits
- [x] Fix preview refresh: replaced unstable useCallback+useEffect with JSON.stringify comparison via lastPayloadRef — only fires when content actually changes
- [x] Extract exact page border values from original DOCX XML (sz=24, space=24, color=auto, display=allPages, zOrder=front)
- [x] Update template_classic.py page border: color=auto, display=allPages, zOrder=front (matches original exactly)
- [x] Verify preview shows correct border after fix
- [x] All tests passing (9/9)

## Round 11: Replace Preview Pipeline for Word-Faithful Rendering
- [x] Research Word-faithful DOCX rendering options — chose OnlyOffice Document Builder x2t (67MB, no server needed)
- [x] Installed OnlyOffice Document Builder v9.3.0 with Calibri-compatible fonts (Carlito symlinked as Calibri)
- [x] Replaced LibreOffice with OnlyOffice x2t in both /api/preview and /api/generate PDF export
- [x] Updated generate.test.ts to test OnlyOffice x2t pipeline
- [x] All 9 tests passing

## Round 12: Bug Fixes
- [x] Fix duplicate React key `classic` in ExportPanel template selector — deduplicate allTemplates so custom templates with same id as built-in override the built-in entry

## Round 13: Full Preview vs Word Match
- [x] Generated DOCX and rendered via OnlyOffice x2t; compared with original reference also rendered via OnlyOffice
- [x] Fixed Technical Skills: bold labels now 8pt (sz=16), values 9pt (sz=18) matching original DOCX XML
- [x] Fixed Professional Development: added bef=3pt (60 twips) before each item matching original
- [x] Reverted profile alignment to justified (both) — XML showed left but rendered reference is clearly justified
- [x] All 9 tests passing

## Round 14: New Features
- [x] Inline bold/italic/bullet toolbar in SectionEditor (Ctrl+B, Ctrl+I shortcuts; wraps selection or inserts at cursor)
- [x] Fit-to-one-page button: calls /api/preview/pagecount with decreasing margins (0.5"→0.25"), applies smallest that fits on 1 page
- [x] Compare-with-original mode: upload any .docx, render via OnlyOffice x2t, show side-by-side with generated preview with page navigation
- [x] Added /api/preview/pagecount and /api/preview/upload server endpoints
- [x] All 9 tests passing (TypeScript clean)

## Round 15: Major Feature Set
- [x] Fix preview rendering scale — page-size-aware width calculation in ResumePreview (uses actual page dimensions)
- [x] Hyperlink color #0563C1 applied to contact links (already in template_classic.py _add_hyperlink)
- [x] localStorage auto-save: persist contact+sections+formatting on every change (1.5s debounce), restore on load with toast + "Clear saved data" action
- [x] Fit-font-size fallback: after margins reach 0.25", reduce body font 9.5→9→8.5→8pt until fits on 1 page
- [x] Page size selector: US Letter (default), A4, Legal, A5, B5, Custom — already in FormattingPanel, preview uses correct page dimensions
- [x] Overlay compare mode: blend generated and original at adjustable opacity slider
- [x] Diff highlighting: CSS difference blend mode overlay to highlight differences
- [x] Click-to-edit: clicking a region in preview navigates to that section's editor tab via onNavigateToSection
- [x] Right-click context menu on preview: shows section-specific formatting options (edit content, format section, page margins, fit to page, refresh)
- [x] Default top margin changed from 0.5" to 0.5625" to match original DOCX
- [x] body_font_size global override added to Python template (used by fit-font-size fallback)
- [x] All 9 tests passing
