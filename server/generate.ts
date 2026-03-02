/**
 * generate.ts — Express routes for DOCX/PDF generation and OnlyOffice preview.
 * Calls the Python resume generator via child_process.
 * Registered in server/_core/index.ts under /api/generate and /api/preview
 *
 * IMPORTANT: Uses /usr/bin/python3.11 (absolute path) and strips all PYTHON*
 * env vars from the subprocess environment. The sandbox injects PYTHONIOENCODING
 * which causes tsx/Node to inherit a reference to the uv-managed Python 3.13 stdlib,
 * creating an SRE module mismatch when python3.11 tries to load it.
 *
 * Preview pipeline: DOCX → PDF via OnlyOffice x2t (Word-faithful rendering) → PNG via pdftoppm
 * PDF export: DOCX → PDF via OnlyOffice x2t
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

// OnlyOffice Document Builder x2t binary and library path
const X2T_BIN = "/home/ubuntu/opt/onlyoffice/documentbuilder/x2t";
const X2T_LIB = "/home/ubuntu/opt/onlyoffice/documentbuilder";

// Preview cache: maps content hash → { pages: Buffer[], timestamp: number }
const previewCache = new Map<string, { pages: Buffer[]; timestamp: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Build a clean subprocess environment by stripping all PYTHON* vars
 * that could cause interpreter/stdlib version mismatches.
 * Also sets LD_LIBRARY_PATH for OnlyOffice x2t.
 */
function buildCleanEnv(includeX2t = false): Record<string, string> {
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
  if (includeX2t) {
    // Prepend OnlyOffice lib path so x2t can find its shared libraries
    const existing = env["LD_LIBRARY_PATH"] || "";
    env["LD_LIBRARY_PATH"] = existing ? `${X2T_LIB}:${existing}` : X2T_LIB;
    // x2t needs HOME for font cache
    env["HOME"] = env["HOME"] || "/home/ubuntu";
  }
  return env;
}

/**
 * Convert a DOCX file to PDF using OnlyOffice x2t.
 * Returns the path to the generated PDF.
 * Caller is responsible for cleaning up both input and output files.
 */
