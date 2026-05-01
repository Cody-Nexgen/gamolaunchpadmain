const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, 'public');
const distDir = path.join(__dirname, 'dist');

// 1. Create dist directory
if (fs.existsSync(distDir)) {
    fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir);

// 2. Recursive copy function
function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();
    if (isDirectory) {
        if (!fs.existsSync(dest)) fs.mkdirSync(dest);
        fs.readdirSync(src).forEach(childItemName => {
            copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
        });
    } else {
        fs.copyFileSync(src, dest);
    }
}

console.log("Copying public/ to dist/...");
copyRecursiveSync(publicDir, distDir);

// 3. Rename files in dist
console.log("Renaming files...");
// Rename index.html -> home.html (the content)
if (fs.existsSync(path.join(distDir, 'index.html'))) {
    fs.renameSync(path.join(distDir, 'index.html'), path.join(distDir, 'home.html'));
}
// Rename shell.html -> index.html (the entry point)
if (fs.existsSync(path.join(distDir, 'shell.html'))) {
    fs.renameSync(path.join(distDir, 'shell.html'), path.join(distDir, 'index.html'));
}

// 4. Patch files
console.log("Patching files...");

function replaceInFile(filePath, replacements) {
    if (!fs.existsSync(filePath)) return;
    let content = fs.readFileSync(filePath, 'utf8');
    let changed = false;
    
    for (const [search, replace] of replacements) {
        if (content.includes(search)) {
            // content = content.replaceAll(search, replace); // Node 15+
            content = content.split(search).join(replace);
            changed = true;
        }
    }
    
    // Regex replacements if needed
    // Example: remove component leading slashes if custom domain is used, keeping abs paths
    // But since user wants standard GH pages, abs paths are fine with custom domain.
    // We only fix specific broken routes.

    if (changed) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Patched ${path.basename(filePath)}`);
    }
}

// Patch index.html (formerly shell.html)
replaceInFile(path.join(distDir, 'index.html'), [
    ['src="/home"', 'src="home.html"'],
    ['src="/backend.js"', 'src="backend.js"'],
    ['href="/assets', 'href="assets'], // relative assets
    ['src="/assets', 'src="assets'],
]);

// Patch home.html (formerly index.html)
replaceInFile(path.join(distDir, 'home.html'), [
    ['href="/a"', 'href="games.html"'],
    ['href="/b"', 'href="apps.html"'],
    ['href="/c"', 'href="settings.html"'],
    ['href="/d"', 'href="tabs.html"'],
    ['href="/games.html"', 'href="games.html"'], // Ensure relative
    ['href="/apps.html"', 'href="apps.html"'],
    ['href="/settings.html"', 'href="settings.html"'],
    ['href="/tabs.html"', 'href="tabs.html"'],
    ['src="/backend.js"', 'src="backend.js"'],
]);

// Patch tabs.html
replaceInFile(path.join(distDir, 'tabs.html'), [
    ['src="./assets', 'src="assets'], // standardize
    ['src="/assets', 'src="assets'],
    ['href="/home"', 'href="home.html"'],
    ['href="/games.html"', 'href="games.html"'],
    ['href="/apps.html"', 'href="apps.html"'],
    ['href="/settings.html"', 'href="settings.html"'],
    // Ensure backend.js is included
    ['<script src="/assets/js/music-player.js"></script>', '<script src="backend.js"></script>\n  <script src="assets/js/music-player.js"></script>'],
]);

// Patch t3.js (in dist/assets/js/t3.js) - this is tricky because filename is t3.js but functionality is tabs logic
// Need to find where t3.js is or if it's imported.
// The user said t3.js was in assets/js/t3.js.
const t3Path = path.join(distDir, 'assets', 'js', 't3.js');
if (fs.existsSync(t3Path)) {
    replaceInFile(t3Path, [
        ['window.location.origin + goUrl', '(self.GAMO_BACKEND || window.location.origin) + goUrl'],
        // Also fix any other references to origin that should be backend
        ['src = "/', 'src = "'], // Fix absolute src assignment if any
    ]);
}

// Patch inline script in tabs.html if it exists
// tabs.html has inline script with `window.location.origin + goUrl`.
replaceInFile(path.join(distDir, 'tabs.html'), [
    ['window.location.origin + goUrl', '(self.GAMO_BACKEND || window.location.origin) + goUrl'],
    ['${window.location.origin}/a/${goUrl}', '${self.GAMO_BACKEND || window.location.origin}/a/${goUrl}']
]);

console.log("Build complete! Content is in dist/ folder.");
