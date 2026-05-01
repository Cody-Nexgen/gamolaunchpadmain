/* Gamo Browser Core Logic */

class BrowserManager {
    constructor() {
        this.tabs = [];
        this.activeTabId = null;
        this.nextTabId = 1;
        this.islands = {}; 
        this.settings = {
            forceDark: localStorage.getItem('forceDark') === 'true',
            engine: localStorage.getItem('enginename') || 'DuckDuckGo'
        };
        
        try {
            this.history = JSON.parse(localStorage.getItem('smartHistory')) || [];
        } catch(e) { this.history = []; }

        this.init();
    }

    init() {
        const addBtn = document.getElementById('btn-add-tab');
        if(addBtn) addBtn.addEventListener('click', () => this.createTab());
        
        const urlInput = document.getElementById('url-input');
        if(urlInput) urlInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') this.navigateActiveTab(e.target.value);
        });
        
        this.createTab();
        this.initSidebar();
        this.initShortcuts();
        this.initContextMenu();
    }
    
    initShortcuts() {
        window.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 't') {
                e.preventDefault();
                this.createTab();
            } else if (e.ctrlKey && e.key === 'w') {
                e.preventDefault();
                if(this.activeTabId) this.closeTab(this.activeTabId);
            } else if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                // Reload active iframe
                if(this.activeTabId) {
                    const frame = document.getElementById(`frame-${this.activeTabId}`);
                    if(frame) frame.contentWindow.location.reload();
                }
            }
        });
    }
    
    initContextMenu() {
        // Simple Custom Context Menu
        const menu = document.createElement('div');
        menu.className = 'custom-context-menu';
        menu.style.display = 'none';
        menu.innerHTML = `
            <div class="ctx-item" onclick="browserManager.createTab()">New Tab</div>
            <div class="ctx-item" onclick="if(browserManager.activeTabId) browserManager.closeTab(browserManager.activeTabId)">Close Tab</div>
            <div class="ctx-sep"></div>
            <div class="ctx-item" onclick="location.reload()">Reload App</div>
        `;
        document.body.appendChild(menu);
        
        document.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            menu.style.display = 'block';
            menu.style.left = e.pageX + 'px';
            menu.style.top = e.pageY + 'px';
        });
        
        document.addEventListener('click', () => menu.style.display = 'none');
    }
    
    initSidebar() {
        document.querySelectorAll('.sidebar-icon.workspace').forEach(el => {
            el.addEventListener('click', () => {
                document.querySelectorAll('.sidebar-icon.workspace').forEach(i => i.classList.remove('active'));
                el.classList.add('active');
            });
        });
        
        const btns = {
            'Discord': 'discord.com/app',
            'WhatsApp': 'web.whatsapp.com',
        };
        
        Object.entries(btns).forEach(([title, url]) => {
            const btn = document.querySelector(`.sidebar-icon[title="${title}"]`);
            if(btn) btn.onclick = () => this.createTab(url);
        });
        
        const musicBtn = document.querySelector('.sidebar-icon[title="Music Player"]');
        if (musicBtn) {
            musicBtn.addEventListener('click', () => {
                const player = document.querySelector('.music-player');
                if (player) {
                    player.classList.toggle('hidden');
                    const isHidden = player.classList.contains('hidden');
                    musicBtn.classList.toggle('active', !isHidden);
                } else if (!document.getElementById('music-player-script')) {
                    musicBtn.classList.add('active');
                    const s = document.createElement('script');
                    s.id = 'music-player-script';
                    s.src = '/assets/js/music-player.js';
                    document.body.appendChild(s);
                }
            });
        }
        
        // Favorites - Sidebar Toggle
        const favBtn = document.getElementById('favorites-btn');
        if (favBtn) {
            favBtn.addEventListener('click', () => {
                this.toggleFavoritesPanel();
            });
        }
        
        // URL Bar Star - Add/Remove Favorite
        const starBtn = document.querySelector('.url-bar-container .fa-star');
        if (starBtn) {
            starBtn.addEventListener('click', () => {
                const tab = this.tabs.find(t => t.id === this.activeTabId);
                if (!tab || !tab.url) return;
                
                this.toggleFavorite(tab.title, tab.url);
                this.updateStarState();
            });
        }
        
        // Window Controls
        const { appWindow } = window.__TAURI__.window;
        document.getElementById('titlebar-minimize')?.addEventListener('click', () => appWindow.minimize());
        document.getElementById('titlebar-maximize')?.addEventListener('click', () => appWindow.toggleMaximize());
        document.getElementById('titlebar-close')?.addEventListener('click', () => appWindow.close());

        // Tab Search
        const tabSearchBtn = document.querySelector('.extra-btn[title="Search Tabs"]');
        if (tabSearchBtn) {
            tabSearchBtn.addEventListener('click', () => this.toggleTabSearch());
        }
    }
    
    // Tab Search UI
    toggleTabSearch() {
        let panel = document.getElementById('tab-search-panel');
        if (panel) {
            panel.remove();
            return;
        }
        
        panel = document.createElement('div');
        panel.id = 'tab-search-panel';
        panel.style.cssText = `
            position: fixed; top: 40px; right: 140px; width: 300px; max-height: 400px;
            background: rgba(20,20,20,0.95); border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px; z-index: 10000; padding: 12px;
            display: flex; flex-direction: column; gap: 8px;
            box-shadow: 0 5px 20px rgba(0,0,0,0.5); backdrop-filter: blur(10px);
        `;
        
        const input = document.createElement('input');
        input.placeholder = "Search open tabs...";
        input.style.cssText = `
            width: 100%; background: rgba(255,255,255,0.1); border: none;
            padding: 8px 12px; border-radius: 6px; color: #fff; outline: none;
        `;
        input.focus();
        
        const list = document.createElement('div');
        list.style.cssText = `flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;`;
        
        const render = (query = '') => {
            list.innerHTML = '';
            const matches = this.tabs.filter(t => t.title.toLowerCase().includes(query.toLowerCase()) || t.url.toLowerCase().includes(query.toLowerCase()));
            
            matches.forEach(t => {
                const item = document.createElement('div');
                item.style.cssText = `
                    padding: 8px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 8px;
                    background: ${t.id === this.activeTabId ? 'rgba(139, 92, 246, 0.2)' : 'transparent'};
                `;
                item.onmouseover = () => { if(t.id !== this.activeTabId) item.style.background = 'rgba(255,255,255,0.1)'; };
                item.onmouseout = () => { if(t.id !== this.activeTabId) item.style.background = 'transparent'; };
                item.onclick = () => {
                    this.switchTab(t.id);
                    panel.remove();
                };
                
                const icon = t.favicon || `https://www.google.com/s2/favicons?domain=${new URL(t.url).hostname}`;
                item.innerHTML = `
                    <img src="${icon}" style="width:16px; height:16px; border-radius:2px;">
                    <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:13px;">${t.title}</span>
                `;
                list.appendChild(item);
            });
        };
        
        input.oninput = (e) => render(e.target.value);
        render();
        
        panel.appendChild(input);
        panel.appendChild(list);
        document.body.appendChild(panel);
        
        // Close on click outside
        const closeHandler = (e) => {
            if (!panel.contains(e.target) && !tabSearchBtn.contains(e.target)) {
                panel.remove();
                document.removeEventListener('click', closeHandler);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler), 10);
    }
    
    // Favorites Logic
    toggleFavorite(title, url) {
        let favs = JSON.parse(localStorage.getItem('gamoFavorites') || '[]');
        const existingIdx = favs.findIndex(f => f.url === url);
        
        if (existingIdx >= 0) {
            favs.splice(existingIdx, 1);
        } else {
            favs.push({ title, url, date: Date.now() });
        }
        
        localStorage.setItem('gamoFavorites', JSON.stringify(favs));
        this.renderFavoritesPanel(); // Refresh if open
        this.updateStarState();
    }
    
    updateStarState() {
        const starBtn = document.querySelector('.url-bar-container .fa-star');
        if (!starBtn || !this.activeTabId) return;
        
        const tab = this.tabs.find(t => t.id === this.activeTabId);
        if (!tab || !tab.url) {
            starBtn.className = 'fa-regular fa-star';
            starBtn.style.color = '';
            starBtn.style.opacity = '0.5';
            return;
        }
        
        const favs = JSON.parse(localStorage.getItem('gamoFavorites') || '[]');
        const isFav = favs.some(f => f.url === tab.url);
        
        if (isFav) {
            starBtn.className = 'fa-solid fa-star';
            starBtn.style.color = '#F59E0B'; // Amber/Gold
            starBtn.style.opacity = '1';
        } else {
            starBtn.className = 'fa-regular fa-star';
            starBtn.style.color = '';
            starBtn.style.opacity = '0.5';
        }
    }
    
    toggleFavoritesPanel() {
        let panel = document.getElementById('favorites-panel');
        if (panel) {
            if (panel.style.display === 'none') {
                panel.style.display = 'block';
                this.renderFavoritesPanel();
                document.getElementById('favorites-btn').classList.add('active');
            } else {
                panel.style.display = 'none';
                document.getElementById('favorites-btn').classList.remove('active');
            }
        } else {
            // Create Panel
            panel = document.createElement('div');
            panel.id = 'favorites-panel';
            panel.style.cssText = `
                position: fixed;
                left: 60px;
                bottom: 80px;
                width: 250px;
                max-height: 400px;
                background: rgba(20, 20, 20, 0.95);
                border: 1px solid rgba(255,255,255,0.1);
                border-radius: 12px;
                display: block;
                z-index: 10000;
                padding: 12px;
                overflow-y: auto;
                box-shadow: 0 5px 20px rgba(0,0,0,0.5);
                backdrop-filter: blur(10px);
            `;
            document.body.appendChild(panel);
            this.renderFavoritesPanel();
            document.getElementById('favorites-btn').classList.add('active');
            
            // Close on click outside
            document.addEventListener('click', (e) => {
                if (!panel.contains(e.target) && !document.getElementById('favorites-btn').contains(e.target)) {
                    panel.style.display = 'none';
                    document.getElementById('favorites-btn').classList.remove('active');
                }
            });
        }
    }
    
    renderFavoritesPanel() {
        const panel = document.getElementById('favorites-panel');
        if (!panel) return;
        
        const favs = JSON.parse(localStorage.getItem('gamoFavorites') || '[]');
        
        if (favs.length === 0) {
            panel.innerHTML = '<div style="color:#888; text-align:center; padding:20px; font-size:13px;">No favorites yet.<br>Click the star in the address bar!</div>';
            return;
        }
        
        panel.innerHTML = '<div style="font-weight:600; margin-bottom:10px; padding-bottom:5px; border-bottom:1px solid rgba(255,255,255,0.1);">Favorites</div>';
        
        favs.forEach(fav => {
            const item = document.createElement('div');
            item.style.cssText = `
                padding: 8px;
                border-radius: 6px;
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 8px;
                transition: background 0.2s;
            `;
            item.onmouseover = () => item.style.background = 'rgba(255,255,255,0.1)';
            item.onmouseout = () => item.style.background = 'transparent';
            item.onclick = () => {
                this.navigateActiveTab(fav.url);
                panel.style.display = 'none';
            };
            
            const icon = `https://www.google.com/s2/favicons?domain=${new URL(fav.url).hostname}`;
            item.innerHTML = `
                <img src="${icon}" style="width:16px; height:16px;">
                <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; font-size:13px;">${fav.title || fav.url}</span>
                <i class="fa-solid fa-times" style="color:#666; font-size:12px; padding:4px;"></i>
            `;
            
            item.querySelector('.fa-times').onclick = (e) => {
                e.stopPropagation();
                this.toggleFavorite(fav.title, fav.url);
            };
            
            panel.appendChild(item);
        });
    }

    createTab(url = null) {
        const id = this.nextTabId++;
        const tab = {
            id,
            url: url || 'about:newtab',
            title: 'New Tab',
            favicon: '',
            domain: null
        };
        
        // Insert new tab RIGHT after current active tab
        const activeIdx = this.tabs.findIndex(t => t.id === this.activeTabId);
        if (activeIdx >= 0) {
            this.tabs.splice(activeIdx + 1, 0, tab);
        } else {
            this.tabs.push(tab);
        }
        
        const container = document.getElementById('web-container');
        if (!container) return;

        const ntp = document.getElementById('ntp-template').cloneNode(true);
        ntp.id = `ntp-${id}`;
        ntp.removeAttribute('style'); 
        ntp.style.display = 'none'; 
        container.appendChild(ntp);
        
        const iframe = document.createElement('iframe');
        iframe.className = 'browser-frame';
        iframe.id = `frame-${id}`;
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        iframe.style.display = 'none';
        iframe.src = 'about:blank'; // CRITICAL: Prevent recursion by explicit blank
        container.appendChild(iframe);
        
        if (url) {
            this.navigateTab(id, url);
        } else {
            this.updateTabUI(id);
        }
        
        this.switchTab(id);
        this.updateIslandVisuals();
        
        return id;
    }

    closeTab(id) {
        const idx = this.tabs.findIndex(t => t.id === id);
        if (idx === -1) return;
        
        const frame = document.getElementById(`frame-${id}`);
        const ntp = document.getElementById(`ntp-${id}`);
        if(frame) frame.remove();
        if(ntp) ntp.remove();
        
        this.tabs.splice(idx, 1);
        
        if (this.tabs.length === 0) {
            this.createTab();
        } else if (this.activeTabId === id) {
            const newIdx = Math.max(0, idx - 1);
            this.switchTab(this.tabs[newIdx].id);
        }
        this.updateIslandVisuals();
    }

    switchTab(id) {
        this.activeTabId = id;
        this.updateIslandVisuals(); 
        this.updateStarState(); 
        
        document.querySelectorAll('.browser-frame, .ntp-container').forEach(el => {
           if (el.id !== 'ntp-template') el.style.display = 'none'; 
        });
        
        const tab = this.tabs.find(t => t.id === id);
        if (!tab) return;

        if (tab.url === 'about:newtab') {
            const ntp = document.getElementById(`ntp-${id}`);
            if(ntp) {
                ntp.style.display = 'flex';
                this.updateNTP(id);
            }
            const input = document.getElementById('url-input');
            if(input) input.value = '';
        } else {
            const frame = document.getElementById(`frame-${id}`);
            if(frame) frame.style.display = 'block';
            if (id === this.activeTabId) {
                const input = document.getElementById('url-input');
                if(input) input.value = tab.url;
                this.updateStarState();
            }
        }
    }

    navigateActiveTab(input) {
        if (!this.activeTabId) return;
        this.navigateTab(this.activeTabId, input);
    }

    navigateTab(id, input) {
        const tab = this.tabs.find(t => t.id === id);
        if (!tab) return;
        
        let url = input;
        
        // Protocol Handling
        if (input.startsWith('gamo://')) {
             const page = input.replace('gamo://', '');
             if (page === 'settings') url = '/settings-browser.html';
             else url = 'about:newtab'; // FIXED: Default to NTP, NEVER index.html
        } 
        else if (input.startsWith('/') || input.startsWith('file://') || input.startsWith('about:') || input.startsWith('http')) {
             // Block recursion: check if input matches current origin or index.html
             const currentOrigin = window.location.origin;
             if (
                 input === '/' || 
                 input.includes('/index.html') || 
                 input.includes('/onboarding.html') ||
                 input === currentOrigin ||
                 input === `${currentOrigin}/` ||
                 (input.startsWith('http') && input.includes('localhost') && input.includes('index.html'))
             ) {
                 url = 'about:newtab'; 
             } else {
                 url = input; 
             }
        } 
        else if (!input.includes('.') || input.includes(' ')) {
             // Search
             const query = encodeURIComponent(input);
             if (this.settings.engine === 'DuckDuckGo') {
                 url = `https://duckduckgo.com/?q=${query}`;
             } else if (this.settings.engine === 'Bing') {
                 url = `https://www.bing.com/search?q=${query}`;
             } else {
                 url = `https://www.google.com/search?q=${query}`;
             }
        } else if (!input.startsWith('http')) {
             url = `https://${input}`;
        }
        
        tab.url = url;
        
        // History & Domain Logic
        try {
            if (url.startsWith('http')) {
                const hostname = new URL(url).hostname;
                tab.domain = hostname.replace('www.', '');
                
                // Format Title (Capitalize first letter, remove suffix like .com if simple)
                let simpleTitle = tab.domain.split('.')[0];
                if (simpleTitle) {
                    tab.title = simpleTitle.charAt(0).toUpperCase() + simpleTitle.slice(1);
                } else {
                    tab.title = tab.domain;
                }
                
                this.addToHistory(tab.domain, url, tab.title);
            } else {
                tab.domain = 'local';
                if(url.includes('settings')) tab.title = 'Settings';
                else if(url === 'about:newtab') tab.title = 'New Tab';
            }
        } catch(e) { tab.domain = null; }
        
        if (input.toLowerCase().includes('google') && !input.includes('DuckDuckGo')) {
            if(window.showToast) window.showToast("Warning: Google blocks proxies! Use DuckDuckGo.", "warning");
            else console.warn("Google warning");
        }

        const frame = document.getElementById(`frame-${id}`);
        const ntp = document.getElementById(`ntp-${id}`);
        
        if(ntp) ntp.style.display = 'none';
        if(frame) {
            frame.style.display = 'block';
            
            // Re-enabled Proxy Logic
            if (window.getProxyUrl && url.startsWith('http')) {
                frame.src = window.getProxyUrl(url);
            } else {
                frame.src = url;
            }
            
            frame.onload = () => {
                if (this.settings.forceDark) {
                    frame.style.filter = "invert(1) hue-rotate(180deg)";
                } else {
                    frame.style.filter = "none";
                }
            };
        }
        
        this.updateTabUI(id);
        this.updateIslandVisuals();
    }

    updateTabUI(id) {
        this.updateIslandVisuals();
    }
    
    addToHistory(domain, url, formattedTitle) {
        const existing = this.history.find(h => h.domain === domain);
        if (existing) {
            existing.count++;
            existing.lastVisit = Date.now();
        } else {
            if (domain.includes('google.com') && url.includes('search?')) return;
            
            this.history.push({
                domain,
                url, 
                title: formattedTitle || domain,
                count: 1,
                lastVisit: Date.now()
            });
        }
        this.history.sort((a,b) => b.count - a.count);
        localStorage.setItem('smartHistory', JSON.stringify(this.history.slice(0, 20)));
    }
    
    updateIslandVisuals() {
        const strip = document.getElementById('tab-strip');
        if(!strip) return;
        
        strip.innerHTML = ''; 
        
        const groups = {};
        this.tabs.forEach(tab => {
            const domain = tab.domain || 'other';
            if (!groups[domain]) groups[domain] = [];
            groups[domain].push(tab);
        });

        Object.entries(groups).forEach(([domain, tabs]) => {
            if (tabs.length > 1 && domain !== 'other' && domain !== 'about:newtab' && domain !== 'local') {
                const island = document.createElement('div');
                island.className = 'tab-island';
                island.style.setProperty('--island-color', this.getDomainColor(domain));
                
                tabs.forEach(tab => island.appendChild(this.createTabElement(tab)));
                strip.appendChild(island);
            } else {
                tabs.forEach(tab => strip.appendChild(this.createTabElement(tab)));
            }
        });
        
        const addBtn = document.createElement('div');
        addBtn.className = 'sidebar-icon';
        addBtn.style.cssText = 'width:30px;height:30px;margin-left:5px;';
        addBtn.innerHTML = '<i class="fa-solid fa-plus"></i>';
        addBtn.onclick = () => this.createTab();
        strip.appendChild(addBtn);
    }
    
    createTabElement(tab) {
        const tabEl = document.createElement('div');
        tabEl.className = `browser-tab ${this.activeTabId === tab.id ? 'active' : ''}`;
        tabEl.id = `tab-${tab.id}`;
        
        let iconSrc = '';
        let iconDisplay = 'none';
        
        if (tab.url.startsWith('http')) {
            iconSrc = `https://www.google.com/s2/favicons?domain=${tab.url}`;
            iconDisplay = 'block';
        } else if (tab.title === 'Settings') {
             // Use FontAwesome via internal HTML if preferred, but img tag logic here
             // Using placeholder for internal pages isn't great with img tag
             // We'll hide img for internal
        }
        
        tabEl.innerHTML = `
            <img class="tab-favicon" src="${iconSrc}" style="width:16px;height:16px;margin-right:8px; display:${iconDisplay};">
            <span class="tab-title">${tab.title}</span>
            <span class="tab-close" style="margin-left:auto;width:16px;height:16px;display:flex;align-items:center;justify-content:center;border-radius:50%;font-size:10px;">✕</span>
        `;
        
        tabEl.onclick = () => this.switchTab(tab.id);
        tabEl.querySelector('.tab-close').onclick = (e) => {
            e.stopPropagation();
            this.closeTab(tab.id);
        };
        return tabEl;
    }
    
    getDomainColor(domain) {
        let hash = 0;
        for (let i = 0; i < domain.length; i++) hash = domain.charCodeAt(i) + ((hash << 5) - hash);
        const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
        return '#' + '00000'.substring(0, 6 - c.length) + c;
    }
    
    updateNTP(id) {
        const ntp = document.getElementById(`ntp-${id}`);
        if (!ntp) return;
        
        const input = ntp.querySelector('input');
        if (input) input.placeholder = `Search ${this.settings.engine}...`;
        
        const recentList = ntp.querySelector('.ntp-recents');
        if (recentList && this.history.length > 0) {
            recentList.innerHTML = '';
            this.history.slice(0, 8).forEach(site => {
                const card = document.createElement('div');
                card.className = 'recent-card';
                
                // Fallback Logic
                const fallbackIcon = 'https://img.icons8.com/ios-filled/50/ffffff/globe.png';
                
                card.innerHTML = `
                    <img src="https://www.google.com/s2/favicons?domain=${site.domain}&sz=64" class="recent-icon" 
                         style="width:32px;height:32px;border-radius:4px;"
                         onerror="this.src='${fallbackIcon}'; this.style.opacity='0.5';">
                    <span class="recent-title">${site.title}</span>
                    <div class="recent-delete" title="Remove" onclick="event.stopPropagation(); browserManager.removeFromHistory('${site.url}')">×</div>
                `;
                card.onclick = () => this.navigateActiveTab(site.url);
                recentList.appendChild(card);
            });
        }
    }
    
    removeFromHistory(url) {
        this.history = this.history.filter(h => h.url !== url);
        localStorage.setItem('smartHistory', JSON.stringify(this.history.slice(0, 20)));
        if(this.activeTabId) this.updateNTP(this.activeTabId);
    }
}

window.browserManager = new BrowserManager();
