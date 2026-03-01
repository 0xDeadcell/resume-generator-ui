/**
 * ResumePreview.tsx
 * Live HTML preview that mirrors the Classic DOCX template.
 * Responds to FormattingOverrides in real-time.
 */

import React, { useMemo } from "react";
import { Contact, Section, FormattingOverrides, SectionOverride } from "@/lib/resumeData";

interface Props {
  contact: Contact;
  sections: Section[];
  formatting?: FormattingOverrides;
}

const cmToPx = (cm: number) => (cm / 2.54) * 96;
const inToPx = (inches: number) => inches * 96;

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
      padding: "1px 4px",
      marginTop: `${spacingBefore}pt`,
      marginBottom: `${spacingAfter}pt`,
      lineHeight: 1.15,
    }}>
      {title}
    </div>
  );
}

export default function ResumePreview({ contact, sections, formatting }: Props) {
  const f = formatting ?? {};

  const pageW = 816; // 8.5in @ 96dpi
  const mTop    = inToPx(f.margin_top    ?? 0.5);
  const mBottom = inToPx(f.margin_bottom ?? 0.5);
  const mLeft   = inToPx(f.margin_left   ?? 0.5);
  const mRight  = inToPx(f.margin_right  ?? 0.5);

  const borderSz = f.border_sz ?? 24;
  const borderPx = borderSz > 0 ? Math.max(1, borderSz / 8) : 0;

  const nameFontName = f.name_font_name ?? "Calibri";
  const nameFontSize = f.name_font_size ?? 22;
  const nameLineRule = f.name_line_rule ?? "exact";
  const nameLineCm   = f.name_line_cm   ?? 0.4;
  const nameLineH    = `${cmToPx(nameLineCm)}px`;
  const nameSpaceBefore = cmToPx(f.name_space_before_cm ?? 0);
  const nameSpaceAfter  = cmToPx(f.name_space_after_cm  ?? 0);

  const contactFontSize  = f.contact_font_size  ?? 10;
  const contactLineCm    = f.contact_line_cm    ?? 0.65;
  const contactLineH     = `${cmToPx(contactLineCm)}px`;
  const contactSpaceBefore = cmToPx(f.contact_space_before_cm ?? 0);
  const contactSpaceAfter  = cmToPx(f.contact_space_after_cm  ?? 0);

  const headingFontName = f.heading_font_name ?? "Calibri";
  const headingFontSize = f.heading_font_size ?? 11;
  const headingFill     = f.heading_fill      ?? "e7e6e6";
  const sectionOverrides = f.section_overrides ?? {};

  const contactParts = [contact.location, contact.phone, contact.email].filter(Boolean);
  if (contact.linkedin) contactParts.push(`LinkedIn: ${contact.linkedin}`);
  const contactText = contactParts.join("  |  ");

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
        paddingTop: `${mTop}px`, paddingBottom: `${mBottom}px`,
        paddingLeft: `${mLeft}px`, paddingRight: `${mRight}px`,
      }}>

        {/* Name */}
        <div style={{
          textAlign: "center",
          fontFamily: `"${nameFontName}", Calibri, sans-serif`,
          fontSize: `${nameFontSize}pt`,
          fontWeight: "bold",
          fontVariant: "small-caps",
          letterSpacing: "0.04em",
          lineHeight: nameLineH,
          marginTop: `${nameSpaceBefore}px`,
          marginBottom: `${nameSpaceAfter}px`,
        }}>
          {contact.name.toUpperCase()}
        </div>

        {/* Contact line */}
        <div style={{
          textAlign: "center",
          fontFamily: '"Calibri", sans-serif',
          fontSize: `${contactFontSize}pt`,
          lineHeight: contactLineH,
          marginTop: `${contactSpaceBefore}px`,
          marginBottom: `${contactSpaceAfter + 4}px`,
          borderTop: "0.75px solid #000",
          paddingTop: "1px",
        }}>
          {contactText}
        </div>

        {/* Sections */}
        {sections.map((section) => {
          const ov: SectionOverride = sectionOverrides[section.id] ?? {};
          const hFontName = ov.heading_font_name || headingFontName;
          const hFontSize = ov.heading_font_size || headingFontSize;
          const hFill     = ov.heading_fill      || headingFill;
          const hSpacing  = ov.heading_spacing;
          const hBefore   = hSpacing?.space_before_cm !== undefined ? (hSpacing.space_before_cm / 2.54) * 72 : 3;
          const hAfter    = hSpacing?.space_after_cm  !== undefined ? (hSpacing.space_after_cm  / 2.54) * 72 : 3;

          const fn = ov.font_name || "Calibri";
          const fs = ov.font_size || 9.5;
          const bs = ov.body_spacing;
          const bls = ov.bullet_spacing;
          const bodyLineH = bs?.line_cm ? `${cmToPx(bs.line_cm)}px` : "1.1";
          const bulletLineH = bls?.line_cm ? `${cmToPx(bls.line_cm)}px` : "1.1";
          const bulletSpaceBefore = bls?.space_before_cm !== undefined ? `${cmToPx(bls.space_before_cm)}px` : "2px";

          return (
            <div key={section.id} style={{ marginBottom: "2px" }}>
              <SectionHeading
                title={section.title}
                hideTitle={section.hide_title}
                fontName={hFontName}
                fontSize={hFontSize}
                fillHex={hFill}
                spacingBefore={hBefore}
                spacingAfter={hAfter}
              />

              {/* Profile */}
              {section.id === "profile" && (
                <p style={{
                  fontFamily: `"${fn}", Calibri, sans-serif`,
                  fontSize: `${fs}pt`,
                  textAlign: "justify",
                  margin: "1px 0 2px",
                  lineHeight: bodyLineH,
                }}>
                  {parseInline(section.raw_content)}
                </p>
              )}

              {/* Technical Skills */}
              {section.id === "technical_skills" && (
                <div>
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

              {/* Work History */}
              {section.id === "work_history" && (() => {
                const lines = section.raw_content.split("\n");
                const elements: React.ReactNode[] = [];
                let key = 0;
                let firstJob = true;
                for (const rawLine of lines) {
                  const line = rawLine.trim();
                  if (!line) continue;
                  if (line.startsWith("### ")) {
                    const jobLine = line.slice(4).trim();
                    const lastPipe = jobLine.lastIndexOf(" | ");
                    let titleLoc = jobLine;
                    let date = "";
                    if (lastPipe !== -1) {
                      titleLoc = jobLine.slice(0, lastPipe).trim();
                      date = jobLine.slice(lastPipe + 3).trim();
                    }
                    const dashMatch = titleLoc.match(/^(.+?)\s*[\u2013\u2014\-]\s*(.+)$/);
                    const boldPart = dashMatch ? dashMatch[1] : titleLoc;
                    const plainPart = dashMatch ? ` \u2013 ${dashMatch[2]}` : "";
                    elements.push(
                      <div key={key++} style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        marginTop: firstJob ? "1px" : "5px",
                        marginBottom: "1px",
                        lineHeight: "1.1",
                      }}>
                        <span>
                          <strong>{parseInline(boldPart)}</strong>
                          {plainPart && <span>{parseInline(plainPart)}</span>}
                        </span>
                        <strong style={{ whiteSpace: "nowrap", marginLeft: "8px" }}>{date}</strong>
                      </div>
                    );
                    firstJob = false;
                  } else if (line.startsWith("- ") || line.startsWith("* ")) {
                    const text = line.slice(2).trim();
                    elements.push(
                      <div key={key++} style={{
                        display: "flex",
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        marginTop: bulletSpaceBefore,
                        marginBottom: "0",
                        lineHeight: bulletLineH,
                        paddingLeft: "18px",
                        textIndent: "-12px",
                        textAlign: "justify",
                      }}>
                        <span style={{ marginRight: "4px", flexShrink: 0 }}>▪</span>
                        <span>{parseInline(text)}</span>
                      </div>
                    );
                  } else {
                    elements.push(
                      <p key={key++} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "1px 0",
                        lineHeight: "1.1",
                        textAlign: "justify",
                      }}>
                        {parseInline(line)}
                      </p>
                    );
                  }
                }
                return <div>{elements}</div>;
              })()}

              {/* Education */}
              {section.id === "education" && (
                <div>
                  {section.raw_content.split("\n").map((line, i) => {
                    const t = line.trim();
                    if (!t) return null;
                    return (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "0",
                        lineHeight: bodyLineH,
                      }}>
                        {parseInline(t)}
                      </p>
                    );
                  })}
                </div>
              )}

              {/* Professional Development */}
              {section.id === "professional_development" && (() => {
                const items = section.raw_content.split("\n")
                  .map(l => l.trim()).filter(Boolean)
                  .map(l => l.startsWith("- ") || l.startsWith("* ") ? l.slice(2).trim() : l);
                if (items.length > 3) {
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
                                padding: "1px 4px 1px 0",
                                verticalAlign: "top",
                                lineHeight: "1.1",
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
                        margin: "1px 0",
                        lineHeight: "1.1",
                      }}>
                        {parseInline(item)}
                      </p>
                    ))}
                  </div>
                );
              })()}

              {/* Generic section */}
              {!["profile","technical_skills","work_history","education","professional_development"].includes(section.id) && (
                <div>
                  {section.raw_content.split("\n").map((line, i) => {
                    const t = line.trim();
                    if (!t) return null;
                    const isBullet = t.startsWith("- ") || t.startsWith("* ");
                    const text = isBullet ? t.slice(2) : t;
                    return (
                      <p key={i} style={{
                        fontFamily: `"${fn}", Calibri, sans-serif`,
                        fontSize: `${fs}pt`,
                        margin: "1px 0",
                        lineHeight: "1.1",
                        paddingLeft: isBullet ? "14px" : "0",
                        textIndent: isBullet ? "-10px" : "0",
                      }}>
                        {isBullet ? "▪ " : ""}{parseInline(text)}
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