function convertDocxToPdfX2t(docxPath: string): string {
  const pdfPath = docxPath.replace(".docx", ".pdf");
  const x2tEnv = buildCleanEnv(true);

  try {
    execSync(
      `${X2T_BIN} "${docxPath}" "${pdfPath}"`,
      { timeout: 90000, encoding: "utf-8", env: x2tEnv, cwd: X2T_LIB }
    );
  } catch (err: any) {
    throw new Error(`OnlyOffice x2t conversion failed: ${err.message || err.stderr || String(err)}`);
  }

  if (!existsSync(pdfPath)) {
    throw new Error("OnlyOffice x2t did not produce a PDF");
  }

  return pdfPath;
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
  let docxPath: string | null = null;
  let pdfPath: string | null = null;

  try {
    const { format = "docx", template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    try {
      docxPath = generateDocx(contact, sections, formatting_overrides, template);
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      console.error("[generate] Python error:", detail);
      return res.status(500).json({ error: "DOCX generation failed", detail });
    }

    if (format === "pdf") {
      try {
        pdfPath = convertDocxToPdfX2t(docxPath);
        const pdfBuf = readFileSync(pdfPath);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="Resume.pdf"`);
        res.send(pdfBuf);
        return;
      } catch (pdfErr: any) {
        console.warn("[generate] OnlyOffice PDF conversion failed, returning DOCX instead:", pdfErr.message);
        // Fall through to DOCX download
      }
    }

    const docxBuf = readFileSync(docxPath);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="Resume.docx"`);
    res.send(docxBuf);

  } catch (err: any) {
    console.error("[generate] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    if (docxPath) { try { unlinkSync(docxPath); } catch {} }
    if (pdfPath)  { try { unlinkSync(pdfPath);  } catch {} }
  }
});

/**
 * POST /api/preview
 * Generates a DOCX from resume data, renders each page to PNG via OnlyOffice x2t + pdftoppm,
 * and returns a JSON array of base64-encoded PNG images (one per page).
 *
 * Uses OnlyOffice x2t for Word-faithful rendering (matches Microsoft Word output).
 *
 * Body: same as /api/generate (format is ignored)
 * Response: { pages: string[], pageCount: number }  — pages are data URIs
 *
 * Results are cached by content hash for 5 minutes to avoid redundant renders.
 */
router.post("/api/preview", async (req, res) => {
  let docxPath: string | null = null;
  let pdfPath: string | null = null;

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
    try {
      docxPath = generateDocx(contact, sections, formatting_overrides, template);
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      console.error("[preview] DOCX generation failed:", detail);
      return res.status(500).json({ error: "DOCX generation failed", detail });
    }

    // Convert DOCX → PDF via OnlyOffice x2t (Word-faithful rendering)
    try {
      pdfPath = convertDocxToPdfX2t(docxPath);
    } catch (x2tErr: any) {
      console.error("[preview] OnlyOffice x2t conversion failed:", x2tErr.message);
      return res.status(500).json({ error: "PDF conversion failed", detail: x2tErr.message });
    }

    // Convert PDF pages → PNG via pdftoppm at 150 DPI
    const pngPrefix = join(tmpdir(), `preview_${randomBytes(6).toString("hex")}_page`);
    const cleanEnv = buildCleanEnv();
    try {
      execSync(
        `pdftoppm -r 150 -png "${pdfPath}" "${pngPrefix}"`,
        { timeout: 30000, encoding: "utf-8", env: cleanEnv }
      );
    } catch (ppmErr: any) {
      console.error("[preview] pdftoppm failed:", ppmErr.message);
      return res.status(500).json({ error: "PDF to PNG conversion failed", detail: ppmErr.message });
    }

    // Collect all generated PNG pages (pdftoppm names them prefix-1.png, prefix-2.png, …)
    const pageBuffers: Buffer[] = [];
    for (let i = 1; i <= 20; i++) {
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

    if (pageBuffers.length === 0) {
      return res.status(500).json({ error: "No PNG pages produced" });
    }

    // Cache the result
    previewCache.set(cacheKey, { pages: pageBuffers, timestamp: Date.now() });
    if (previewCache.size > 20) {
      const oldest = Array.from(previewCache.entries()).sort((a, b) => a[1].timestamp - b[1].timestamp)[0];
      previewCache.delete(oldest[0]);
    }

    const pages = pageBuffers.map(buf => `data:image/png;base64,${buf.toString("base64")}`);
    console.log(`[preview] Rendered ${pages.length} page(s) via OnlyOffice, key=${cacheKey.slice(0, 12)}`);
    res.json({ pages, pageCount: pages.length });

  } catch (err: any) {
    console.error("[preview] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    if (docxPath) { try { unlinkSync(docxPath); } catch {} }
    if (pdfPath)  { try { unlinkSync(pdfPath);  } catch {} }
  }
});

/**
 * POST /api/preview/pagecount
 * Same as /api/preview but returns only the page count (no image data).
 * Used by the fit-to-one-page feature to check page count without downloading images.
 */
router.post("/api/preview/pagecount", async (req, res) => {
  let docxPath: string | null = null;
  let pdfPath: string | null = null;

  try {
    const { template = "classic", contact, sections, formatting_overrides } = req.body;

    if (!contact || !sections) {
      return res.status(400).json({ error: "Missing contact or sections" });
    }

    // Check cache first
    const cacheKey = createHash("sha256")
      .update(JSON.stringify({ template, contact, sections, formatting_overrides }))
      .digest("hex");
    const cached = previewCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return res.json({ pageCount: cached.pages.length });
    }

    // Generate DOCX
    try {
      docxPath = generateDocx(contact, sections, formatting_overrides, template);
    } catch (pyErr: any) {
      const detail = pyErr.stderr || pyErr.stdout || pyErr.message || String(pyErr);
      return res.status(500).json({ error: "DOCX generation failed", detail });
    }

    // Convert DOCX → PDF via OnlyOffice x2t
    try {
      pdfPath = convertDocxToPdfX2t(docxPath);
    } catch (x2tErr: any) {
      return res.status(500).json({ error: "PDF conversion failed", detail: x2tErr.message });
    }

    // Count pages via pdftoppm
    const pngPrefix = join(tmpdir(), `pagecount_${randomBytes(6).toString("hex")}_page`);
    const cleanEnv = buildCleanEnv();
    try {
      execSync(
        `pdftoppm -r 72 -png "${pdfPath}" "${pngPrefix}"`,
        { timeout: 30000, encoding: "utf-8", env: cleanEnv }
      );
    } catch (ppmErr: any) {
      return res.status(500).json({ error: "PDF to PNG conversion failed", detail: ppmErr.message });
    }

    // Count pages
    let pageCount = 0;
    for (let i = 1; i <= 20; i++) {
      const candidates = [
        `${pngPrefix}-${i}.png`,
        `${pngPrefix}-0${i}.png`,
        `${pngPrefix}-00${i}.png`,
      ];
      const found = candidates.find(f => existsSync(f));
      if (!found) break;
      pageCount++;
      try { unlinkSync(found); } catch {}
    }

    res.json({ pageCount });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    if (docxPath) { try { unlinkSync(docxPath); } catch {} }
    if (pdfPath)  { try { unlinkSync(pdfPath);  } catch {} }
  }
});

/**
 * POST /api/preview/upload
 * Accepts a DOCX file upload (multipart/form-data, field name "file"),
 * renders it via OnlyOffice x2t, and returns page images as base64 data URIs.
 * Used by the compare-with-original feature.
 */
router.post("/api/preview/upload", async (req, res) => {
  let docxPath: string | null = null;
  let pdfPath: string | null = null;

  try {
    // req.body is a Buffer from express.raw() middleware configured in index.ts
    const docxBuf: Buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.from(req.body || "");

    if (docxBuf.length === 0) {
      return res.status(400).json({ error: "No file data received" });
    }

    // Write to temp file
    const id = randomBytes(8).toString("hex");
    docxPath = join(tmpdir(), `upload_${id}.docx`);
    writeFileSync(docxPath, docxBuf);

    // Convert DOCX → PDF via OnlyOffice x2t
    try {
      pdfPath = convertDocxToPdfX2t(docxPath);
    } catch (x2tErr: any) {
      return res.status(500).json({ error: "PDF conversion failed", detail: x2tErr.message });
    }

    // Convert PDF → PNG pages
    const pngPrefix = join(tmpdir(), `upload_preview_${id}_page`);
    const cleanEnv = buildCleanEnv();
    try {
      execSync(
        `pdftoppm -r 150 -png "${pdfPath}" "${pngPrefix}"`,
        { timeout: 30000, encoding: "utf-8", env: cleanEnv }
      );
    } catch (ppmErr: any) {
      return res.status(500).json({ error: "PDF to PNG conversion failed", detail: ppmErr.message });
    }

    const pageBuffers: Buffer[] = [];
    for (let i = 1; i <= 20; i++) {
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

    if (pageBuffers.length === 0) {
      return res.status(500).json({ error: "No PNG pages produced" });
    }

    const pages = pageBuffers.map(buf => `data:image/png;base64,${buf.toString("base64")}`);
    console.log(`[upload-preview] Rendered ${pages.length} page(s) from uploaded DOCX`);
    res.json({ pages, pageCount: pages.length });

  } catch (err: any) {
    console.error("[upload-preview] Unexpected error:", err);
    res.status(500).json({ error: err.message || "Unknown error" });
  } finally {
    if (docxPath) { try { unlinkSync(docxPath); } catch {} }
    if (pdfPath)  { try { unlinkSync(pdfPath);  } catch {} }
  }
});

/**
 * GET /api/templates
 * Returns a list of all saved custom templates (from the templates directory).
 * Each entry: { id, label, description, defaults, createdAt }
 */
router.get("/api/templates", (_req, res) => {
  try {
    if (!existsSync(TEMPLATES_DIR)) {
      return res.json({ templates: [] });
    }
    const files = readdirSync(TEMPLATES_DIR).filter(f => f.endsWith(".json"));
    const templates = files.map(f => {
      try {
        const data = JSON.parse(readFileSync(join(TEMPLATES_DIR, f), "utf-8"));
        return data;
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
 * Save a custom template configuration.
 */
router.post("/api/templates", (req, res) => {
  try {
    const { id, label, description, defaults } = req.body;
    if (!id || !label) {
      return res.status(400).json({ error: "Missing id or label" });
    }
    const safeId = id.replace(/[^a-z0-9_-]/gi, "");
    const templateData = {
      id: safeId,
      label,
      description: description || "",
      defaults: defaults || {},
      createdAt: new Date().toISOString(),
    };
    writeFileSync(join(TEMPLATES_DIR, `${safeId}.json`), JSON.stringify(templateData, null, 2), "utf-8");
    console.log("[templates] Saved template:", safeId);
    res.json({ success: true, template: templateData });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
