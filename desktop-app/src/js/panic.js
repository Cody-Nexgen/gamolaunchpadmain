/* Panic Key Logic */
document.addEventListener('DOMContentLoaded', () => {
    // Init Panic Overlay
    if (!document.getElementById('panic-overlay')) {
        const panicOverlay = document.createElement('div');
        panicOverlay.id = 'panic-overlay';
        panicOverlay.style.cssText = 'display:none; position:fixed; top:0; left:0; width:100vw; height:100vh; z-index:2147483647; background:#fff;';
        panicOverlay.innerHTML = '<iframe id="panic-iframe" style="width:100%; height:100%; border:none;" allow="fullscreen"></iframe>';
        document.body.appendChild(panicOverlay);
    }
    
    // Load Settings
    let panicKey = localStorage.getItem('panicKey') || 'F1';
    let panicKeyCode = localStorage.getItem('panicKeyCode'); // Optional
    let panicRedirectUrl = localStorage.getItem('panicRedirectUrl') || 'https://classroom.google.com';

    // Panic action function
    function triggerPanic() {
        console.log('[Panic Key] TRIGGERED!');
        const overlay = document.getElementById('panic-overlay');
        const iframe = document.getElementById('panic-iframe');
        
        if (overlay.style.display === 'none') {
            overlay.style.display = 'block';
            iframe.src = panicRedirectUrl;
            iframe.focus();
        } else {
            overlay.style.display = 'none';
            iframe.src = 'about:blank';
        }
    }

    // Global Key Listener with CAPTURING phase to catch before iframes
    window.addEventListener('keydown', (e) => {
        // Don't trigger if typing in input fields (except when panic overlay is shown)
        const active = document.activeElement;
        const inInput = active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
        if (inInput && document.getElementById('panic-overlay').style.display === 'none') {
            return;
        }

        if ((panicKeyCode && e.code === panicKeyCode) || (panicKey && e.key === panicKey)) {
            e.preventDefault();
            e.stopPropagation();
            triggerPanic();
        }
    }, true); // CAPTURING phase

    // Also listen for keyboard messages from iframes
    window.addEventListener('message', (e) => {
        if (e.data && e.data.type === 'panicKey' && e.data.key === panicKey) {
            triggerPanic();
        }
    });
});
