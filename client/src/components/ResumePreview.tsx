/**
 * ResumePreview.tsx
 * Live HTML preview that mirrors the Classic DOCX template output.
 * All measurements derived from LibreOffice-rendered DOCX ground truth.
 *
 * Key DOCX measurements (from template_classic.py):
 *   Page:           8.5in × 11in @ 96dpi = 816 × 1056px
 *   Margins:        0.5in all sides = 48px
 *   Page border:    single 3px black (sz=24 → 3pt)
 *   Name:           22pt Calibri bold small-caps, centered, lineHeight=exact 283 twips
 *   Contact:        10pt Calibri centered, top border 0.75px, separator │ (U+2502)
 *   Section heading:11pt Calibri small-caps, fill #e7e6e6, bottom border 1.5px black
 *                   spBefore=3pt, spAfter=3pt
 *   Body text:      9.5pt Calibri justified, line=240 auto (single ~1.15)
 *   Bullet:         Wingdings ▪, left=720 twips (0.5in=48px), hanging=360 twips (0.25in=24px)
 *                   spBefore=3pt, line=240 auto
 *   Job title:      9.5pt bold left, bold date right via flex
 */

import React, { useMemo } from "react";
import { Contact, Section, FormattingOverrides, SectionOverride } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  sections: Section[];
  formatting?: FormattingOverrides;
}

// Unit converters (all at 96 dpi)
const inToPx = (inches: number) => inches * 96;
const ptToPx = (pt: number) => (pt / 72) * 96;
const cmToPx = (cm: number) => (cm / 2.54) * 96;
// Twips to px: 1 twip = 1/1440 inch = 96/1440 px
const twipToPx = (tw: number) => (tw / 1440) * 96;

/**
 * Parse **bold** and *italic* markdown inline.
 */
function parseInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*(.+?)\*\*|\*(.+?)\*)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) parts.push(<span key={key++}>{text.slice(last, m.index)}</span>);
    if (m[0].startsWith("**")) {
      parts.push(<strong key={key++}>{m[2]}</strong>);
    } else {
      parts.push(<em key={key++}>{m[3]}</em>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<span key={key++}>{text.slice(last)}</span>);
  return parts;
}

/**
 * Section heading: gray fill + bottom border, small-caps text.
 * Matches DOCX style 915: fill=#e7e6e6, pBdr bottom sz=12 (1.5pt).
 */
function SectionHeading({
  title, hideTitle, fontName, fontSize, fillHex, spacingBefore, spacingAfter,
}: {
  title: string; hideTitle?: boolean; fontName: string; fontSize: number;
  fillHex: string; spacingBefore: number; spacingAfter: number;
}) {
  if (hideTitle) return null;
  return (
    <div style={{
      fontFamily: `"${fontName}", Calibri, sans-serif`,
      fontSize: `${fontSize}pt`,
      fontWeight: "normal",
      fontVariant: "small-caps",
      backgroundColor: `#${fillHex}`,
      // Match DOCX: 1px top padding, 1px bottom padding (space=1 in pBdr)
      padding: "1px 4px 2px 4px",
      marginTop: `${spacingBefore}pt`,
      marginBottom: `${spacingAfter}pt`,
      lineHeight: 1.15,
      // Bottom border: sz=12 = 1.5pt ≈ 2px, matching DOCX pBdr bottom
      borderBottom: "1.5px solid #000000",
    }}>
      {title}
    </div>
  );
}

/**
 * Bullet paragraph: Wingdings ▪ with proper DOCX indent.
 * DOCX: left=720 twips (0.5in=48px), hanging=360 twips (0.25in=24px)
 * So text starts at 48px from margin, bullet at 24px from margin.
 */
