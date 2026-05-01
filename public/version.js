// Gamo Launchpad Desktop Version Checking
const DESKTOP_APP_VERSION = "1.0.0"; // The local app version

(async function checkVersion() {
    // Only enforce this if running in the Electron Desktop App
    if (typeof navigator === "undefined" || navigator.userAgent.indexOf('Electron') === -1) {
        return;
    }

    const BACKEND_URL = (typeof self !== 'undefined' && self.GAMO_BACKEND) ? self.GAMO_BACKEND : '';

    try {
        const res = await fetch(`${BACKEND_URL}/api/settings`);
        if (!res.ok) return;
        const data = await res.json();
        
        const requiredVersion = data.desktop_version;
        if (requiredVersion && requiredVersion !== DESKTOP_APP_VERSION) {
            // Mismatch detected!
            let mismatchDateStr = localStorage.getItem('gamo_version_mismatch_date');
            if (!mismatchDateStr) {
                mismatchDateStr = Date.now().toString();
                localStorage.setItem('gamo_version_mismatch_date', mismatchDateStr);
            }
            const mismatchDate = parseInt(mismatchDateStr, 10);
            const daysPassed = (Date.now() - mismatchDate) / (1000 * 60 * 60 * 24);
            const daysLeft = Math.max(0, 7 - Math.floor(daysPassed));

            if (daysPassed >= 7) {
                // Block entire app by wiping body and replacing it
                document.body.innerHTML = `
                    <div style="position:fixed;top:0;left:0;width:100vw;height:100vh;background:#0f0f13;color:white;z-index:9999999;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;text-align:center;padding:2rem;">
                        <h1 style="color:#f7768e;font-size:3rem;margin-bottom:1rem;">Update Required</h1>
                        <p style="font-size:1.2rem;max-width:600px;margin-bottom:2rem;line-height:1.5;">Your version of Gamo Launchpad (${DESKTOP_APP_VERSION}) is outdated and can no longer be used. Version ${requiredVersion} is now required.</p>
                        <div style="background:#1a1b26;padding:1.5rem;border-radius:12px;border:1px solid #414868;text-align:left;">
                            <h3 style="margin-top:0;color:#7aa2f7;">How to Update:</h3>
                            <ol style="margin-bottom:0;padding-left:1.5rem;line-height:1.8;">
                                <li>Download the latest executable installer from our GitHub repository. <br/><a href="javascript:void(0)" onclick="require('electron').shell.openExternal('https://github.com/imFluxray/gamo-launchpad')" style="color:#bb9af7;">github.com/imFluxray/gamo-launchpad</a></li>
                                <li>Run the installer—it will replace the old version and keep your settings.</li>
                            </ol>
                        </div>
                    </div>
                `;
            } else if (!sessionStorage.getItem('gamo_version_warning_shown')) {
                // Show floating warning once per session
                const warningDiv = document.createElement('div');
                warningDiv.style.cssText = `
                    position: fixed; top: 0; left: 0; width: 100%; background: #ff9e64; color: #1a1b26; text-align: center; padding: 12px; font-weight: bold; z-index: 999999; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                `;
                warningDiv.innerHTML = `
                    ⚠️ Update Available: You are using an outdated version. You have ${daysLeft} day(s) left to use Gamo before updates are forced. 
                    <button style="margin-left: 1rem; padding: 4px 12px; border: none; background: #1a1b26; color: #ff9e64; border-radius: 4px; cursor: pointer; font-weight: bold;" onclick="this.parentElement.remove(); sessionStorage.setItem('gamo_version_warning_shown', 'true')">Dismiss</button>
                    <button style="margin-left: 0.5rem; padding: 4px 12px; border: none; background: #1a1b26; color: white; border-radius: 4px; cursor: pointer; font-weight: bold;" onclick="require('electron').shell.openExternal('https://github.com/imFluxray/gamo-launchpad')">Get Update</button>
                `;
                document.body.prepend(warningDiv);
            }
        } else if (requiredVersion === DESKTOP_APP_VERSION) {
            // Version matches, clear mismatch timer
            localStorage.removeItem('gamo_version_mismatch_date');
            sessionStorage.removeItem('gamo_version_warning_shown');
        }
    } catch (err) {
        console.warn('⚠️ Version check error:', err);
    }
})();
