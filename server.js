import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { analyzeMatch } from "./engine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 4000;

const MIME = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".json": "application/json" };

/** Parse multipart form data to extract uploaded file */
function parseMultipart(buffer, contentType) {
  const boundary = contentType.split("boundary=")[1];
  if (!boundary) return null;

  const boundaryBuf = Buffer.from("--" + boundary);
  const parts = [];
  let start = buffer.indexOf(boundaryBuf) + boundaryBuf.length + 2; // skip \r\n

  while (true) {
    const end = buffer.indexOf(boundaryBuf, start);
    if (end === -1) break;
    const part = buffer.slice(start, end - 2); // -2 for \r\n before boundary
    const headerEnd = part.indexOf("\r\n\r\n");
    if (headerEnd !== -1) {
      const headers = part.slice(0, headerEnd).toString();
      const body = part.slice(headerEnd + 4);
      const nameMatch = headers.match(/name="([^"]+)"/);
      const fileMatch = headers.match(/filename="([^"]+)"/);
      parts.push({
        name: nameMatch?.[1],
        filename: fileMatch?.[1],
        data: body,
        headers,
      });
    }
    start = end + boundaryBuf.length + 2;
  }
  return parts;
}

/** Extract text from uploaded file */
async function extractText(filename, data) {
  const ext = path.extname(filename).toLowerCase();

  if (ext === ".txt") {
    return data.toString("utf-8");
  }

  if (ext === ".pdf") {
    const { createRequire } = await import("module");
    const require = createRequire(import.meta.url);
    const pdfParse = require("pdf-parse");
    const result = await pdfParse(data);
    return result.text;
  }

  if (ext === ".doc" || ext === ".docx") {
    // Basic text extraction from docx (unzip and read document.xml)
    if (ext === ".docx") {
      const text = extractDocxText(data);
      if (text) return text;
    }
    // Fallback: try reading as raw text
    const raw = data.toString("utf-8").replace(/[^\x20-\x7E\n\r\t]/g, " ").replace(/\s+/g, " ");
    return raw.trim() || "Could not extract text from this file format. Please paste your resume text instead.";
  }

  return "Unsupported file format. Please use PDF, DOCX, or TXT.";
}

/** Extract text from DOCX (basic XML parsing) */
function extractDocxText(buffer) {
  try {
    const { Uint8Array: U8 } = globalThis;
    // DOCX is a ZIP file. Find document.xml inside it.
    const sig = buffer.slice(0, 4);
    if (sig[0] !== 0x50 || sig[1] !== 0x4B) return null; // Not a ZIP

    // Simple approach: find XML text content between <w:t> tags
    const str = buffer.toString("utf-8", 0, Math.min(buffer.length, 500000));
    const textParts = [];
    const regex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
    let match;
    while ((match = regex.exec(str)) !== null) {
      textParts.push(match[1]);
    }
    if (textParts.length > 0) return textParts.join(" ");

    // Fallback: extract any readable text
    const readable = str.replace(/<[^>]+>/g, " ").replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").trim();
    return readable.length > 50 ? readable : null;
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  // CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }

  // API: file upload
  if (req.method === "POST" && req.url === "/api/upload") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", async () => {
      try {
        const buffer = Buffer.concat(chunks);
        const contentType = req.headers["content-type"] || "";
        const parts = parseMultipart(buffer, contentType);

        if (!parts || parts.length === 0) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "No file uploaded" }));
        }

        const filePart = parts.find((p) => p.filename);
        if (!filePart) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "No file found in upload" }));
        }

        const text = await extractText(filePart.filename, filePart.data);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ text, filename: filePart.filename }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Failed to process file: " + err.message }));
      }
    });
    return;
  }

  // API: analyze
  if (req.method === "POST" && req.url === "/api/analyze") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const { resume, jobDescription } = JSON.parse(body);
        if (!resume || !jobDescription) {
          res.writeHead(400, { "Content-Type": "application/json" });
          return res.end(JSON.stringify({ error: "Both resume and job description are required" }));
        }
        const result = analyzeMatch(resume, jobDescription);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Static files
  let filePath = req.url === "/" ? "/index.html" : req.url;
  filePath = path.join(__dirname, "public", filePath);
  const ext = path.extname(filePath);
  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { "Content-Type": MIME[ext] || "text/plain" });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.log(`\n  Resume-Job Matcher running at http://localhost:${PORT}\n`);
});