function BulletPara({
  text, fontName, fontSize, lineHeight, spaceBefore,
}: {
  text: string; fontName: string; fontSize: number; lineHeight: string; spaceBefore: string;
}) {
  // DOCX: left=720 twips (48px), hanging=360 twips (24px)
  // Bullet ▪ sits at 24px from content edge, text at 48px from content edge
  return (
    <div style={{
      display: "flex",
      fontFamily: `"${fontName}", Calibri, sans-serif`,
      fontSize: `${fontSize}pt`,
      marginTop: spaceBefore,
      marginBottom: "0",
      lineHeight,
      textAlign: "justify",
      paddingLeft: "24px",   // hanging indent offset: bullet starts at 24px
    }}>
      {/* Bullet ▪ occupies 24px, then text starts at 48px total from margin */}
      <span style={{
        display: "inline-block",
        width: "24px",
        flexShrink: 0,
        textAlign: "left",
      }}>▪</span>
      <span style={{ flex: 1 }}>{parseInline(text)}</span>
    </div>
  );
}

export default function ResumePreview({ contact, sections, formatting }: Props) {
  const f = formatting ?? {};

  // Page dimensions
  const pageW = 816; // 8.5in @ 96dpi

  // Margins (default 0.5in = 48px)
  const mTop    = inToPx(f.margin_top    ?? 0.5);
  const mBottom = inToPx(f.margin_bottom ?? 0.5);
  const mLeft   = inToPx(f.margin_left   ?? 0.5);
  const mRight  = inToPx(f.margin_right  ?? 0.5);

  // Page border: sz=24 → 3pt → 4px (DOCX sz is in 8ths of a point)
  const borderSz = f.border_sz ?? 24;
  const borderPx = borderSz > 0 ? Math.max(1, borderSz / 8) : 0;

  // Name: 22pt Calibri bold small-caps, line=exact 283 twips
  const nameFontName = f.name_font_name ?? "Calibri";
  const nameFontSize = f.name_font_size ?? 22;
  // 283 twips exact line height = 283/1440 * 96 ≈ 18.9px — but for display use pt-based
  const nameLineH = `${ptToPx(nameFontSize * 1.1)}px`; // approximate exact line

  // Contact: 10pt, centered, top border
  const contactFontSize = f.contact_font_size ?? 10;

  // Section headings: 11pt Calibri small-caps, fill #e7e6e6
  const headingFontName = f.heading_font_name ?? "Calibri";
  const headingFontSize = f.heading_font_size ?? 11;
  const headingFill     = f.heading_fill      ?? "e7e6e6";
  const sectionOverrides = f.section_overrides ?? {};

  // Contact line: use │ (U+2502) as separator, matching original DOCX
  const contactParts = [contact.location, contact.phone, contact.email].filter(Boolean);
  if (contact.linkedin) contactParts.push(`LinkedIn: ${contact.linkedin}`);
  const contactText = contactParts.join("  \u2502  ");

  return (
    <div style={{
      width: `${pageW}px`,
      minHeight: "1056px",
      backgroundColor: "#fff",
      border: borderPx > 0 ? `${borderPx}px solid #000` : "none",
      boxSizing: "border-box",
      fontFamily: '"Calibri", sans-serif',
      color: "#000",
    }}>
      <div style={{
        paddingTop: `${mTop}px`,
        paddingBottom: `${mBottom}px`,
        paddingLeft: `${mLeft}px`,
        paddingRight: `${mRight}px`,
      }}>

        {/* ── Name ─────────────────────────────────────────────────────── */}
        {/* DOCX: 22pt Calibri bold small-caps centered, letterSpacing=30 (2.5pt) */}
        <div style={{
          textAlign: "center",
          fontFamily: `"${nameFontName}", Calibri, sans-serif`,
          fontSize: `${nameFontSize}pt`,
          fontWeight: "bold",
          fontVariant: "small-caps",
          letterSpacing: "0.06em",
          lineHeight: nameLineH,
          marginBottom: "0",
        }}>
          {contact.name}
        </div>

        {/* ── Contact line ──────────────────────────────────────────────── */}
        {/* DOCX: 10pt Calibri centered, top border sz=4 (0.5pt), spAfter=0 */}
        <div style={{
          textAlign: "center",
          fontFamily: '"Calibri", sans-serif',
          fontSize: `${contactFontSize}pt`,
          lineHeight: "1.3",
          marginTop: "0",
          marginBottom: "0",
          borderTop: "0.5px solid #000",
          paddingTop: "1px",
          paddingBottom: "2px",
        }}>
          {contactText}
        </div>

        {/* ── Sections ─────────────────────────────────────────────────── */}
        {sections.map((section) => {
          const ov: SectionOverride = sectionOverrides[section.id] ?? {};
          const hFontName = ov.heading_font_name || headingFontName;
          const hFontSize = ov.heading_font_size || headingFontSize;
          const hFill     = ov.heading_fill      || headingFill;
          const hSpacing  = ov.heading_spacing;
          // DOCX: spBefore=3pt, spAfter=3pt for section headings
          const hBefore = hSpacing?.space_before_cm !== undefined
            ? (hSpacing.space_before_cm / 2.54) * 72 : 3;
          const hAfter  = hSpacing?.space_after_cm  !== undefined
            ? (hSpacing.space_after_cm  / 2.54) * 72 : 3;

          // Body font: default 9.5pt Calibri
          const fn = ov.font_name || "Calibri";
          const fs = ov.font_size || 9.5;
          const bs  = ov.body_spacing;
          const bls = ov.bullet_spacing;

          // DOCX body: line=240 auto = single spacing. Calibri 9.5pt in Word renders at ~1.08
          const bodyLineH   = bs?.line_cm  ? `${cmToPx(bs.line_cm)}px`  : "1.08";
          // DOCX bullets: line=240 auto, same as body
          const bulletLineH = bls?.line_cm ? `${cmToPx(bls.line_cm)}px` : "1.08";
          // spBefore=60 twips = 3pt ≈ 4px
          const bulletSpaceBefore = bls?.space_before_cm !== undefined
            ? `${cmToPx(bls.space_before_cm)}px` : `${ptToPx(3)}px`;

          return (
            <div key={section.id} style={{ marginBottom: "0" }}>
              <SectionHeading
                title={section.title}
                hideTitle={section.hide_title}
                fontName={hFontName}
                fontSize={hFontSize}
                fillHex={hFill}
                spacingBefore={hBefore}
                spacingAfter={hAfter}
              />

              {/* ── Profile ─────────────────────────────────────────────── */}
              {section.id === "profile" && (
                <p style={{
                  fontFamily: `"${fn}", Calibri, sans-serif`,
                  fontSize: `${fs}pt`,
                  textAlign: "justify",
                  margin: "0",
                  lineHeight: bodyLineH,
                }}>
                  {parseInline(section.raw_content)}
                </p>
              )}

              {/* ── Technical Skills ─────────────────────────────────────── */}
              {section.id === "technical_skills" && (
                <div style={{ margin: "0" }}>
                  {section.raw_content.split("\n").map((line, i) => {
                    const t = line.trim();
                    if (!t) return null;
                    const text = t.startsWith("- ") || t.startsWith("* ") ? t.slice(2) : t;
                    return (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "0",
                        lineHeight: bodyLineH,
                        textAlign: "justify",
                      }}>
                        {parseInline(text)}
                      </p>
                    );
                  })}
                </div>
              )}

              {/* ── Work History ─────────────────────────────────────────── */}
              {section.id === "work_history" && (() => {
                const lines = section.raw_content.split("\n");
                const elements: React.ReactNode[] = [];
                let key = 0;
                let firstJob = true;
                for (const rawLine of lines) {
                  const line = rawLine.trim();
                  if (!line) continue;

                  if (line.startsWith("### ")) {
                    // Job title line: "Title – Location | Date"
                    const jobLine = line.slice(4).trim();
                    const lastPipe = jobLine.lastIndexOf(" | ");
                    let titleLoc = jobLine;
                    let date = "";
                    if (lastPipe !== -1) {
                      titleLoc = jobLine.slice(0, lastPipe).trim();
                      date = jobLine.slice(lastPipe + 3).trim();
                    }
                    // Split on en-dash/em-dash: bold part is title, plain is location
                    const dashMatch = titleLoc.match(/^(.+?)\s*[\u2013\u2014\-]\s*(.+)$/);
                    const boldPart  = dashMatch ? dashMatch[1] : titleLoc;
                    const plainPart = dashMatch ? ` \u2013 ${dashMatch[2]}` : "";

                    elements.push(
                      <div key={key++} style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        // DOCX: spBefore=3pt for job title, spAfter=2pt
                        marginTop: firstJob ? "0" : `${ptToPx(3)}px`,
                        marginBottom: `${ptToPx(2)}px`,
                        lineHeight: "1.15",
                      }}>
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <strong>{parseInline(boldPart)}</strong>
                          {plainPart && <span>{parseInline(plainPart)}</span>}
                        </span>
                        <strong style={{ whiteSpace: "nowrap", marginLeft: "8px", flexShrink: 0 }}>
                          {date}
                        </strong>
                      </div>
                    );
                    firstJob = false;

                  } else if (line.startsWith("- ") || line.startsWith("* ")) {
                    const text = line.slice(2).trim();
                    elements.push(
                      <BulletPara
                        key={key++}
                        text={text}
                        fontName={fn}
                        fontSize={fs}
                        lineHeight={bulletLineH}
                        spaceBefore={bulletSpaceBefore}
                      />
                    );
                  } else {
                    elements.push(
                      <p key={key++} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "0",
                        lineHeight: "1.15",
                        textAlign: "justify",
                      }}>
                        {parseInline(line)}
                      </p>
                    );
                  }
                }
                return <div>{elements}</div>;
              })()}

              {/* ── Education ────────────────────────────────────────────── */}
              {section.id === "education" && (
                <div style={{ margin: "0" }}>
                  {section.raw_content.split("\n").map((line, i) => {
                    const t = line.trim();
                    if (!t) return null;
                    return (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "0",
                        lineHeight: bodyLineH,
                        textAlign: "justify",
                      }}>
                        {parseInline(t)}
                      </p>
                    );
                  })}
                </div>
              )}

              {/* ── Professional Development ─────────────────────────────── */}
              {section.id === "professional_development" && (() => {
                const items = section.raw_content.split("\n")
                  .map(l => l.trim()).filter(Boolean)
                  .map(l => l.startsWith("- ") || l.startsWith("* ") ? l.slice(2).trim() : l);

                if (items.length > 3) {
                  // Two-column layout matching DOCX sectPr cols num=2
                  const mid = Math.ceil(items.length / 2);
                  const col1 = items.slice(0, mid);
                  const col2 = items.slice(mid);
                  const rows = Math.max(col1.length, col2.length);
                  return (
                    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                      <tbody>
                        {Array.from({ length: rows }).map((_, r) => (
                          <tr key={r}>
                            {[col1, col2].map((col, c) => (
                              <td key={c} style={{
                                fontFamily: `"${fn}", Calibri, sans-serif`,
                                fontSize: `${fs}pt`,
                                padding: `${ptToPx(3)}px 4px ${ptToPx(3)}px 0`,
                                verticalAlign: "top",
                                lineHeight: bodyLineH,
                                border: "none",
                              }}>
                                {col[r] ? parseInline(col[r]) : null}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  );
                }
                return (
                  <div>
                    {items.map((item, i) => (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: `${ptToPx(3)}px 0`,
                        lineHeight: bodyLineH,
                      }}>
                        {parseInline(item)}
                      </p>
                    ))}
                  </div>
                );
              })()}

              {/* ── Generic section (custom user sections) ───────────────── */}
              {!["profile","technical_skills","work_history","education","professional_development"].includes(section.id) && (
                <div style={{ margin: "0" }}>
                  {section.raw_content.split("\n").map((line, i) => {
                    const t = line.trim();
                    if (!t) return null;
                    const isBullet = t.startsWith("- ") || t.startsWith("* ");
                    const text = isBullet ? t.slice(2) : t;
                    if (isBullet) {
                      return (
                        <BulletPara
                          key={i}
                          text={text}
                          fontName={fn}
                          fontSize={fs}
                          lineHeight={bulletLineH}
                          spaceBefore={bulletSpaceBefore}
                        />
                      );
                    }
                    return (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "0",
                        lineHeight: bodyLineH,
                        textAlign: "justify",
                      }}>
                        {parseInline(text)}
                      </p>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
