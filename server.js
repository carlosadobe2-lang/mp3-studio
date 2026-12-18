const express = require("express");
const multer = require("multer");
const ffmpegPath = require("ffmpeg-static");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const app = express();
const PORT = process.env.PORT || 3000;
const MAX_FILE_MB = Number(process.env.MAX_FILE_MB || 500);
const allowedOrigins = (process.env.ALLOWED_ORIGINS || "*").split(",").map(v => v.trim()).filter(Boolean);

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (allowedOrigins.includes("*") || (origin && allowedOrigins.includes(origin))) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigins.includes("*") ? "*" : origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use("/api/", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: "draft-7", legacyHeaders: false }));

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: MAX_FILE_MB * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const type = file.mimetype || "";
    if (type.startsWith("audio/") || type.startsWith("video/") || type === "application/octet-stream") return cb(null, true);
    cb(new Error("Formato no admitido. Sube un archivo de audio o video."));
  }
});

app.get("/health", (_req, res) => res.json({ ok: true, service: "MP3 Studio API" }));

app.post("/api/convert", upload.single("file"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: "Selecciona un archivo de audio o video." });
  const bitrate = String(req.body.bitrate || "192");
  if (!["128", "192", "256", "320"].includes(bitrate)) {
    fs.rm(req.file.path, { force: true }, () => {});
    return res.status(400).json({ error: "Bitrate no válido." });
  }

  const rawName = String(req.body.filename || "mi-audio").slice(0, 100);
  const safeName = rawName.replace(/[^\p{L}\p{N}_ -]/gu, "").trim() || "mi-audio";
  const workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "mp3-studio-"));
  const output = path.join(workDir, crypto.randomUUID() + ".mp3");
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    fs.rm(req.file.path, { force: true }, () => {});
    fs.rm(workDir, { recursive: true, force: true }, () => {});
  };

  const args = ["-hide_banner", "-loglevel", "error", "-y", "-i", req.file.path,
    "-map", "0:a:0", "-vn", "-codec:a", "libmp3lame", "-b:a", bitrate + "k",
    "-id3v2_version", "3", output];
  const child = spawn(ffmpegPath, args, { stdio: ["ignore", "ignore", "pipe"] });
  child.stderr.on("data", () => {});
  child.on("error", err => { cleanup(); if (!res.headersSent) next(err); });
  child.on("close", code => {
    if (code !== 0) {
      cleanup();
      if (!res.headersSent) res.status(422).json({ error: "No se pudo extraer una pista de audio. Comprueba que el video tenga audio y que el archivo sea válido." });
      return;
    }
    res.download(output, safeName + ".mp3", () => cleanup());
  });
});

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "El archivo supera el límite de " + MAX_FILE_MB + " MB." });
  }
  res.status(400).json({ error: err.message || "No se pudo procesar el archivo." });
});

app.listen(PORT, () => console.log("MP3 Studio API escuchando en " + PORT));
