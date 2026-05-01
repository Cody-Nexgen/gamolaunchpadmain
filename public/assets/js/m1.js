// main.js
let qp;

try {
  qp = window.top.location.pathname === "/d";
} catch {
  try {
    qp = window.parent.location.pathname === "/d";
  } catch {
    qp = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // --- STEALTH CENSORSHIP ---
  function applyStealthCensorship() {
    if (localStorage.getItem("gamo_stealth") !== "true") return;
    
    const keywords = ['proxy', 'unblock', 'vpn', 'bypass', 'games', 'network'];
    const censorMap = {};
    keywords.forEach(word => {
        const mid = Math.floor(word.length / 2);
        censorMap[word] = word.substring(0, mid) + '*' + word.substring(mid + 1);
    });

    const regex = new RegExp("\\b(" + keywords.join("|") + ")\\b", "gi");

    function walkDom(node) {
        if (node.nodeType === 3) { // Text node
            if (regex.test(node.nodeValue)) {
                node.nodeValue = node.nodeValue.replace(regex, (match) => {
                    const lowerMatch = match.toLowerCase();
                    const censored = censorMap[lowerMatch] || match;
                    if (match[0] === match[0].toUpperCase()) return censored.charAt(0).toUpperCase() + censored.slice(1);
                    return censored;
                });
            }
        } else if (node.nodeType === 1 && node.nodeName !== "SCRIPT" && node.nodeName !== "STYLE") {
            if (node.tagName === 'INPUT' && node.placeholder) {
                 node.placeholder = node.placeholder.replace(regex, (match) => {
                    const lowerMatch = match.toLowerCase();
                    const censored = censorMap[lowerMatch] || match;
                    if (match[0] === match[0].toUpperCase()) return censored.charAt(0).toUpperCase() + censored.slice(1);
                    return censored;
                });
            }
            if (node.tagName === 'META') return;
            for (let i = 0; i < node.childNodes.length; i++) {
                walkDom(node.childNodes[i]);
            }
        }
    }
    walkDom(document.body);
  }

  // --- FIRST TIME STEALTH SETUP ---
  function showStealthSetup(onComplete) {
    if (localStorage.getItem("gamo_stealth_setup_done")) {
        onComplete();
        return;
    }
    
    // Only show on root index
    const isRoot = window.location.pathname === '/' || window.location.pathname === '/index.html' || window.location.pathname === '';
    if (!isRoot) {
        onComplete();
        return;
    }

    const overlay = document.createElement("div");
    overlay.id = "stealth-setup-overlay";
    overlay.style.cssText = `
        position: fixed; inset: 0; background: #000; z-index: 2147483649;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        font-family: 'Inter', sans-serif; opacity: 0; transition: opacity 0.5s ease;
        color: #fff; padding: 20px; text-align: center;
    `;
    
    requestAnimationFrame(() => { overlay.style.opacity = "1"; });

    overlay.innerHTML = `
        <div style="max-width: 500px; background: #111; padding: 40px; border-radius: 20px; border: 1px solid rgba(139, 92, 246, 0.3); text-align: center; width: 100%;">
            <h1 style="font-size: 2rem; font-weight: 800; margin-bottom: 20px; color: #8B5CF6;">Stealth First-Time Setup</h1>
            <p style="color: rgba(255,255,255,0.7); margin-bottom: 30px; line-height: 1.6;">
                To prevent automated school filters from blocking this site, we recommend enabling <strong>Stealth Mode</strong>. This will automatically censor sensitive keywords (e.g. pr*xy, ga*es) across the entire application.
            </p>
            
            <div style="display: flex; align-items: center; justify-content: space-between; background: rgba(0,0,0,0.5); padding: 20px; border-radius: 12px; margin-bottom: 30px; border: 1px solid rgba(255,255,255,0.1);">
                <div style="text-align: left;">
                    <div style="font-weight: 600; font-size: 1.1rem; margin-bottom: 4px;">Enable Stealth Mode</div>
                    <div style="font-size: 0.85rem; color: #aaa;">Highly recommended for restricted networks.</div>
                </div>
                <label class="switch" style="position: relative; display: inline-block; width: 50px; height: 28px;">
                    <input type="checkbox" id="stealth-toggle" checked style="opacity: 0; width: 0; height: 0;">
                    <span class="slider" style="position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #8B5CF6; transition: .4s; border-radius: 34px;">
                        <span style="position: absolute; content: ''; height: 20px; width: 20px; left: 4px; bottom: 4px; background-color: white; transition: transform .4s cubic-bezier(0.4, 0.0, 0.2, 1); border-radius: 50%; transform: translateX(22px);"></span>
                    </span>
                </label>
            </div>
            
            <button id="stealth-continue-btn" style="background: #fff; color: #000; border: none; padding: 16px 32px; font-size: 1.1rem; font-weight: 700; border-radius: 100px; cursor: pointer; transition: all 0.2s; width: 100%;">Continue Setup &rarr;</button>
        </div>
    `;

    document.body.appendChild(overlay);

    const toggleInput = overlay.querySelector("#stealth-toggle");
    const toggleSlider = toggleInput.nextElementSibling.firstElementChild;
    const toggleBg = toggleInput.nextElementSibling;
    const contBtn = overlay.querySelector("#stealth-continue-btn");

    toggleInput.addEventListener("change", (e) => {
        if (e.target.checked) {
            toggleBg.style.backgroundColor = "#8B5CF6";
            toggleSlider.style.transform = "translateX(22px)";
        } else {
            toggleBg.style.backgroundColor = "rgba(255,255,255,0.2)";
            toggleSlider.style.transform = "translateX(0)";
        }
    });

    contBtn.addEventListener("mouseover", () => contBtn.style.transform = "scale(1.02)");
    contBtn.addEventListener("mouseout", () => contBtn.style.transform = "scale(1)");

    contBtn.addEventListener("click", () => {
        localStorage.setItem("gamo_stealth_setup_done", "true");
        localStorage.setItem("gamo_stealth", toggleInput.checked ? "true" : "false");
        
        applyStealthCensorship();

        overlay.style.opacity = "0";
        setTimeout(() => {
            overlay.remove();
            onComplete();
        }, 500);
    });
  }



  const nav = document.querySelector(".f-nav");

  if (nav) {
    const themeId = localStorage.getItem("theme");
    let LogoUrl = "/favicon.png";
    if (themeId === "Inverted") {
      LogoUrl = "/assets/media/favicon/main-inverted.png";
    }
    const html = `
      <div id="icon-container">
        <a class="icon" href="/./"><img alt="nav" id="INImg" src="${LogoUrl}"/></a>
      </div>
      <div class="f-nav-right">
        <a class="navbar-link" href="/./a"><i class="fa-solid fa-gamepad navbar-icon"></i><an>&#71;&#97;</an><an>&#109;&#101;&#115;</an></a>
        <a class="navbar-link" href="/./b"><i class="fa-solid fa-phone navbar-icon"></i><an>&#65;&#112;</an><an>&#112;&#115;</an></a>
        ${qp ? "" : '<a class="navbar-link" href="/./d"><i class="fa-solid fa-laptop navbar-icon"></i><an>&#84;&#97;</an><an>&#98;&#115;</an></a>'}
        <a class="navbar-link" href="/./c"><i class="fa-solid fa-gear navbar-icon settings-icon"></i><an>&#83;&#101;&#116;</an><an>&#116;&#105;&#110;&#103;</an></a>
      </div>`;
    nav.innerHTML = html;
  }

  // LocalStorage Setup for 'dy'
  if (localStorage.getItem("dy") === null || localStorage.getItem("dy") === undefined) {
    localStorage.setItem("dy", "false");
  }

  // Theme Logic
  /* Theme Logic - Temporarily Disabled for Global Redesign
  const themeid = localStorage.getItem("theme");
  const themeEle = document.createElement("link");
  themeEle.rel = "stylesheet";
  const themes = {
    catppuccinMocha: "/assets/css/themes/catppuccin/mocha.css?v=00",
    catppuccinMacchiato: "/assets/css/themes/catppuccin/macchiato.css?v=00",
    catppuccinFrappe: "/assets/css/themes/catppuccin/frappe.css?v=00",
    catppuccinLatte: "/assets/css/themes/catppuccin/latte.css?v=00",
    Inverted: "/assets/css/themes/colors/inverted.css?v=00",
    sky: "/assets/css/themes/colors/sky.css?v=00",
  };

  if (themes[themeid]) {
    themeEle.href = themes[themeid];
    document.body.appendChild(themeEle);
  } else {
    const customThemeEle = document.createElement("style");
    customThemeEle.textContent = localStorage.getItem(`theme-${themeid}`);
    document.head.appendChild(customThemeEle);
  }
  */

  // Favicon and Name Logic
  const icon = document.getElementById("tab-favicon");
  const name = document.getElementById("t");
  const selectedValue = localStorage.getItem("selectedOption");

  function setCloak(nameValue, iconUrl) {
    const customName = localStorage.getItem("CustomName");
    const customIcon = localStorage.getItem("CustomIcon");

    let FinalNameValue = nameValue;
    let finalIconUrl = iconUrl;

    if (customName) FinalNameValue = customName;
    if (customIcon) finalIconUrl = customIcon;

    // Persist
    if (finalIconUrl) localStorage.setItem("icon", finalIconUrl);
    if (FinalNameValue) localStorage.setItem("name", FinalNameValue);

    // Helper to apply to a document
    const applyToDoc = (doc) => {
        if (!doc) return;
        if (FinalNameValue) {
            doc.title = FinalNameValue;
            // Also update element text content if it exists (for Gamo specific logic)
            const titleEl = doc.getElementById("t");
            if (titleEl) titleEl.textContent = FinalNameValue;
        }
        
        if (finalIconUrl) {
            let fav = doc.querySelector("link[rel*='icon']") || doc.getElementById("tab-favicon");
            if (!fav) {
                fav = doc.createElement("link");
                fav.rel = "shortcut icon";
                doc.head.appendChild(fav);
            }
            fav.href = finalIconUrl;
            fav.setAttribute("href", finalIconUrl);
        }
    };

    // Apply to current document
    applyToDoc(document);

    // Apply to Top/Parent Frame (crucial for iframe/shell persistence)
    try {
        if (window.top !== window && window.top.document) {
            applyToDoc(window.top.document);
        }
        if (window.parent !== window && window.parent.document) {
            applyToDoc(window.parent.document);
        }
    } catch (e) {
        // CORS might block access to top frame if domains differ, but for same-origin (shell) it works
        console.warn("Could not cloak top frame:", e);
    }
  }

  const options = {
    Google: { name: "Google", icon: "/assets/media/favicon/google.png" },
    "Savvas Realize": {
      name: "Savvas Realize",
      icon: "/assets/media/favicon/savvas-realize.png",
    },
    SmartPass: {
      name: "SmartPass",
      icon: "/assets/media/favicon/smartpass.png",
    },
    "World Book Online - Super Home": {
      name: "Super Home Page",
      icon: "/assets/media/favicon/wbo.ico",
    },
    "World Book Online - Student": {
      name: "WBO Student | Home Page",
      icon: "/assets/media/favicon/wbo.ico",
    },
    "World Book Online - Timelines": {
      name: "Timelines - Home Page",
      icon: "/assets/media/favicon/wbo.ico",
    },
    Naviance: {
      name: "Naviance Student",
      icon: "/assets/media/favicon/naviance.png",
    },
    "PBS Learning Media": {
      name: "PBS LearningMedia | Teaching Resources For Students And Teachers",
      icon: "/assets/media/favicon/pbslearningmedia.ico",
    },
    "PBS Learning Media Student Home": {
      name: "Student Homepage | PBS LearningMedia",
      icon: "/assets/media/favicon/pbslearningmedia.ico",
    },
    Drive: {
      name: "My Drive - Google Drive",
      icon: "/assets/media/favicon/drive.png",
    },
    Classroom: { name: "Home", icon: "/assets/media/favicon/classroom.png" },
    Schoology: {
      name: "Home | Schoology",
      icon: "/assets/media/favicon/schoology.png",
    },
    Gmail: { name: "Gmail", icon: "/assets/media/favicon/gmail.png" },
    Clever: {
      name: "Clever | Portal",
      icon: "/assets/media/favicon/clever.png",
    },
    Khan: {
      name: "Dashboard | Khan Academy",
      icon: "/assets/media/favicon/khan.png",
    },
    Dictionary: {
      name: "Dictionary.com | Meanings & Definitions of English Words",
      icon: "/assets/media/favicon/dictionary.png",
    },
    Thesaurus: {
      name: "Synonyms and Antonyms of Words | Thesaurus.com",
      icon: "/assets/media/favicon/thesaurus.png",
    },
    Campus: {
      name: "Infinite Campus",
      icon: "/assets/media/favicon/campus.png",
    },
    IXL: { name: "IXL | Dashboard", icon: "/assets/media/favicon/ixl.png" },
    Canvas: { name: "Dashboard", icon: "/assets/media/favicon/canvas.png" },
    LinkIt: { name: "Test Taker", icon: "/assets/media/favicon/linkit.ico" },
    Edpuzzle: { name: "Edpuzzle", icon: "/assets/media/favicon/edpuzzle.png" },
    "i-Ready Math": {
      name: "Math To Do, i-Ready",
      icon: "/assets/media/favicon/i-ready.ico",
    },
    "i-Ready Reading": {
      name: "Reading To Do, i-Ready",
      icon: "/assets/media/favicon/i-ready.ico",
    },
    "ClassLink Login": {
      name: "Login",
      icon: "/assets/media/favicon/classlink-login.png",
    },
    "Google Meet": {
      name: "Google Meet",
      icon: "/assets/media/favicon/google-meet.png",
    },
    "Google Docs": {
      name: "Google Docs",
      icon: "/assets/media/favicon/google-docs.ico",
    },
    "Google Slides": {
      name: "Google Slides",
      icon: "/assets/media/favicon/google-slides.ico",
    },
    Wikipedia: {
      name: "Wikipedia",
      icon: "/assets/media/favicon/wikipedia.png",
    },
    Britannica: {
      name: "Encyclopedia Britannica | Britannica",
      icon: "/assets/media/favicon/britannica.png",
    },
    Ducksters: {
      name: "Ducksters",
      icon: "/assets/media/favicon/ducksters.png",
    },
    Minga: {
      name: "Minga – Creating Amazing Schools",
      icon: "/assets/media/favicon/minga.png",
    },
    "i-Ready Learning Games": {
      name: "Learning Games, i-Ready",
      icon: "/assets/media/favicon/i-ready.ico",
    },
    "NoRedInk Home": {
      name: "Student Home | NoRedInk",
      icon: "/assets/media/favicon/noredink.png",
    },
    Desmos: {
      name: "Desmos | Graphing Calculator",
      icon: "/assets/media/favicon/desmos.ico",
    },
    "Newsela Binder": {
      name: "Newsela | Binder",
      icon: "/assets/media/favicon/newsela.png",
    },
    "Newsela Assignments": {
      name: "Newsela | Assignments",
      icon: "/assets/media/favicon/newsela.png",
    },
    "Newsela Home": {
      name: "Newsela | Instructional Content Platform",
      icon: "/assets/media/favicon/newsela.png",
    },
    "PowerSchool Sign In": {
      name: "Student and Parent Sign In",
      icon: "/assets/media/favicon/powerschool.png",
    },
    "PowerSchool Grades and Attendance": {
      name: "Grades and Attendance",
      icon: "/assets/media/favicon/powerschool.png",
    },
    "PowerSchool Teacher Comments": {
      name: "Teacher Comments",
      icon: "/assets/media/favicon/powerschool.png",
    },
    "PowerSchool Standards Grades": {
      name: "Standards Grades",
      icon: "/assets/media/favicon/powerschool.png",
    },
    "PowerSchool Attendance": {
      name: "Attendance",
      icon: "/assets/media/favicon/powerschool.png",
    },
    Nearpod: { name: "Nearpod", icon: "/assets/media/favicon/nearpod.png" },
    StudentVUE: {
      name: "StudentVUE",
      icon: "/assets/media/favicon/studentvue.ico",
    },
    "Quizlet Home": {
      name: "Flashcards, learning tools and textbook solutions | Quizlet",
      icon: "/assets/media/favicon/quizlet.webp",
    },
    "Google Forms Locked Mode": {
      name: "Start your quiz",
      icon: "/assets/media/favicon/googleforms.png",
    },
    DeltaMath: {
      name: "DeltaMath",
      icon: "/assets/media/favicon/deltamath.png",
    },
    Kami: { name: "Kami", icon: "/assets/media/favicon/kami.png" },
    "GoGuardian Admin Restricted": {
      name: "Restricted",
      icon: "/assets/media/favicon/goguardian-lock.png",
    },
    "GoGuardian Teacher Block": {
      name: "Uh oh!",
      icon: "/assets/media/favicon/goguardian.png",
    },
    "World History Encyclopedia": {
      name: "World History Encyclopedia",
      icon: "/assets/media/favicon/worldhistoryencyclopedia.png",
    },
    "Big Ideas Math Assignment Player": {
      name: "Assignment Player",
      icon: "/assets/media/favicon/bim.ico",
    },
    "Big Ideas Math": {
      name: "Big Ideas Math",
      icon: "/assets/media/favicon/bim.ico",
    },
  };

  if (options[selectedValue]) {
    setCloak(options[selectedValue].name, options[selectedValue].icon);
  } else {
    // Fallback: This handles "Custom" or any saved values in localStorage
    // setCloak uses internal localStorage reads if arguments are null
    setCloak(null, null);
  }

  // Event Key Logic - Read panic keys from localStorage
  let eventKey = ['`']; // Default fallback
  try {
    const storedKey = localStorage.getItem("eventKey");
    if (storedKey) {
      const parsed = JSON.parse(storedKey);
      if (Array.isArray(parsed) && parsed.length > 0) {
        eventKey = parsed;
      }
    }
  } catch (e) {
    // If JSON parse fails, try treating it as a single key
    const rawKey = localStorage.getItem("eventKeyRaw");
    if (rawKey) {
      eventKey = rawKey.split(',').map(k => k.trim());
    }
  }
  
  let pLink = localStorage.getItem("pLink") || "https://classroom.google.com/";
  
  // Ensure URL has protocol
  if (pLink && !pLink.startsWith('http://') && !pLink.startsWith('https://')) {
    pLink = 'https://' + pLink;
  }
  
  let pressedKeys = [];

  document.addEventListener("keydown", event => {
    // Don't trigger panic key when typing in input fields
    const activeEl = document.activeElement;
    const isTyping = activeEl && (
      activeEl.tagName === 'INPUT' || 
      activeEl.tagName === 'TEXTAREA' || 
      activeEl.contentEditable === 'true'
    );
    if (isTyping) return;
    
    pressedKeys.push(event.key);
    if (pressedKeys.length > eventKey.length) {
      pressedKeys.shift();
    }
    if (eventKey.every((key, index) => key === pressedKeys[index])) {
      // Use top.location to escape any iframes (including shell)
      // This ensures the entire window redirects, not just the content iframe
      try {
        window.top.location.href = pLink;
      } catch (e) {
        // If cross-origin, fallback to current window
        window.location.href = pLink;
      }
      pressedKeys = [];
    }
  });

  // Background Image Logic
  // Background Image Logic - Disabled for Performance/Redesign
  /*
  const savedBackgroundImage = localStorage.getItem("backgroundImage");
  if (savedBackgroundImage) {
    document.body.style.backgroundImage = `url('${savedBackgroundImage}')`;
  }
  */
});
