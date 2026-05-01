import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './server.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Paths ───────────────────────────────────────────
// In production (packaged): resources are in process.resourcesPath
// In dev: resources are in the parent directory
const isDev = !app.isPackaged;

if (isDev) {
    process.env.GAMO_PUBLIC_DIR = path.join(__dirname, '..', 'public');
    process.env.GAMO_ENV_PATH = path.join(__dirname, '..', '.env');
} else {
    process.env.GAMO_PUBLIC_DIR = path.join(process.resourcesPath, 'public');
    process.env.GAMO_ENV_PATH = path.join(process.resourcesPath, '.env');
}

// ─── Single instance lock ────────────────────────────
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
    app.quit();
}

let mainWindow = null;
let serverPort = null;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        frame: true,
        autoHideMenuBar: true,
        show: false,
        icon: isDev
            ? path.join(__dirname, 'build', 'icon.png')
            : path.join(process.resourcesPath, '..', 'icon.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.cjs'),
            contextIsolation: true,
            nodeIntegration: false,
            devTools: false,
        },
    });

    mainWindow.loadURL(`http://localhost:${serverPort}`);

    // Show window once content is ready (avoids white flash)
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// ─── App lifecycle ───────────────────────────────────
app.on('second-instance', () => {
    if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.focus();
    }
});

app.on('window-all-closed', () => {
    app.quit();
});

app.whenReady().then(async () => {
    try {
        // Remove the application menu (File, Edit, View, etc.)
        Menu.setApplicationMenu(null);

        // Start the embedded Express server on a random free port
        serverPort = await startServer();
        console.log(`✅ Server running on port ${serverPort}`);
        createWindow();
    } catch (err) {
        console.error('Failed to start server:', err);
        app.quit();
    }
});

// ─── IPC handlers for window controls (optional) ────
ipcMain.on('window-minimize', () => mainWindow?.minimize());
ipcMain.on('window-maximize', () => {
    if (mainWindow?.isMaximized()) {
        mainWindow.unmaximize();
    } else {
        mainWindow?.maximize();
    }
});
ipcMain.on('window-close', () => mainWindow?.close());
