(function () {
  const BLANK_MODE_KEY = "gamo_open_in_blank";
  const AUTO_LAUNCH_KEY = "gamo_blank_auto_launch_done";
  const nativeOpen = window.open.bind(window);

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function getCloakConfig() {
    const name = localStorage.getItem("name") || "My Drive - Google Drive";
    const icon =
      localStorage.getItem("icon") ||
      "https://ssl.gstatic.com/docs/doclist/images/drive_2022q3_32dp.png";

    return { name, icon };
  }

  function resolveTargetUrl(targetUrl) {
    try {
      return new URL(targetUrl, window.location.href).toString();
    } catch {
      return targetUrl;
    }
  }

  function buildBlankDocument(targetUrl) {
    const { name, icon } = getCloakConfig();
    const resolvedUrl = resolveTargetUrl(targetUrl);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="referrer" content="no-referrer">
  <title>${escapeHtml(name)}</title>
  <link rel="icon" href="${escapeHtml(icon)}">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; overflow: hidden; background: #0a0a0a; }
    iframe {
      width: 100vw;
      height: 100vh;
      border: none;
      position: fixed;
      inset: 0;
      background: #0a0a0a;
    }
  </style>
</head>
<body>
  <iframe src="${escapeHtml(resolvedUrl)}" referrerpolicy="no-referrer" allowfullscreen></iframe>
</body>
</html>`;
  }

  function openInAboutBlank(targetUrl, options = {}) {
    const popup = nativeOpen("about:blank", options.target || "_blank");
    if (!popup || popup.closed || typeof popup.closed === "undefined") {
      return null;
    }

    popup.document.open();
    popup.document.write(buildBlankDocument(targetUrl));
    popup.document.close();

    if (options.focus !== false) {
      popup.focus();
    }

    if (options.redirectCurrent) {
      window.location.replace(
        options.redirectCurrent === true ? "about:blank" : options.redirectCurrent,
      );
    }

    return popup;
  }

  function shouldUseBlankMode() {
    return localStorage.getItem(BLANK_MODE_KEY) === "true";
  }

  function setBlankPreference(enabled) {
    const value = enabled ? "true" : "false";
    localStorage.setItem(BLANK_MODE_KEY, value);
    localStorage.setItem("ab", value);
  }

  function isInsideAboutBlankWrapper() {
    try {
      return window.top !== window && window.top.location.href.startsWith("about:blank");
    } catch {
      return false;
    }
  }

  function hasAutoLaunchAttempted() {
    try {
      return sessionStorage.getItem(AUTO_LAUNCH_KEY) === "true";
    } catch {
      return false;
    }
  }

  function markAutoLaunchAttempted() {
    try {
      sessionStorage.setItem(AUTO_LAUNCH_KEY, "true");
    } catch {}
  }

  function clearAutoLaunchAttempt() {
    try {
      sessionStorage.removeItem(AUTO_LAUNCH_KEY);
    } catch {}
  }

  window.GamoBlank = {
    openInAboutBlank,
    shouldUseBlankMode,
    setBlankPreference,
    isInsideAboutBlankWrapper,
    hasAutoLaunchAttempted,
    markAutoLaunchAttempted,
    clearAutoLaunchAttempt,
  };

  window.open = function (url, target, features) {
    const finalTarget = target || "_blank";
    if (
      shouldUseBlankMode() &&
      finalTarget === "_blank" &&
      typeof url === "string" &&
      url &&
      !url.startsWith("about:blank") &&
      !url.startsWith("javascript:")
    ) {
      return openInAboutBlank(url, { target: finalTarget, features });
    }

    return nativeOpen(url, target, features);
  };
})();
