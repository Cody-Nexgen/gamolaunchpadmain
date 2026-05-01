// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

/**
 * GamoProxy - Built-in proxy configuration for Gamo Browser.
 * Manages Firefox network proxy settings programmatically via Services.prefs.
 */

const GAMO_PROXY_PREFS = {
  enabled: "gamo.proxy.enabled",
  server: "gamo.proxy.server",
  port: "gamo.proxy.port",
  type: "gamo.proxy.type", // "http", "socks5"
};

const FIREFOX_PROXY_PREFS = {
  type: "network.proxy.type",
  http: "network.proxy.http",
  httpPort: "network.proxy.http_port",
  ssl: "network.proxy.ssl",
  sslPort: "network.proxy.ssl_port",
  socks: "network.proxy.socks",
  socksPort: "network.proxy.socks_port",
  socksVersion: "network.proxy.socks_version",
  noProxiesOn: "network.proxy.no_proxies_on",
};

export class GamoProxy {
  static #observer = null;

  static init() {
    // Set defaults if not already set
    GamoProxy.#ensureDefaults();

    // Apply proxy settings if enabled
    if (GamoProxy.isEnabled()) {
      GamoProxy.apply();
    }

    // Watch for changes to Gamo proxy prefs
    GamoProxy.#observer = {
      observe(_subject, _topic, data) {
        if (data.startsWith("gamo.proxy.")) {
          if (GamoProxy.isEnabled()) {
            GamoProxy.apply();
          } else {
            GamoProxy.disable();
          }
        }
      },
    };

    for (const pref of Object.values(GAMO_PROXY_PREFS)) {
      Services.prefs.addObserver(pref, GamoProxy.#observer);
    }
  }

  static #ensureDefaults() {
    try {
      Services.prefs.getBoolPref(GAMO_PROXY_PREFS.enabled);
    } catch {
      Services.prefs.setBoolPref(GAMO_PROXY_PREFS.enabled, false);
    }
    try {
      Services.prefs.getStringPref(GAMO_PROXY_PREFS.server);
    } catch {
      Services.prefs.setStringPref(GAMO_PROXY_PREFS.server, "");
    }
    try {
      Services.prefs.getIntPref(GAMO_PROXY_PREFS.port);
    } catch {
      Services.prefs.setIntPref(GAMO_PROXY_PREFS.port, 8080);
    }
    try {
      Services.prefs.getStringPref(GAMO_PROXY_PREFS.type);
    } catch {
      Services.prefs.setStringPref(GAMO_PROXY_PREFS.type, "http");
    }
  }

  static isEnabled() {
    return Services.prefs.getBoolPref(GAMO_PROXY_PREFS.enabled, false);
  }

  static getConfig() {
    return {
      server: Services.prefs.getStringPref(GAMO_PROXY_PREFS.server, ""),
      port: Services.prefs.getIntPref(GAMO_PROXY_PREFS.port, 8080),
      type: Services.prefs.getStringPref(GAMO_PROXY_PREFS.type, "http"),
    };
  }

  static apply() {
    const config = GamoProxy.getConfig();
    if (!config.server) {
      console.warn("GamoProxy: No proxy server configured.");
      return;
    }

    // Set Firefox to manual proxy configuration (type 1)
    Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.type, 1);

    if (config.type === "socks5") {
      // SOCKS5 proxy
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.socks, config.server);
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.socksPort, config.port);
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.socksVersion, 5);
      // Clear HTTP/SSL proxy
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.http, "");
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.httpPort, 0);
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.ssl, "");
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.sslPort, 0);
    } else {
      // HTTP/HTTPS proxy
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.http, config.server);
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.httpPort, config.port);
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.ssl, config.server);
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.sslPort, config.port);
      // Clear SOCKS proxy
      Services.prefs.setStringPref(FIREFOX_PROXY_PREFS.socks, "");
      Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.socksPort, 0);
    }

    // Default bypass list
    Services.prefs.setStringPref(
      FIREFOX_PROXY_PREFS.noProxiesOn,
      "localhost, 127.0.0.1"
    );

    console.log(`GamoProxy: Applied ${config.type} proxy → ${config.server}:${config.port}`);
  }

  static disable() {
    // Reset to no proxy (type 0 = direct connection)
    Services.prefs.setIntPref(FIREFOX_PROXY_PREFS.type, 0);
    console.log("GamoProxy: Disabled, using direct connection.");
  }

  static toggle() {
    const current = GamoProxy.isEnabled();
    Services.prefs.setBoolPref(GAMO_PROXY_PREFS.enabled, !current);
  }

  static setServer(server, port, type = "http") {
    Services.prefs.setStringPref(GAMO_PROXY_PREFS.server, server);
    Services.prefs.setIntPref(GAMO_PROXY_PREFS.port, port);
    Services.prefs.setStringPref(GAMO_PROXY_PREFS.type, type);
  }

  static destroy() {
    if (GamoProxy.#observer) {
      for (const pref of Object.values(GAMO_PROXY_PREFS)) {
        Services.prefs.removeObserver(pref, GamoProxy.#observer);
      }
      GamoProxy.#observer = null;
    }
  }
}

export default GamoProxy;
