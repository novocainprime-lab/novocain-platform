import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { createHash, randomUUID } from "node:crypto";

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(express.json({ limit: "32kb" }));

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",").map((v) => v.trim()).filter(Boolean);
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin not allowed"));
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use("/api/", rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false
}));

const required = ["BUNNY_LIBRARY_ID", "BUNNY_API_KEY", "SUPABASE_URL", "SUPABASE_ANON_KEY"];
function configCheck() {
  return required.filter((key) => !process.env[key]);
}

function bunnySignature(videoId, expires) {
  const raw = String(process.env.BUNNY_LIBRARY_ID) +
    String(process.env.BUNNY_API_KEY) + String(expires) + String(videoId);
  return createHash("sha256").update(raw).digest("hex");
}

async function requireAdmin(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ error: "Sign in as a NOVOCAIN admin." });

    const base = process.env.SUPABASE_URL.replace(/\/$/, "");
    const userResponse = await fetch(base + "/auth/v1/user", {
      headers: {
        apikey: process.env.SUPABASE_ANON_KEY,
        Authorization: "Bearer " + token
      }
    });
    if (!userResponse.ok) return res.status(401).json({ error: "Your session is invalid or expired. Sign in again." });
    const user = await userResponse.json();

    const profileResponse = await fetch(
      base + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) + "&select=role&limit=1",
      {
        headers: {
          apikey: process.env.SUPABASE_ANON_KEY,
          Authorization: "Bearer " + token
        }
      }
    );
    if (!profileResponse.ok) return res.status(403).json({ error: "Could not verify NOVOCAIN admin access." });
    const profiles = await profileResponse.json();
    if (profiles?.[0]?.role !== "admin") return res.status(403).json({ error: "Admin access required." });

    req.novocainUser = { id: user.id };
    next();
  } catch (error) {
    console.error("Admin verification failed:", error);
    res.status(500).json({ error: "Could not verify admin access." });
  }
}

async function bunnyRequest(path, options = {}) {
  const response = await fetch("https://video.bunnycdn.com" + path, {
    ...options,
    headers: {
      AccessKey: process.env.BUNNY_API_KEY,
      Accept: "application/json",
      ...(options.headers || {})
    }
  });
  const body = await response.text();
  let data = {};
  try { data = body ? JSON.parse(body) : {}; } catch { data = { message: body }; }
  if (!response.ok) {
    const error = new Error(data.message || data.error || "Bunny Stream request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

app.get("/health", (_req, res) => {
  const missing = configCheck();
  res.status(missing.length ? 503 : 200).json({
    service: "NOVOCAIN Media API",
    status: missing.length ? "needs_configuration" : "ready",
    missing
  });
});

app.post("/api/bunny/create-upload", requireAdmin, async (req, res) => {
  try {
    const missing = configCheck();
    if (missing.length) return res.status(503).json({ error: "Media server is not configured.", missing });

    const title = String(req.body?.title || "").trim().slice(0, 180);
    if (!title) return res.status(400).json({ error: "A video title is required." });

    const video = await bunnyRequest(
      "/library/" + encodeURIComponent(process.env.BUNNY_LIBRARY_ID) + "/videos",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title })
      }
    );
    if (!video.guid) throw new Error("Bunny did not return a video ID.");

    const expires = Math.floor(Date.now() / 1000) + 3600;
    res.json({
      videoId: video.guid,
      libraryId: String(process.env.BUNNY_LIBRARY_ID),
      endpoint: "https://video.bunnycdn.com/tusupload",
      authorizationSignature: bunnySignature(video.guid, expires),
      authorizationExpire: expires,
      uploadId: randomUUID()
    });
  } catch (error) {
    console.error("Create upload failed:", error);
    res.status(error.status || 502).json({ error: error.message || "Could not create Bunny upload." });
  }
});

app.post("/api/bunny/sign-upload", requireAdmin, async (req, res) => {
  try {
    const missing = configCheck();
    if (missing.length) return res.status(503).json({ error: "Media server is not configured.", missing });

    const videoId = String(req.body?.videoId || "").trim();
    if (!/^[a-f0-9-]{20,64}$/i.test(videoId)) {
      return res.status(400).json({ error: "Invalid video ID." });
    }

    // Confirm the video exists in this NOVOCAIN Bunny library before issuing a fresh TUS signature.
    await bunnyRequest(
      "/library/" + encodeURIComponent(process.env.BUNNY_LIBRARY_ID) +
      "/videos/" + encodeURIComponent(videoId),
      { method: "GET" }
    );

    const expires = Math.floor(Date.now() / 1000) + 3600;
    res.json({
      videoId,
      libraryId: String(process.env.BUNNY_LIBRARY_ID),
      endpoint: "https://video.bunnycdn.com/tusupload",
      authorizationSignature: bunnySignature(videoId, expires),
      authorizationExpire: expires
    });
  } catch (error) {
    console.error("Sign upload failed:", error);
    res.status(error.status || 502).json({ error: error.message || "Could not resume Bunny upload." });
  }
});

app.use((error, _req, res, _next) => {
  console.error("Request error:", error);
  res.status(500).json({ error: "Unexpected media API error." });
});

const port = Number(process.env.PORT || 3002);
app.listen(port, () => console.log("NOVOCAIN Media API listening on port " + port));
