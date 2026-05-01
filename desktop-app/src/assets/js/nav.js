// nav.js - Shell-aware navigation for music persistence
// This script ensures all navigation happens within the shell's iframe
// so the music player never reloads

(function() {
    'use strict';
    
    // Check if we're inside the shell's iframe
    function isInShell() {
        try {
            // If window.parent has navigateTo, we're in the shell
            return window.parent !== window && typeof window.parent.navigateTo === 'function';
        } catch (e) {
            return false;
        }
    }
    
    // Check if we ARE the shell
    function isShell() {
        return document.getElementById('content-frame') !== null;
    }
    
    // Navigate to a path - works from anywhere
    window.goTo = function(path) {
        // Don't navigate if path is empty
        if (!path) return;
        
        // If we're in the shell's iframe, tell the parent to navigate
        if (isInShell()) {
            window.parent.navigateTo(path);
            return;
        }
        
        // If we're the shell itself, navigate the iframe
        if (isShell()) {
            window.navigateTo(path);
            return;
        }
        
        // We're standalone (not in shell) - redirect to shell with hash path
        // This ensures the shell loads and then navigates to the right page
        
        // TAURI DESKTOP MODIFICATION: 
        // In Desktop, we DO NOT use the shell because we have no iframe.
        // We navigate directly.
        window.location.href = path;
    };
    
    // Auto-redirect to shell if loaded standalone (except for special pages)
    function ensureInShell() {
       // Disabled for Desktop
       return;
    }
    
    // Disabled: Auto-redirect was causing navigation loops on Vercel
    // Run on DOMContentLoaded
    // if (document.readyState === 'loading') {
    //     document.addEventListener('DOMContentLoaded', ensureInShell);
    // } else {
    //     ensureInShell();
    // }
})();
