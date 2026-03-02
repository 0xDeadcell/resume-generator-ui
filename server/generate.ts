/**
 * generate.ts — Express routes for DOCX/PDF generation and LibreOffice preview.
 * Calls the Python resume generator via child_process.
 * Registered in server/_core/index.ts under /api/generate and /api/preview
 *
 * IMPORTANT: Uses /usr/bin/python3.11 (absolute path) and strips all PYTHON*
 * env vars from the subprocess environment. The sandbox injects PYTHONIOENCODING
 * which causes tsx/Node to inherit a reference to the uv-managed Python 3.13 stdlib,
 * creating an SRE module mismatch when python3.11 tries to load it.
 */

import { Router } from "express";
import { execSync } from "child_process";
import { writeFileSync, readFileSync, unlinkSync, existsSync, mkdirSync, readdirSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { randomBytes, createHash } from "crypto";

// Directory where custom template JSON files are persisted
const TEMPLATES_DIR = "/home/ubuntu/resume-generator/templates";
if (!existsSync(TEMPLATES_DIR)) mkdirSync(TEMPLATES_DIR, { recursive: true });

const router = Router();

// Absolute path to the system Python 3.11 binary
const PYTHON_BIN = "/usr/bin/python3.11";

// Path to the Python generator source
const GENERATOR_SRC = "/home/ubuntu/resume-generator/src";

// Preview cache: maps content hash → { pages: Buffer[], timestamp: number }
const previewCache = new Map<string, { pages: Buffer[]; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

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
 * Generate a DOCX from resume data and return the file path.
 * Caller is responsible for cleaning up the returned file.
 */
function generateDocx(
  contact: unknown,
  sections: unknown,
  formattingOverrides: unknown,
  template: string,
): string {
  const id = randomBytes(8).toString("hex");
  const tmpInput  = join(tmpdir(), `resume_input_${id}.json`);
  const tmpOutput = join(tmpdir(), `resume_output_${id}.docx`);
  const pyFile    = join(tmpdir(), `resume_gen_${id}.py`);

  const safeTpl = template.replace(/[^a-z0-9_]/gi, "");
  const inputData = { contact, sections, formatting_overrides: formattingOverrides ?? {} };
  writeFileSync(tmpInput, JSON.stringify(inputData, null, 2), "utf-8");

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
  } finally {
    [tmpInput, pyFile].forEach(f => { try { unlinkSync(f); } catch {} });
  }

  if (!existsSync(tmpOutput)) {
    throw new Error("Output file not created by Python script");
  }

  return tmpOutput;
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
  const tmpOutput = join(tmpdir(), `resume_output_${randomBytes(8).toString("hex")}.docx`);
  const tmpPdf    = tmpOutput.replace(".docx", ".pdf");

  try {
    const { format = "docx", template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    let docxPath: string;
    try {
      docxPath = generateDocx(contact, sections, formatting_overrides, template);
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      console.error("[generate] Python error:", detail);
      return res.status(500).json({ error: "DOCX generation failed", detail });
    }

    if (format === "pdf") {
      try {
        const cleanEnv = buildCleanEnv();
        execSync(
          `libreoffice --headless --convert-to pdf --outdir ${tmpdir()} ${docxPath}`,
          { timeout: 90000, encoding: "utf-8", env: cleanEnv }
        );
        const pdfPath = docxPath.replace(".docx", ".pdf");
        if (existsSync(pdfPath)) {
          const pdfBuf = readFileSync(pdfPath);
          res.setHeader("Content-Type", "application/pdf");
          res.setHeader("Content-Disposition", `attachment; filename="Matthew_Wise_Resume.pdf"`);
          res.send(pdfBuf);
          try { unlinkSync(pdfPath); } catch {}
          try { unlinkSync(docxPath); } catch {}
          return;
        }
      } catch (pdfErr: any) {
        console.warn("[generate] PDF conversion failed, returning DOCX instead:", pdfErr.message);
      }
    }

    const docxBuf = readFileSync(docxPath);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="Matthew_Wise_Resume.docx"`);
    res.send(docxBuf);
    try { unlinkSync(docxPath); } catch {}

  } catch (err: any) {
    console.error("[generate] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    [tmpOutput, tmpPdf].forEach(f => { try { if (existsSync(f)) unlinkSync(f); } catch {} });
  }
});

/**
 * POST /api/preview
 * Generates a DOCX from resume data, renders each page to PNG via LibreOffice + pdftoppm,
 * and returns a JSON array of base64-encoded PNG images (one per page).
 *
 * Body: same as /api/generate (format is ignored)
 * Response: { pages: string[], pageCount: number }  — pages are data URIs
 *
 * Results are cached by content hash for 5 minutes to avoid redundant renders.
 */
router.post("/api/preview", async (req, res) => {
  try {
    const { template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    // Compute a cache key from the request body
    const cacheKey = createHash("sha256")
      .update(JSON.stringify({ template, contact, sections, formatting_overrides }))
      .digest("hex");

    // Return cached result if still fresh
    const cached = previewCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      console.log("[preview] Cache hit:", cacheKey.slice(0, 12));
      const pages = cached.pages.map(buf => `data:image/png;base64,${buf.toString("base64")}`);
      return res.json({ pages, pageCount: pages.length });
    }

    // Generate DOCX
    let docxPath: string;
    try {
      docxPath = generateDocx(contact, sections, formatting_overrides, template);
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      console.error("[preview] DOCX generation failed:", detail);
      return res.status(500).json({ error: "DOCX generation failed", detail });
    }

    // Convert DOCX → PDF via LibreOffice headless
    const cleanEnv = buildCleanEnv();
    const pdfPath = docxPath.replace(".docx", ".pdf");
    try {
      execSync(
        `libreoffice --headless --convert-to pdf --outdir ${tmpdir()} ${docxPath}`,
        { timeout: 90000, encoding: "utf-8", env: cleanEnv }
      );
    } catch (loErr: any) {
      console.error("[preview] LibreOffice conversion failed:", loErr.message);
      try { unlinkSync(docxPath); } catch {}
      return res.status(500).json({ error: "LibreOffice PDF conversion failed", detail: loErr.message });
    }

    if (!existsSync(pdfPath)) {
      try { unlinkSync(docxPath); } catch {}
      return res.status(500).json({ error: "LibreOffice did not produce a PDF" });
    }

    // Convert PDF pages → PNG via pdftoppm at 150 DPI (good quality, reasonable size)
    const pngPrefix = join(tmpdir(), `preview_${randomBytes(6).toString("hex")}_page`);
    try {
      execSync(
        `pdftoppm -r 150 -png ${pdfPath} ${pngPrefix}`,
        { timeout: 30000, encoding: "utf-8", env: cleanEnv }
      );
    } catch (ppmErr: any) {
      console.error("[preview] pdftoppm failed:", ppmErr.message);
      try { unlinkSync(docxPath); } catch {}
      try { unlinkSync(pdfPath); } catch {}
      return res.status(500).json({ error: "PDF to PNG conversion failed", detail: ppmErr.message });
    }

    // Collect all generated PNG pages (pdftoppm names them prefix-1.png, prefix-2.png, …)
    const pageBuffers: Buffer[] = [];
    for (let i = 1; i <= 20; i++) {
      // pdftoppm zero-pads based on total page count
      const candidates = [
        `${pngPrefix}-${i}.png`,
        `${pngPrefix}-0${i}.png`,
        `${pngPrefix}-00${i}.png`,
      ];
      const found = candidates.find(f => existsSync(f));
      if (!found) break;
      pageBuffers.push(readFileSync(found));
      try { unlinkSync(found); } catch {}
    }

    // Cleanup temp files
    try { unlinkSync(docxPath); } catch {}
    try { unlinkSync(pdfPath); } catch {}

    if (pageBuffers.length === 0) {
      return res.status(500).json({ error: "No PNG pages produced" });
    }

    // Cache the result
    previewCache.set(cacheKey, { pages: pageBuffers, timestamp: Date.now() });
    // Evict old entries (keep at most 20 cached previews)
    if (previewCache.size > 20) {
      const oldest = Array.from(previewCache.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
      previewCache.delete(oldest[0]);
    }

    const pages = pageBuffers.map(buf => `data:image/png;base64,${buf.toString("base64")}`);
    console.log(`[preview] Rendered ${pages.length} page(s), key=${cacheKey.slice(0, 12)}`);
    res.json({ pages, pageCount: pages.length });

  } catch (err: any) {
    console.error("[preview] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  }
});

/**
 * GET /api/templates
 * Returns a list of all saved custom templates (from the templates directory).
 * Each entry: { id, label, description, defaults, createdAt }
 */
router.get("/api/templates", (_req, res) => {
  try {
    const files = readdirSync(TEMPLATES_DIR).filter(f => f.endsWith(".json"));
    const templates = files.map(f => {
      try {
        const raw = readFileSync(join(TEMPLATES_DIR, f), "utf-8");
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }).filter(Boolean);
    res.json({ templates });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/templates
 * Save or update a custom template.
 * Body: { id, label, description, details, defaults, hardUpdate? }
 * If hardUpdate=true, also writes a Python template file based on classic.
 */
router.post("/api/templates", (req, res) => {
  try {
    const { id, label, description, details, defaults, hardUpdate } = req.body;
    if (!id || !label) {
      return res.status(400).json({ error: "id and label are required" });
    }
    // Sanitize id: only alphanumeric + underscore
    const safeId = String(id).replace(/[^a-z0-9_]/gi, "_").toLowerCase();
    const template = {
      id: safeId,
      label: String(label),
      description: String(description || ""),
      details: Array.isArray(details) ? details : [],
      defaults: defaults ?? {},
      createdAt: new Date().toISOString(),
    };
    const filePath = join(TEMPLATES_DIR, `${safeId}.json`);
    writeFileSync(filePath, JSON.stringify(template, null, 2), "utf-8");
    console.log(`[templates] Saved template: ${safeId}`);

    // Hard update: copy template_classic.py as template_<id>.py with a comment header
    if (hardUpdate) {
      const classicSrc = join("/home/ubuntu/resume-generator/src", "template_classic.py");
      const newTplPath = join("/home/ubuntu/resume-generator/src", `template_${safeId}.py`);
      if (existsSync(classicSrc)) {
        const classicContent = readFileSync(classicSrc, "utf-8");
        const header = `# Template: ${label}\n# Based on: classic\n# Created: ${new Date().toISOString()}\n# Formatting defaults baked in via JSON: ${filePath}\n\n`;
        writeFileSync(newTplPath, header + classicContent, "utf-8");
        console.log(`[templates] Hard-updated Python template: ${newTplPath}`);
      }
    }

    res.json({ ok: true, template });
  } catch (err: any) {
    console.error("[templates] Save error:", err);
    res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/templates/:id
 * Delete a custom template by id.
 */
router.delete("/api/templates/:id", (req, res) => {
  try {
    const safeId = String(req.params.id).replace(/[^a-z0-9_]/gi, "_").toLowerCase();
    const filePath = join(TEMPLATES_DIR, `${safeId}.json`);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
      console.log(`[templates] Deleted template: ${safeId}`);
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
