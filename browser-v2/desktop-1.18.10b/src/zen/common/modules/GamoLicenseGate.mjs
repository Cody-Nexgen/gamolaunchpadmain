// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

/**
 * GamoLicenseGate - IMMEDIATE license check that blocks ALL browser content
 * until a valid license code is entered and validated against the Gamo API.
 *
 * This module runs BEFORE any other browser initialization. No tabs, no UI,
 * no content loads until the license is verified.
 */

const GAMO_LICENSE_API = "https://api.gamo.app/api/verify-code";
const GAMO_PREF_VALIDATED = "gamo.license.validated";
const GAMO_PREF_KEY = "gamo.license.key";

export class GamoLicenseGate {
  static #overlay = null;
  static #resolveGate = null;

  /**
   * Main entry point. Returns a Promise that resolves to `true`
   * only when a valid license is confirmed.
   */
  static async check() {
    // If already validated in a previous session, skip the gate
    try {
      const validated = Services.prefs.getBoolPref(GAMO_PREF_VALIDATED, false);
      if (validated) {
        const storedKey = Services.prefs.getStringPref(GAMO_PREF_KEY, "");
        if (storedKey.length > 0) {
          return true;
        }
      }
    } catch (e) {
      // Pref doesn't exist yet, show gate
    }

    // Block everything and show the license gate
    return new Promise((resolve) => {
      GamoLicenseGate.#resolveGate = resolve;
      GamoLicenseGate.#createOverlay();
    });
  }

  static #createOverlay() {
    // Hide all browser elements
    for (const element of document.getElementById("browser").children) {
      element.style.display = "none";
    }

    const overlay = document.createElement("div");
    overlay.id = "gamo-license-gate";
    overlay.innerHTML = `
      <div class="gamo-gate-card">
        <div class="gamo-gate-logo-container">
          <div class="gamo-gate-logo-glow"></div>
          <div class="gamo-gate-logo">G</div>
        </div>
        <h1 class="gamo-gate-title">GAMO BROWSER</h1>
        <p class="gamo-gate-subtitle">Private Access Required</p>
        <p class="gamo-gate-desc">Enter your license code to continue. Generate one via our Discord.</p>
        <div class="gamo-gate-input-wrapper">
          <input
            type="text"
            id="gamo-gate-code"
            class="gamo-gate-input"
            placeholder="XXXX-XXXX-XXXX-XXXX"
            maxlength="19"
            autocomplete="off"
            spellcheck="false"
          />
          <div class="gamo-gate-input-border"></div>
        </div>
        <button id="gamo-gate-verify" class="gamo-gate-button">
          <span class="gamo-gate-button-text">Verify License</span>
          <span class="gamo-gate-button-loader" style="display:none;">
            <span class="gamo-gate-spinner"></span>
          </span>
        </button>
        <div id="gamo-gate-message" class="gamo-gate-message"></div>
      </div>
      <div class="gamo-gate-particles"></div>
    `;

    document.documentElement.appendChild(overlay);
    GamoLicenseGate.#overlay = overlay;

