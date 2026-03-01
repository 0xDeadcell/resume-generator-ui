/**
 * generate.ts — Express route for DOCX/PDF generation.
 * Calls the Python resume generator via child_process.
 * Registered in server/_core/index.ts under /api/generate
 */

import { Router } from "express";
import { execSync } from "child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { randomBytes } from "crypto";

const router = Router();

// Path to the Python generator source
const GENERATOR_SRC = "/home/ubuntu/resume-generator/src";

/**
 * POST /api/generate
 * Body (JSON):
 *   {
 *     format: "docx" | "pdf",
 *     template: string,
 *     contact: { name, location, phone, email, linkedin },
 *     sections: [{ id, title, raw_content }],
 *     formatting_overrides: { ... }
 *   }
 */
router.post("/api/generate", async (req, res) => {
  const id = randomBytes(8).toString("hex");
  const tmpInput = join(tmpdir(), `resume_input_${id}.json`);
  const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
  const tmpPdf    = join(tmpdir(), `resume_output_${id}.pdf`);

  try {
    const { format = "docx", template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    // Write input JSON for the Python script
    const inputData = { contact, sections, formatting_overrides: formatting_overrides ?? {} };
    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    // Build the Python command
    const pyScript = `
import sys, json
sys.path.insert(0, '${GENERATOR_SRC}')
from template_${template} import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))
print('OK')
`;

    const pyFile = join(tmpdir(), `resume_gen_${id}.py`);
    writeFileSync(pyFile, pyScript, "utf-8");

    try {
      const result = execSync(`python3.11 ${pyFile}`, {
        timeout: 60000,
        encoding: "utf-8",
        env: { ...process.env },
      });
      console.log("[generate] Python output:", result.trim());
    } catch (pyErr: any) {
      console.error("[generate] Python error:", pyErr.stderr || pyErr.message);
      return res.status(500).json({
        error: "DOCX generation failed",
        detail: pyErr.stderr || pyErr.message,
      });
    } finally {
      // Clean up temp files
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    if (!existsSync(tmpOutput)) {
      return res.status(500).json({ error: "Output file not created" });
    }

    if (format === "pdf") {
      // Convert DOCX → PDF using LibreOffice if available
      try {
        execSync(
          `libreoffice --headless --convert-to pdf --outdir ${tmpdir()} ${tmpOutput}`,
          { timeout: 60000, encoding: "utf-8" }
        );
        if (existsSync(tmpPdf)) {
          const pdfBuf = readFileSync(tmpPdf);
          res.setHeader("Content-Type", "application/pdf");
          res.setHeader("Content-Disposition", `attachment; filename="Matthew_Wise_Resume.pdf"`);
          res.send(pdfBuf);
          return;
        }
      } catch (pdfErr: any) {
        console.warn("[generate] PDF conversion failed, returning DOCX instead:", pdfErr.message);
        // Fall through to return DOCX
      }
    }

    // Return DOCX
    const docxBuf = readFileSync(tmpOutput);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="Matthew_Wise_Resume.docx"`);
    res.send(docxBuf);

  } catch (err: any) {
    console.error("[generate] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    // Clean up output files
    [tmpOutput, tmpPdf].forEach(f => { try { if (existsSync(f)) unlinkSync(f); } catch {} });
  }
});

export default router;
