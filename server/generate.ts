/**
 * generate.ts — Express route for DOCX/PDF generation.
 * Calls the Python resume generator via child_process.
 * Registered in server/_core/index.ts under /api/generate
 *
 * IMPORTANT: Uses /usr/bin/python3.11 (absolute path) and strips all PYTHON*
 * env vars from the subprocess environment. The sandbox injects PYTHONIOENCODING
 * which causes tsx/Node to inherit a reference to the uv-managed Python 3.13 stdlib,
 * creating an SRE module mismatch when python3.11 tries to load it.
 */

import { Router } from "express";
import { execSync } from "child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { randomBytes } from "crypto";

const router = Router();

// Absolute path to the system Python 3.11 binary
const PYTHON_BIN = "/usr/bin/python3.11";

// Path to the Python generator source
const GENERATOR_SRC = "/home/ubuntu/resume-generator/src";

/**
 * Build a clean subprocess environment by stripping all PYTHON* vars
 * that could cause interpreter/stdlib version mismatches.
 */
function buildCleanEnv(): Record<string, string> {
  const STRIP_KEYS = new Set([
    "PYTHONPATH", "PYTHONHOME", "PYTHONSTARTUP", "PYTHONIOENCODING",
    "PYTHONUSERBASE", "PYTHONEXECUTABLE", "PYTHONOPTIMIZE", "PYTHONDONTWRITEBYTECODE",
    "PYTHONNOUSERSITE", "PYTHONUNBUFFERED", "PYTHONWARNINGS",
  ]);
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && !STRIP_KEYS.has(k)) {
      env[k] = v;
    }
  }
  return env;
}

/**
 * POST /api/generate
 * Body (JSON):
 *   {
 *     format: "docx" | "pdf",
 *     template: string,
 *     contact: { name, location, phone, email, linkedin },
 *     sections: [{ id, title, raw_content, hide_title? }],
 *     formatting_overrides: { ... }
 *   }
 */
router.post("/api/generate", async (req, res) => {
  const id = randomBytes(8).toString("hex");
  const tmpInput  = join(tmpdir(), `resume_input_${id}.json`);
  const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
  const tmpPdf    = join(tmpdir(), `resume_output_${id}.pdf`);
  const pyFile    = join(tmpdir(), `resume_gen_${id}.py`);

  try {
    const { format = "docx", template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    // Sanitize template name to prevent path traversal
    const safeTpl = (template as string).replace(/[^a-z0-9_]/gi, "");

    // Write input JSON for the Python script
    const inputData = { contact, sections, formatting_overrides: formatting_overrides ?? {} };
    writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

    // Build the inline Python script
    const pyScript = `import sys, json
sys.path.insert(0, '${GENERATOR_SRC}')
from template_${safeTpl} import build_docx

with open(${JSON.stringify(tmpInput)}, 'r') as f:
    data = json.load(f)

build_docx(data, ${JSON.stringify(tmpOutput)}, data.get('formatting_overrides', {}))
print('OK')
`;
    writeFileSync(pyFile, pyScript, "utf-8");

    const cleanEnv = buildCleanEnv();

    try {
      const result = execSync(`${PYTHON_BIN} ${pyFile}`, {
        timeout: 60000,
        encoding: "utf-8",
        env: cleanEnv,
      });
      console.log("[generate] Python output:", result.trim());
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      console.error("[generate] Python error:", detail);
      return res.status(500).json({
        error: "DOCX generation failed",
        detail,
      });
    } finally {
      [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
    }

    if (!existsSync(tmpOutput)) {
      return res.status(500).json({ error: "Output file not created by Python script" });
    }

    if (format === "pdf") {
      // Convert DOCX → PDF using LibreOffice if available
      try {
        execSync(
          `libreoffice --headless --convert-to pdf --outdir ${tmpdir()} ${tmpOutput}`,
          { timeout: 90000, encoding: "utf-8", env: cleanEnv }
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
    [tmpOutput, tmpPdf].forEach(f => { try { if (existsSync(f)) unlinkSync(f); } catch {} });
  }
});

export default router;