    // Setup input formatting
    const input = overlay.querySelector("#gamo-gate-code");
    input.addEventListener("input", GamoLicenseGate.#handleInput);
    input.addEventListener("paste", GamoLicenseGate.#handlePaste);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        GamoLicenseGate.#verify();
      }
    });

    // Setup verify button
    overlay.querySelector("#gamo-gate-verify").addEventListener("click", () => {
      GamoLicenseGate.#verify();
    });

    // Create particle effects
    GamoLicenseGate.#createParticles(overlay.querySelector(".gamo-gate-particles"));

    // Focus input after a short delay for animation
    setTimeout(() => {
      input.focus();
    }, 500);

    // Animate in
    requestAnimationFrame(() => {
      overlay.classList.add("gamo-gate-visible");
    });
  }

  static #handleInput(e) {
    let val = e.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    if (val.length > 16) val = val.substring(0, 16);
    const parts = [];
    for (let i = 0; i < val.length; i += 4) {
      parts.push(val.substring(i, Math.min(i + 4, val.length)));
    }
    e.target.value = parts.join("-");
  }

  static #handlePaste(e) {
    e.preventDefault();
    const text = (e.clipboardData || window.clipboardData).getData("text");
    const clean = text.replace(/[^a-zA-Z0-9]/g, "").substring(0, 16).toUpperCase();
    const parts = [];
    for (let i = 0; i < clean.length; i += 4) {
      parts.push(clean.substring(i, Math.min(i + 4, clean.length)));
    }
    e.target.value = parts.join("-");
  }

  static async #verify() {
    const input = GamoLicenseGate.#overlay.querySelector("#gamo-gate-code");
    const button = GamoLicenseGate.#overlay.querySelector("#gamo-gate-verify");
    const messageDiv = GamoLicenseGate.#overlay.querySelector("#gamo-gate-message");
    const buttonText = button.querySelector(".gamo-gate-button-text");
    const buttonLoader = button.querySelector(".gamo-gate-button-loader");

    const code = input.value.trim();
    if (!code || code.replace(/-/g, "").length < 16) {
      messageDiv.textContent = "Please enter a complete license code.";
      messageDiv.className = "gamo-gate-message gamo-gate-error";
      GamoLicenseGate.#shakeInput(input);
      return;
    }

    // Show loading
    buttonText.style.display = "none";
    buttonLoader.style.display = "inline-flex";
    button.disabled = true;
    input.disabled = true;
    messageDiv.textContent = "";
    messageDiv.className = "gamo-gate-message";

    try {
      const response = await fetch(GAMO_LICENSE_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      if (response.ok && (data.valid || data.success)) {
        // SUCCESS — store license and proceed
        Services.prefs.setBoolPref(GAMO_PREF_VALIDATED, true);
        Services.prefs.setStringPref(GAMO_PREF_KEY, code);

        messageDiv.textContent = "Access Granted!";
        messageDiv.className = "gamo-gate-message gamo-gate-success";

        GamoLicenseGate.#overlay.classList.add("gamo-gate-success-state");

        // Animate out after brief delay
        setTimeout(() => {
          GamoLicenseGate.#removeOverlay();
        }, 1200);
      } else {
        messageDiv.textContent = data.error || "Invalid license code.";
        messageDiv.className = "gamo-gate-message gamo-gate-error";
        GamoLicenseGate.#shakeInput(input);
      }
    } catch (error) {
      console.error("Gamo License Gate: Verification error", error);
      messageDiv.textContent = "Connection error. Check your internet and try again.";
      messageDiv.className = "gamo-gate-message gamo-gate-error";
    } finally {
      buttonText.style.display = "";
      buttonLoader.style.display = "none";
      button.disabled = false;
      input.disabled = false;
    }
  }

  static #shakeInput(input) {
    input.classList.add("gamo-gate-shake");
    setTimeout(() => input.classList.remove("gamo-gate-shake"), 600);
  }

  static #removeOverlay() {
    const overlay = GamoLicenseGate.#overlay;
    overlay.classList.add("gamo-gate-exit");

    setTimeout(() => {
      // Restore browser elements
      for (const element of document.getElementById("browser").children) {
        element.style.removeProperty("display");
      }
      overlay.remove();
      GamoLicenseGate.#overlay = null;

      // Resolve the gate promise
      if (GamoLicenseGate.#resolveGate) {
        GamoLicenseGate.#resolveGate(true);
        GamoLicenseGate.#resolveGate = null;
      }
    }, 600);
  }

  static #createParticles(container) {
    for (let i = 0; i < 30; i++) {
      const particle = document.createElement("div");
      particle.className = "gamo-gate-particle";
      particle.style.setProperty("--x", `${Math.random() * 100}%`);
      particle.style.setProperty("--y", `${Math.random() * 100}%`);
      particle.style.setProperty("--size", `${2 + Math.random() * 4}px`);
      particle.style.setProperty("--duration", `${3 + Math.random() * 7}s`);
      particle.style.setProperty("--delay", `${Math.random() * 5}s`);
      container.appendChild(particle);
    }
  }
}

export default GamoLicenseGate;
