import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createBareServer } from "@nebula-services/bare-server-node";
import chalk from "chalk";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import mime from "mime";
import fetch from "node-fetch";
import ytSearch from "yt-search";
import { exec } from "child_process";
import { promisify } from "util";
// import { setupMasqr } from "./Masqr.js";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const execAsync = promisify(exec);

process.on("uncaughtException", (err) => {
  if (err.code === "ECONNRESET") {
    console.log(chalk.yellow("ℹ️  Client disconnected abruptly (ECONNRESET/aborted)."));
  } else {
    console.error(chalk.red("🚨 Uncaught Exception:"), err);
  }
});

process.on("unhandledRejection", (reason, promise) => {
  console.error(chalk.red("🚨 Unhandled Rejection at:"), promise, "reason:", reason);
});

console.log(chalk.yellow("🚀 Starting server..."));

const __dirname = process.cwd();
const server = http.createServer();
const app = express();
const bareServer = createBareServer("/ca/");
const PORT = process.env.PORT || 8080;
const cache = new Map();
const CACHE_TTL = 30 * 24 * 60 * 60 * 1000; // Cache for 30 Days

// Enable CORS for all routes (API + Proxy) - MOVED TO TOP
app.use(cors({
    origin: "*", // Allow all origins (GitHub Pages, etc)
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-bare-forward"]
}));

app.get("/e/*", async (req, res, next) => {
  try {
    if (cache.has(req.path)) {
      const { data, contentType, timestamp } = cache.get(req.path);
      if (Date.now() - timestamp > CACHE_TTL) {
        cache.delete(req.path);
      } else {
        res.writeHead(200, { "Content-Type": contentType });
        return res.end(data);
      }
    }

    const baseUrls = {
      "/e/1/": "https://raw.githubusercontent.com/qrs/x/fixy/",
      "/e/2/": "https://raw.githubusercontent.com/3v1/V5-Assets/main/",
      "/e/3/": "https://raw.githubusercontent.com/3v1/V5-Retro/master/",
    };

    let reqTarget;
    for (const [prefix, baseUrl] of Object.entries(baseUrls)) {
      if (req.path.startsWith(prefix)) {
        reqTarget = baseUrl + req.path.slice(prefix.length);
        break;
      }
    }

    if (!reqTarget) {
      return next();
    }

    const asset = await fetch(reqTarget);
    if (!asset.ok) {
      return next();
    }

    const data = Buffer.from(await asset.arrayBuffer());
    const ext = path.extname(reqTarget);
    const no = [".unityweb"];
    const contentType = no.includes(ext) ? "application/octet-stream" : mime.getType(ext);

    cache.set(req.path, { data, contentType, timestamp: Date.now() });
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  } catch (error) {
    console.error("Error fetching asset:", error);
    res.setHeader("Content-Type", "text/html");
    res.status(500).send("Error fetching the asset");
  }
});

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* if (process.env.MASQR === "true") {
  console.log(chalk.green("Masqr is enabled"));
  setupMasqr(app);
} */

app.use(express.static(path.join(__dirname, "public"), { index: false }));
// CORS moved to top
// app.use(cors(...));

// ===============================
// Music Player API Endpoints
// ===============================

// Search YouTube for music
app.get("/api/music/search", async (req, res) => {
  try {
    const query = req.query.q;
    if (!query) {
      return res.status(400).json({ error: "Query parameter 'q' is required" });
    }
    
    const results = await ytSearch(query);
    const videos = results.videos.slice(0, 15).map(video => ({
      videoId: video.videoId,
      title: video.title,
      channel: video.author.name,
      thumbnail: video.thumbnail,
      duration: video.timestamp,
      views: video.views
    }));
    
    res.json(videos);
  } catch (error) {
    console.error("Music search error:", error);
    res.status(500).json({ error: "Search failed: " + error.message });
  }
});

// Note: Audio streaming endpoint removed - now using YouTube IFrame Player API on frontend

// ===============================
// App Settings API
// ===============================

const SETTINGS_SECRET = process.env.SETTINGS_SECRET || "gamo_secret_123";

async function getAppSetting(key, defaultValue) {
  try {
    const { data, error } = await supabase.from('app_settings').select('value').eq('key', key).single();
    if (error || !data) return defaultValue;
    return data.value;
  } catch (err) {
    return defaultValue;
  }
}

app.get("/api/settings", async (req, res) => {
  const desktopVersion = await getAppSetting("desktop_version_hash", "1.0.0");
  res.json({
    desktop_version: desktopVersion
  });
});

const routes = [
  { path: "/", file: "shell.html" },       // Main entry - shell with iframe
  { path: "/home", file: "index.html" },   // Home content (loaded in iframe)
  { path: "/b", file: "apps.html" },
  { path: "/a", file: "games.html" },
  { path: "/games.html", file: "games.html" },
  { path: "/apps.html", file: "apps.html" },
  { path: "/play.html", file: "games.html" },
  { path: "/c", file: "settings.html" },
  { path: "/settings.html", file: "settings.html" },
  { path: "/d", file: "tabs.html" },
];

// biome-ignore lint: idk
routes.forEach(route => {
  app.get(route.path, (_req, res) => {
    res.sendFile(path.join(__dirname, "public", route.file));
  });
});

app.use((req, res, next) => {
  res.status(404).sendFile(path.join(__dirname, "public", "404.html"));
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).sendFile(path.join(__dirname, "public", "404.html"));
});

server.on("request", (req, res) => {
  // Add CORS headers for ALL requests (including bare server)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-bare-protocol, x-bare-host, x-bare-path, x-bare-port, x-bare-headers, x-bare-forward-headers, x-bare-pass-headers, x-bare-pass-status, userKey");
  res.setHeader("Access-Control-Expose-Headers", "x-bare-status, x-bare-status-text, x-bare-headers");

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(200, { "Content-Length": "0" });
    res.end();
    return;
  }

  if (bareServer.shouldRoute(req)) {
    bareServer.routeRequest(req, res);
  } else {
    app(req, res);
  }
});

server.on("upgrade", (req, socket, head) => {
  if (bareServer.shouldRoute(req)) {
    bareServer.routeUpgrade(req, socket, head);
  } else {
    socket.end();
  }
});

server.on("listening", () => {
  console.log(chalk.green(`🌍 Server is running on http://localhost:${PORT}`));
});

server.listen({ port: PORT });
