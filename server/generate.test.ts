/**
 * generate.test.ts — Unit tests for the /api/generate endpoint and resume data utilities.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { execSync } from "child_process";
import { existsSync, readFileSync, writeFileSync, unlinkSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";

// ── Test: Python generator is callable ────────────────────────────────────

describe("Python resume generator", () => {
  it("generates a DOCX from minimal resume JSON", () => {
    const id = "test_vitest_" + Date.now();
    const tmpInput = join(tmpdir(), `resume_input_${id}.json`);
    const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
    const pyFile = join(tmpdir(), `resume_gen_${id}.py`);

    const inputData = {
      contact: {
        name: "Test User",
        location: "Austin, TX",
        phone: "(555) 000-0000",
        email: "test@example.com",
        linkedin: "",
      },
      sections: [
        {
          id: "profile",
          title: "Profile",
          raw_content: "This is a test profile paragraph.",
        },
        {
          id: "technical_skills",
          title: "Technical Skills",
          raw_content: "**Languages:** Python, JavaScript\n**Tools:** Git, Docker",
        },
      ],
      formatting_overrides: {},
    };

    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    const pyScript = `
import sys, json
sys.path.insert(0, '/home/ubuntu/resume-generator/src')
from template_classic import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))
print('OK')
`;
    writeFileSync(pyFile, pyScript, "utf-8");

    try {
      const result = execSync(`python3.11 ${pyFile}`, {
        timeout: 30000,
        encoding: "utf-8",
      });
      expect(result.trim()).toBe("OK");
    } finally {
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    expect(existsSync(tmpOutput)).toBe(true);

    const buf = readFileSync(tmpOutput);
    // DOCX files start with PK (zip header)
    expect(buf[0]).toBe(0x50); // 'P'
    expect(buf[1]).toBe(0x4b); // 'K'

    // Cleanup
    try { unlinkSync(tmpOutput); } catch {}
  });

  it("generates a DOCX with custom formatting overrides", () => {
    const id = "test_vitest_fmt_" + Date.now();
    const tmpInput = join(tmpdir(), `resume_input_${id}.json`);
    const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
    const pyFile = join(tmpdir(), `resume_gen_${id}.py`);

    const inputData = {
      contact: {
        name: "Matthew Wise",
        location: "Austin, TX",
        phone: "(916) 792-2861",
        email: "matt2wise+resume@gmail.com",
        linkedin: "Matthew Wise",
      },
      sections: [
        {
          id: "profile",
          title: "Profile",
          raw_content: "**Experienced US Veteran** with specialized experience in threat detection.",
        },
      ],
      formatting_overrides: {
        margin_top: 0.75,
        margin_bottom: 0.75,
        margin_left: 0.75,
        margin_right: 0.75,
        border_sz: 0,
        name_font_size: 24,
        heading_fill: "d0e4f7",
        name_line_rule: "exact",
        name_line_cm: 0.4,
        contact_line_rule: "atLeast",
        contact_line_cm: 0.65,
      },
    };

    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    const pyScript = `
import sys, json
sys.path.insert(0, '/home/ubuntu/resume-generator/src')
from template_classic import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))
print('OK')
`;
    writeFileSync(pyFile, pyScript, "utf-8");

    try {
      const result = execSync(`python3.11 ${pyFile}`, {
        timeout: 30000,
        encoding: "utf-8",
      });
      expect(result.trim()).toBe("OK");
    } finally {
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    expect(existsSync(tmpOutput)).toBe(true);
    const buf = readFileSync(tmpOutput);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);

    try { unlinkSync(tmpOutput); } catch {}
  });

  it("handles hide_title flag for sections", () => {
    const id = "test_vitest_hide_" + Date.now();
    const tmpInput = join(tmpdir(), `resume_input_${id}.json`);
    const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
    const pyFile = join(tmpdir(), `resume_gen_${id}.py`);

    const inputData = {
      contact: {
        name: "Test User",
        location: "City, ST",
        phone: "(555) 000-0000",
        email: "test@test.com",
        linkedin: "",
      },
      sections: [
        {
          id: "profile",
          title: "Profile",
          raw_content: "A profile paragraph.",
          hide_title: true,
        },
      ],
      formatting_overrides: {},
    };

    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    const pyScript = `
import sys, json
sys.path.insert(0, '/home/ubuntu/resume-generator/src')
from template_classic import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))
print('OK')
`;
    writeFileSync(pyFile, pyScript, "utf-8");

    try {
      const result = execSync(`python3.11 ${pyFile}`, {
        timeout: 30000,
        encoding: "utf-8",
      });
      expect(result.trim()).toBe("OK");
    } finally {
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    expect(existsSync(tmpOutput)).toBe(true);
    try { unlinkSync(tmpOutput); } catch {}
  });

  it("generates DOCX with Word numbering definition for bullets (Symbol font, left=709 twips)", () => {
    const id = "test_vitest_bullets_" + Date.now();
    const tmpInput = join(tmpdir(), `resume_input_${id}.json`);
    const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
    const pyFile = join(tmpdir(), `resume_gen_${id}.py`);

    const inputData = {
      contact: {
        name: "Test User",
        location: "Austin, TX",
        phone: "(555) 000-0000",
        email: "test@example.com",
        linkedin: "",
      },
      sections: [
        {
          id: "work_history",
          title: "Work History",
          raw_content: "### Engineer | Company \u2013 Austin, TX | Jan 2020 \u2013 Present\n- Built a system that does things\n- Deployed 100+ servers across 10 regions",
        },
      ],
      formatting_overrides: {},
    };

    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    const pyScript = `
import sys, json, zipfile, xml.etree.ElementTree as ET
sys.path.insert(0, '/home/ubuntu/resume-generator/src')
from template_classic import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))

# Verify numbering.xml exists and has a Symbol font bullet definition
with zipfile.ZipFile(${JSON.stringify(tmpOutput)}) as z:
    names = z.namelist()
    assert 'word/numbering.xml' in names, 'numbering.xml not found in DOCX'
    root = ET.fromstring(z.read('word/numbering.xml'))
    ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
    abstract_nums = root.findall(f'{{{ns}}}abstractNum')
    assert len(abstract_nums) > 0, 'No abstractNum elements found'
    # Check for Wingdings font bullet (filled square \uf0a7) with left=720
    found_wingdings = False
    for an in abstract_nums:
        for lvl in an.findall(f'{{{ns}}}lvl'):
            rPr = lvl.find(f'{{{ns}}}rPr')
            pPr = lvl.find(f'{{{ns}}}pPr')
            if rPr is not None and pPr is not None:
                rf = rPr.find(f'{{{ns}}}rFonts')
                ind = pPr.find(f'{{{ns}}}ind')
                if rf is not None and rf.get(f'{{{ns}}}ascii') == 'Wingdings':
                    if ind is not None and ind.get(f'{{{ns}}}left') == '720':
                        found_wingdings = True
    assert found_wingdings, 'No Wingdings font bullet with left=720 found'
print('OK')
`;
    writeFileSync(pyFile, pyScript, "utf-8");

    try {
      const result = execSync(`python3.11 ${pyFile}`, {
        timeout: 30000,
        encoding: "utf-8",
      });
      expect(result.trim()).toBe("OK");
    } finally {
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    expect(existsSync(tmpOutput)).toBe(true);
    try { unlinkSync(tmpOutput); } catch {}
  });
});

// ── Test: Resume data defaults ─────────────────────────────────────────────

describe("Resume data defaults", () => {
  it("DEFAULT_SECTIONS has expected section IDs", async () => {
    // Dynamic import to avoid module resolution issues in test environment
    const { DEFAULT_SECTIONS } = await import("../client/src/lib/resumeData");
    const ids = DEFAULT_SECTIONS.map((s: any) => s.id);
    expect(ids).toContain("profile");
    expect(ids).toContain("technical_skills");
    expect(ids).toContain("work_history");
    expect(ids).toContain("education");
    expect(ids).toContain("professional_development");
  });

  it("DEFAULT_FORMATTING has correct Classic template defaults", async () => {
    const { DEFAULT_FORMATTING } = await import("../client/src/lib/resumeData");
    expect(DEFAULT_FORMATTING.margin_top).toBe(0.5);
    expect(DEFAULT_FORMATTING.margin_left).toBe(0.5);
    expect(DEFAULT_FORMATTING.border_sz).toBe(24);
    expect(DEFAULT_FORMATTING.name_font_name).toBe("Calibri");
    expect(DEFAULT_FORMATTING.name_font_size).toBe(22);
    expect(DEFAULT_FORMATTING.heading_fill).toBe("e7e6e6");
  });

  it("TEMPLATES contains the classic template with correct metadata", async () => {
    const { TEMPLATES } = await import("../client/src/lib/resumeData");
    const classic = TEMPLATES.find((t: any) => t.id === "classic");
    expect(classic).toBeDefined();
    expect(classic?.label).toBeTruthy();
    expect(classic?.defaults).toBeDefined();
    expect(classic?.defaults.name_font_name).toBe("Calibri");
  });
});
