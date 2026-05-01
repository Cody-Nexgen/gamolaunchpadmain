// ──────────────────────────────────────────────────────
// Embedded Express server (adapted from root index.js)
// Runs inside Electron's main process
// ──────────────────────────────────────────────────────

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createBareServer } from '@nebula-services/bare-server-node';
import chalk from 'chalk';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import basicAuth from 'express-basic-auth';
import mime from 'mime';
import fetch from 'node-fetch';
import ytSearch from 'yt-search';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

// ─── Config (inlined from config.js) ─────────────────
const config = {
    challenge: false,
    users: {
        interstellar: 'password',
    },
};

/**
 * Starts the Express server on an available port.
 * @returns {Promise<number>} The port the server is listening on.
 */
export function startServer() {
    return new Promise((resolve, reject) => {
        // ─── Paths ───────────────────────────────────────
        const publicDir = process.env.GAMO_PUBLIC_DIR || path.join(process.cwd(), 'public');
        const envPath = process.env.GAMO_ENV_PATH || path.join(process.cwd(), '.env');

        // Load .env
        dotenv.config({ path: envPath });

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_KEY;
        const supabase = createClient(supabaseUrl, supabaseKey);

        // ─── Error handlers ──────────────────────────────
        process.on('uncaughtException', (err) => {
            if (err.code === 'ECONNRESET') {
                console.log(chalk.yellow('ℹ️  Client disconnected abruptly (ECONNRESET).'));
            } else {
                console.error(chalk.red('🚨 Uncaught Exception:'), err);
            }
        });

        process.on('unhandledRejection', (reason, promise) => {
            console.error(chalk.red('🚨 Unhandled Rejection at:'), promise, 'reason:', reason);
        });

        console.log(chalk.yellow('🚀 Starting embedded server...'));

        // ─── Express + Bare Server ───────────────────────
        const server = http.createServer();
        const app = express();
        const bareServer = createBareServer('/ca/');
        const cache = new Map();
        const CACHE_TTL = 30 * 24 * 60 * 60 * 1000; // 30 days

        // CORS
        app.use(cors({
            origin: '*',
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'x-bare-forward'],
        }));

        // Password protection (disabled by default)
        if (config.challenge !== false) {
            console.log(chalk.green('🔒 Password protection is enabled!'));
            Object.entries(config.users).forEach(([username, password]) => {
                console.log(chalk.blue(`Username: ${username}, Password: ${password}`));
            });
            app.use(basicAuth({ users: config.users, challenge: true }));
        }

        // ─── Game asset proxy ────────────────────────────
        app.get('/e/*', async (req, res, next) => {
            try {
                if (cache.has(req.path)) {
                    const { data, contentType, timestamp } = cache.get(req.path);
                    if (Date.now() - timestamp > CACHE_TTL) {
                        cache.delete(req.path);
                    } else {
                        res.writeHead(200, { 'Content-Type': contentType });
                        return res.end(data);
                    }
                }

                const baseUrls = {
                    '/e/1/': 'https://raw.githubusercontent.com/qrs/x/fixy/',
                    '/e/2/': 'https://raw.githubusercontent.com/3v1/V5-Assets/main/',
                    '/e/3/': 'https://raw.githubusercontent.com/3v1/V5-Retro/master/',
                };

                let reqTarget;
                for (const [prefix, baseUrl] of Object.entries(baseUrls)) {
                    if (req.path.startsWith(prefix)) {
                        reqTarget = baseUrl + req.path.slice(prefix.length);
                        break;
                    }
                }

                if (!reqTarget) return next();

                const asset = await fetch(reqTarget);
                if (!asset.ok) return next();

                const data = Buffer.from(await asset.arrayBuffer());
                const ext = path.extname(reqTarget);
                const no = ['.unityweb'];
                const contentType = no.includes(ext) ? 'application/octet-stream' : mime.getType(ext);

                cache.set(req.path, { data, contentType, timestamp: Date.now() });
                res.writeHead(200, { 'Content-Type': contentType });
                res.end(data);
            } catch (error) {
                console.error('Error fetching asset:', error);
                res.setHeader('Content-Type', 'text/html');
                res.status(500).send('Error fetching the asset');
            }
        });

        app.use(cookieParser());
        app.use(express.json());
        app.use(express.urlencoded({ extended: true }));

        // ─── Override backend.js for Electron (use local server) ─
        // Set GAMO_BACKEND to "" so API calls go to same-origin (no CORS).
        app.get('/backend.js', (_req, res) => {
            res.type('application/javascript');
            res.send('self.GAMO_BACKEND = "";');
        });

        // ─── Static files from public/ ───────────────────
        app.use(express.static(publicDir, { index: false }));

        // ─── Music search API ────────────────────────────
        app.get('/api/music/search', async (req, res) => {
            try {
                const query = req.query.q;
                if (!query) {
                    return res.status(400).json({ error: "Query parameter 'q' is required" });
                }

                const results = await ytSearch(query);
                const videos = results.videos.slice(0, 15).map((video) => ({
                    videoId: video.videoId,
                    title: video.title,
                    channel: video.author.name,
                    thumbnail: video.thumbnail,
                    duration: video.timestamp,
                    views: video.views,
                }));

                res.json(videos);
            } catch (error) {
                console.error('Music search error:', error);
                res.status(500).json({ error: 'Search failed: ' + error.message });
            }
        });

        // ─── App Settings API ────────────────────────────
        async function getAppSetting(key, defaultValue) {
            try {
                const { data, error } = await supabase.from('app_settings').select('value').eq('key', key).single();
                if (error || !data) return defaultValue;
                return data.value;
            } catch (err) {
                return defaultValue;
            }
        }

        app.get('/api/settings', async (req, res) => {
            const accessEnabled = await getAppSetting('access_codes_enabled', 'true');
            const desktopVersion = await getAppSetting('desktop_version_hash', '1.0.0');
            res.json({
                access_codes_enabled: accessEnabled === 'true',
                desktop_version: desktopVersion
            });
        });

        // ─── Access code verification ────────────────────
        app.post('/api/verify-code', async (req, res) => {
            const accessEnabled = await getAppSetting("access_codes_enabled", "true");
            if (accessEnabled !== "true") {
                return res.json({ success: true, valid: true, message: "Access granted (bypassed)" });
            }

            const { code } = req.body;
            if (!code) {
                return res.status(400).json({ error: 'Code is required' });
            }

            try {
                const { data: accessCodes, error } = await supabase
                    .from('access_codes')
                    .select('*')
                    .eq('code_hash', code)
                    .limit(1);

                if (error || !accessCodes || accessCodes.length === 0) {
                    return res.status(401).json({ error: 'Invalid code' });
                }

                res.json({ success: true, message: 'Access granted' });
            } catch (err) {
                console.error('Verification error:', err);
                res.status(500).json({ error: 'Internal server error' });
            }
        });

        // ─── Route aliases ───────────────────────────────
        const routes = [
            { path: '/', file: 'shell.html' },
            { path: '/home', file: 'index.html' },
            { path: '/b', file: 'apps.html' },
            { path: '/a', file: 'games.html' },
            { path: '/games.html', file: 'games.html' },
            { path: '/apps.html', file: 'apps.html' },
            { path: '/play.html', file: 'games.html' },
            { path: '/c', file: 'settings.html' },
            { path: '/settings.html', file: 'settings.html' },
            { path: '/d', file: 'tabs.html' },
            { path: '/access', file: 'access.html' },
        ];

        routes.forEach((route) => {
            app.get(route.path, (_req, res) => {
                res.sendFile(path.join(publicDir, route.file));
            });
        });

        // ─── 404 / Error ─────────────────────────────────
        app.use((req, res, next) => {
            res.status(404).sendFile(path.join(publicDir, '404.html'));
        });

        app.use((err, req, res, next) => {
            console.error(err.stack);
            res.status(500).sendFile(path.join(publicDir, '404.html'));
        });

        // ─── HTTP server (bare server + express) ─────────
        server.on('request', (req, res) => {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            res.setHeader(
                'Access-Control-Allow-Headers',
                'Content-Type, Authorization, x-bare-protocol, x-bare-host, x-bare-path, x-bare-port, x-bare-headers, x-bare-forward-headers, x-bare-pass-headers, x-bare-pass-status, userKey'
            );
            res.setHeader('Access-Control-Expose-Headers', 'x-bare-status, x-bare-status-text, x-bare-headers');

            if (req.method === 'OPTIONS') {
                res.writeHead(204);
                res.end();
                return;
            }

            if (bareServer.shouldRoute(req)) {
                bareServer.routeRequest(req, res);
            } else {
                app(req, res);
            }
        });

        server.on('upgrade', (req, socket, head) => {
            if (bareServer.shouldRoute(req)) {
                bareServer.routeUpgrade(req, socket, head);
            } else {
                socket.end();
            }
        });

        // ─── Listen on a FIXED port so localStorage persists ─
        // Using random port (0) would change the origin each launch,
        // making localStorage empty every time (different origin = different storage).
        const PREFERRED_PORT = 47760;
        const MAX_PORT_ATTEMPTS = 10;

        function tryListen(port, attempt) {
            server.listen({ port, host: '127.0.0.1' }, () => {
                const actualPort = server.address().port;
                console.log(chalk.green(`🌍 Embedded server listening on http://127.0.0.1:${actualPort}`));
                resolve(actualPort);
            });

            server.once('error', (err) => {
                if (err.code === 'EADDRINUSE' && attempt < MAX_PORT_ATTEMPTS) {
                    console.log(chalk.yellow(`⚠️ Port ${port} in use, trying ${port + 1}...`));
                    server.removeAllListeners('error');
                    tryListen(port + 1, attempt + 1);
                } else {
                    reject(err);
                }
            });
        }

        tryListen(PREFERRED_PORT, 0);
    });
}
