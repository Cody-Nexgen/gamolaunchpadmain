// Tauri Store Wrapper - Provides persistent storage using tauri-plugin-store
const invoke = window.__TAURI__ ? window.__TAURI__.core.invoke : null;
const STORE_PATH = "settings.json";
let storeRid = null;
let initPromise = null;

// Initialize the store
async function initStore() {
    if (!invoke) return;
    
    // De-duplicate inits
    if (initPromise) return initPromise;
    
    initPromise = (async () => {
        try {
            const result = await invoke("plugin:store|load", { path: STORE_PATH });
            if (result && typeof result === 'object' && result.rid) {
                storeRid = result.rid;
            } else if (result) {
                storeRid = result;
            }
            console.log('[Store] Loaded, RID:', storeRid);
        } catch (e) {
            console.error('[Store] Failed to load store:', e);
            storeRid = null;
        } finally {
            initPromise = null; // Allow retry
        }
    })();
    return initPromise;
}

// Ensure store is loaded before operation
async function ensureStore() {
    if (!invoke) return;
    if (!storeRid) {
        console.log('[Store] RID missing, attempting auto-init...');
        await initStore();
        if (!storeRid) throw new Error("Store failed to initialize (RID missing)");
    }
}

// Get a value from store
async function storeGet(key) {
    if (!invoke) return localStorage.getItem(key);
    
    try {
        // Try to ensure store is loaded. If it fails, catch block uses localStorage.
        await ensureStore();
        
        const val = await invoke("plugin:store|get", { rid: storeRid, key: key });
        return val;
    } catch (e) {
        console.warn(`[Store] Error getting ${key} (using fallback):`, e.message);
        return localStorage.getItem(key);
    }
}

async function storeSet(key, value) {
    if (!invoke) {
        localStorage.setItem(key, value);
        return;
    }
    
    try {
        await ensureStore();
        await invoke("plugin:store|set", { rid: storeRid, key: key, value: value });
        await invoke("plugin:store|save", { rid: storeRid });
    } catch (e) {
        console.error(`[Store] Error setting ${key}:`, e);
        localStorage.setItem(key, value);
    }
}

async function storeDelete(key) {
    if (!invoke) {
         localStorage.removeItem(key);
         return;
    }
    try {
        await ensureStore();
        await invoke("plugin:store|delete", { rid: storeRid, key: key });
        await invoke("plugin:store|save", { rid: storeRid });
    } catch (e) {
        console.error(`[Store] Error deleting ${key}:`, e);
        localStorage.removeItem(key);
    }
}
// Export to window for global access
window.storeGet = storeGet;
window.storeSet = storeSet;
window.storeDelete = storeDelete;
window.initStore = initStore;

// Auto-initialize
initStore();
