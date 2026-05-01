// Window Controls for Tauri
// Uses global __TAURI__ injection

document.addEventListener('DOMContentLoaded', () => {
  // Safely get appWindow - Tauri v2 uses getCurrent()
  const getAppWindow = () => {
    try {
      if (window.__TAURI__?.window?.getCurrent) {
        return window.__TAURI__.window.getCurrent();
      }
      // Fallback for older API
      if (window.__TAURI__?.window?.appWindow) {
        return window.__TAURI__.window.appWindow;
      }
    } catch (e) {
      console.warn('Tauri window API not available:', e);
    }
    return null;
  };

  const appWindow = getAppWindow();
  if (!appWindow) {
    // console.warn('No Tauri window available');
    return;
  }

  document.getElementById('titlebar-minimize')?.addEventListener('click', () => {
    appWindow.minimize();
  });

  document.getElementById('titlebar-maximize')?.addEventListener('click', async () => {
    try {
      if (await appWindow.isMaximized()) {
        appWindow.unmaximize();
      } else {
        appWindow.maximize();
      }
    } catch (e) {
      console.warn('Maximize/unmaximize failed:', e);
    }
  });

  document.getElementById('titlebar-close')?.addEventListener('click', () => {
    appWindow.close();
  });
});
