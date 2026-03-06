/* =============================================
   index.js — SAP MM Guide Navigation Logic
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  // ── Element References ──────────────────────
  const sidebar = document.getElementById('sidebar');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileCloseBtn = document.getElementById('mobileCloseBtn');
  const searchInput = document.querySelector('.search-bar input');

  // Create overlay element for mobile
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  document.body.appendChild(overlay);

  // ── ALL Navigation Links ─────────────────────
  const allNavLinks = document.querySelectorAll('.nav-link, .sub-nav-link');
  const allTabSections = document.querySelectorAll('.tab-content');

  // ── NAVIGATON HANDLER ───────────────────────
  function navigateTo(tabId) {
    // Deactivate all tabs and links
    allTabSections.forEach(section => section.classList.remove('active'));
    allNavLinks.forEach(link => link.classList.remove('active'));

    // Activate target tab
    const targetSection = document.getElementById(tabId);
    if (targetSection) {
      targetSection.classList.add('active');

      // Trigger animations on cards
      const animatables = targetSection.querySelectorAll('.fade-up');
      animatables.forEach((el, i) => {
        el.style.animationDelay = `${i * 0.08}s`;
        // Reset animation
        el.style.animation = 'none';
        el.offsetHeight; // force reflow
        el.style.animation = '';
      });
    }

    // Activate matching nav link(s)
    allNavLinks.forEach(link => {
      if (link.dataset.tab === tabId) {
        link.classList.add('active');
      }
    });

    // Also highlight the parent if a sub-nav is active
    if (tabId === 'consignment' || tabId === 'subcontracting' || tabId === 'stock-transport') {
      const parentLink = document.querySelector('[data-tab="source-to-procurement"]');
      if (parentLink) parentLink.classList.add('active');
    }
    if (tabId.startsWith('module-')) {
      const parentLink = document.querySelector('[data-tab="syllabus"]');
      if (parentLink) parentLink.classList.add('active');
    }

    // Close mobile sidebar
    closeMobileSidebar();
  }

  // ── CLICK LISTENERS ─────────────────────────
  allNavLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = link.dataset.tab;
      const toggleSubId = link.dataset.toggleSub;

      // If this link controls a collapsible sub-list, handle toggle
      if (toggleSubId) {
        const subList = document.getElementById(toggleSubId);
        const isOpen = !subList.classList.contains('collapsed');

        if (isOpen) {
          // Collapse it
          subList.classList.add('collapsed');
          link.classList.remove('sub-open');
        } else {
          // Expand it and navigate to the parent tab
          subList.classList.remove('collapsed');
          link.classList.add('sub-open');
          if (tabId) navigateTo(tabId);
        }
        return; // don't fall through to normal navigateTo
      }

      // Normal link — just navigate
      if (tabId) navigateTo(tabId);
    });
  });

  // ── MOBILE SIDEBAR TOGGLE ───────────────────
  function openMobileSidebar() {
    sidebar.classList.add('open');
    overlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.remove('visible');
    document.body.style.overflow = '';
  }

  mobileMenuBtn.addEventListener('click', openMobileSidebar);
  mobileCloseBtn.addEventListener('click', closeMobileSidebar);
  overlay.addEventListener('click', closeMobileSidebar);

  // ── SEARCH FILTER ────────────────────────────
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = searchInput.value.trim().toLowerCase();
      if (!query) return;

      // Simple keyword-to-tab mapping
      const keywordMap = {
        'consignment': 'consignment',
        'mrko': 'consignment',
        'vendor stock': 'consignment',
        'special stock k': 'consignment',
        'subcontract': 'subcontracting',
        'bom': 'subcontracting',
        'cs01': 'subcontracting',
        '541': 'subcontracting',
        'sto': 'stock-transport',
        'stock transport': 'stock-transport',
        'ub': 'stock-transport',
        'vl10b': 'stock-transport',
        'transfer': 'stock-transport',
        'purchase order': 'source-to-procurement',
        'pr': 'source-to-procurement',
        'rfq': 'source-to-procurement',
        'migo': 'source-to-procurement',
        'miro': 'source-to-procurement',
        'configuration': 'configurations',
        'config': 'configurations',
        'enterprise structure': 'configurations',
        'movement type': 'configurations',
        'obyc': 'configurations',
        'company code': 'configurations',
        'plant': 'configurations',
        'pricing': 'configurations',
      };

      let matched = false;
      for (const [keyword, tabId] of Object.entries(keywordMap)) {
        if (query.includes(keyword)) {
          navigateTo(tabId);
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Highlight search terms in visible content (basic implementation)
        const activeSection = document.querySelector('.tab-content.active');
        if (activeSection) {
          clearHighlights();
          highlightText(activeSection, query);
        }
      }

      searchInput.blur();
    }

    if (e.key === 'Escape') {
      clearHighlights();
      searchInput.value = '';
    }
  });

  // ── TEXT HIGHLIGHT HELPERS ───────────────────
  function highlightText(container, query) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    const nodesToReplace = [];

    let node;
    while ((node = walker.nextNode())) {
      if (node.textContent.toLowerCase().includes(query)) {
        nodesToReplace.push(node);
      }
    }

    nodesToReplace.forEach(textNode => {
      const regex = new RegExp(`(${escapeRegex(query)})`, 'gi');
      const span = document.createElement('span');
      span.innerHTML = textNode.textContent.replace(regex, '<mark class="search-highlight">$1</mark>');
      textNode.parentNode.replaceChild(span, textNode);
    });
  }

  function clearHighlights() {
    document.querySelectorAll('.search-highlight').forEach(mark => {
      const parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
    // Remove temporary wrapper spans
    document.querySelectorAll('span:has(> .search-highlight)').forEach(span => {
      const parent = span.parentNode;
      while (span.firstChild) parent.insertBefore(span.firstChild, span);
      parent.removeChild(span);
    });
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Inject highlight style
  const highlightStyle = document.createElement('style');
  highlightStyle.textContent = `
    mark.search-highlight {
      background: rgba(247, 156, 66, 0.35);
      color: var(--text-primary);
      border-radius: 3px;
      padding: 0 2px;
      animation: pulse-highlight 1.2s ease 2;
    }
    @keyframes pulse-highlight {
      0%, 100% { background: rgba(247, 156, 66, 0.35); }
      50%       { background: rgba(247, 156, 66, 0.65); }
    }
  `;
  document.head.appendChild(highlightStyle);

  // ── IMAGE UPLOAD INTO PLACEHOLDER ──────────────────────────────────
  function loadImage(event, inputEl) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      const placeholder = inputEl.parentElement;
      const imgTarget = placeholder.nextElementSibling;

      reader.onload = function (e) {
        imgTarget.src = e.target.result;
        imgTarget.style.display = 'block';
        placeholder.style.display = 'none';
      };
      reader.readAsDataURL(file);
    }
  }
  window.loadImage = loadImage; // Expose globally for inline DOM handlers

  // ── DATABASE & PERSISTENCE (IndexedDB) ──────────────────────────
  const DB_NAME = 'SAP_MM_Notes_DB';
  const STORE_NAME = 'module_notes';
  let db;

  const initDB = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = (e) => {
      db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'moduleId' });
      }
    };
    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };
    request.onerror = (e) => reject(e);
  });

  const saveTimers = {};
  function saveNotes(moduleId, htmlContent) {
    if (!db) return;
    clearTimeout(saveTimers[moduleId]);
    saveTimers[moduleId] = setTimeout(() => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ moduleId, htmlContent });
    }, 800); // debounce 800ms
  }

  initDB.then(() => {
    // 1. Load saved notes
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (e) => {
      const allNotes = e.target.result;
      allNotes.forEach(note => {
        const section = document.getElementById(note.moduleId);
        if (section) {
          const editor = section.querySelector('[contenteditable="true"]');
          if (editor && note.htmlContent) {
            editor.innerHTML = note.htmlContent;
          }
        }
      });
    };

    // 2. Listen for all DOM changes in the editable areas to autosave
    document.querySelectorAll('.tab-content[id^="module-"] [contenteditable="true"]').forEach(editor => {
      const moduleId = editor.closest('.tab-content').id;

      const observer = new MutationObserver(() => {
        saveNotes(moduleId, editor.innerHTML);
      });
      // Watch for text typing and image attribute changes (base64 src injection)
      observer.observe(editor, { childList: true, subtree: true, attributes: true, characterData: true });
    });
  }).catch(err => console.warn("Could not start IndexedDB for auto-save:", err));

  // ── INITIAL STATE ────────────────────────────
  navigateTo('syllabus');

  // ── CONFIG DETAIL PANEL (SPA Slide-in) ───────
  const configPanel = document.getElementById('configPanel');
  const configPanelOverlay = document.getElementById('configPanelOverlay');
  const configPanelClose = document.getElementById('configPanelClose');
  const configPanelIframe = document.getElementById('configPanelIframe');
  const configPanelLoader = document.getElementById('configPanelLoader');
  const configPanelTitle = document.getElementById('configPanelTitle');
  const configPanelOpenBtn = document.getElementById('configPanelOpenBtn');

  let currentConfigSrc = '';

  // Title label map
  const configTitles = {
    'config-enterprise-structure.html': 'Enterprise Structure Configuration',
    'config-business-partner.html': 'Business Partner Configuration',
    'config-partner-functions.html': 'Partner Functions Configuration',
    'config-purchasing.html': 'Purchasing Elements Configuration',
    'config-inventory.html': 'Inventory Management Configuration',
  };

  function openConfigPanel(src) {
    currentConfigSrc = src;

    // Set title
    configPanelTitle.textContent = configTitles[src] || 'Configuration Detail';

    // Reset iframe & show loader
    configPanelIframe.classList.remove('loaded');
    configPanelLoader.classList.remove('hidden');
    configPanelIframe.src = '';

    // Open panel + overlay
    configPanel.classList.add('open');
    configPanelOverlay.classList.add('visible');
    document.body.style.overflow = 'hidden';

    // Load iframe with a small delay so CSS transition plays first
    setTimeout(() => {
      configPanelIframe.src = src;
    }, 60);
  }

  function closeConfigPanel() {
    configPanel.classList.remove('open');
    configPanelOverlay.classList.remove('visible');
    document.body.style.overflow = '';
    // Clear iframe after animation
    setTimeout(() => {
      configPanelIframe.src = '';
      configPanelIframe.classList.remove('loaded');
      configPanelLoader.classList.remove('hidden');
    }, 400);
  }

  // When iframe finishes loading, hide spinner and fade-in content
  configPanelIframe.addEventListener('load', () => {
    configPanelLoader.classList.add('hidden');
    configPanelIframe.classList.add('loaded');
  });

  // "Open in new tab" button
  configPanelOpenBtn.addEventListener('click', () => {
    if (currentConfigSrc) window.open(currentConfigSrc, '_blank');
  });

  // Close button & overlay click
  configPanelClose.addEventListener('click', closeConfigPanel);
  configPanelOverlay.addEventListener('click', closeConfigPanel);

  // Escape key closes the panel
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && configPanel.classList.contains('open')) {
      closeConfigPanel();
    }
  });

  // Attach to all "View Configuration Paths" links
  document.querySelectorAll('[data-config]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const src = link.getAttribute('data-config');
      if (src) {
        // Support hash anchors (e.g. config-master-data.html#business-partner)
        const [baseSrc, hash] = src.split('#');
        openConfigPanel(baseSrc);
        if (hash) {
          // After iframe loads, scroll to the anchor
          const onLoad = () => {
            configPanelIframe.removeEventListener('load', onLoad);
            try {
              const iframeDoc = configPanelIframe.contentDocument || configPanelIframe.contentWindow.document;
              const target = iframeDoc.getElementById(hash);
              if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } catch (err) { /* cross-origin guard */ }
          };
          configPanelIframe.addEventListener('load', onLoad);
        }
      }
    });
  });

});
