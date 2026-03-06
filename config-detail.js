// config-detail.js — Shared logic for all Configuration Detail Pages

// ── IFRAME DETECTION ────────────────────────────────────────────────
// When loaded inside the SPA panel, add a class to hide redundant navigation
if (window.self !== window.top) {
    document.documentElement.classList.add('in-iframe');
    document.addEventListener('DOMContentLoaded', () => {
        document.body.classList.add('in-iframe');
    });
}

// ── INDEXED_DB STORAGE ─────────────────────────────────────────────
const DB_NAME = 'SAP_Tutorial_Data';
const DB_VERSION = 1;
const STORE_IMAGES = 'images';
const STORE_NOTES = 'notes';

function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains(STORE_IMAGES)) db.createObjectStore(STORE_IMAGES);
            if (!db.objectStoreNames.contains(STORE_NOTES)) db.createObjectStore(STORE_NOTES);
        };
        request.onsuccess = (e) => resolve(e.target.result);
        request.onerror = (e) => reject(e.target.error);
    });
}

async function saveToDB(storeName, key, data) {
    try {
        const db = await initDB();
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(data, key);
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch (err) {
        console.error('IndexedDB save error:', err);
    }
}

async function loadFromDB(storeName, key) {
    try {
        const db = await initDB();
        return new Promise((resolve, reject) => {
            const tx = db.transaction(storeName, 'readonly');
            const req = tx.objectStore(storeName).get(key);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    } catch (err) {
        console.error('IndexedDB load error:', err);
        return null;
    }
}

// ── GET UNIQUE PAGE IDENTIFIER ─────────────────────────────────────
const pageId = window.location.pathname.split('/').pop() || 'index.html';

// ── IMAGE UPLOAD INTO PLACEHOLDER ──────────────────────────────────
function applyImageToUI(placeholder, dataUrl) {
    let img = placeholder.querySelector('img.uploaded-img');
    if (!img) {
        img = document.createElement('img');
        img.className = 'uploaded-img';
        img.alt = 'Configuration Screenshot';
        img.style.cssText = 'width:100%;border-radius:6px;display:block;cursor:pointer;';
        img.title = 'Click to replace image';
        placeholder.appendChild(img);
    }

    Array.from(placeholder.children).forEach(child => {
        if (child.tagName.toLowerCase() !== 'input' && child !== img) {
            child.style.display = 'none';
        }
    });

    img.src = dataUrl;
    placeholder.style.cssText = 'border:none;padding:0;background:transparent;min-height:unset;';
}

async function saveAllImages() {
    const grids = document.querySelectorAll('.multi-image-grid');
    for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const blocks = grid.querySelectorAll('.image-block:not(.add-btn-block)');
        const gridData = [];
        blocks.forEach(block => {
            const img = block.querySelector('img.uploaded-img');
            const dataUrl = img ? img.src : null;
            const captionEl = block.querySelector('.img-caption');
            const caption = captionEl ? captionEl.innerText : '';
            const isDynamic = block.classList.contains('dynamic-block');
            gridData.push({ dataUrl, caption, isDynamic });
        });
        await saveToDB(STORE_IMAGES, `${pageId}-grid-${i}`, gridData);
    }
}

function loadImage(event, inputEl) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function (e) {
        const placeholder = inputEl.closest('.img-placeholder');
        if (!placeholder) return;

        const dataUrl = e.target.result;
        applyImageToUI(placeholder, dataUrl);
        await saveAllImages();
    };
    reader.readAsDataURL(file);
}

function loadMultipleImages(event, gridIndex) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    let filesProcessed = 0;
    const grid = document.querySelectorAll('.multi-image-grid')[gridIndex];
    if (!grid) return;

    const addBtnBlock = grid.querySelector('.add-btn-block');

    Array.from(files).forEach((file, index) => {
        const reader = new FileReader();
        reader.onload = function (e) {
            const dataUrl = e.target.result;
            const newBlock = createDynamicBlock(dataUrl, 'New Image');
            grid.insertBefore(newBlock, addBtnBlock);
            filesProcessed++;
            if (filesProcessed === files.length) {
                saveAllImages();
            }
        };
        reader.readAsDataURL(file);
    });
}

function createDynamicBlock(dataUrl, captionText) {
    const block = document.createElement('div');
    block.className = 'image-block dynamic-block';
    block.innerHTML = `
        <div class="img-placeholder" onclick="this.querySelector('input').click()">
            <i class="fa-solid fa-image"></i>
            <p>Click to change Screenshot</p>
            <input type="file" accept="image/*" style="display:none" onchange="loadImage(event, this)">
        </div>
        <p class="img-caption" contenteditable="true">${captionText}</p>
        <button class="remove-btn" onclick="removeDynamicBlock(this)" title="Delete Image"><i class="fa-solid fa-trash"></i></button>
    `;
    if (dataUrl) {
        applyImageToUI(block.querySelector('.img-placeholder'), dataUrl);
    }
    block.querySelector('.img-caption').addEventListener('blur', saveAllImages);
    return block;
}

function removeDynamicBlock(btn) {
    if (confirm('Are you sure you want to delete this image?')) {
        btn.closest('.dynamic-block').remove();
        saveAllImages();
    }
}

// ── INIT PERSISTENCE ON LOAD ───────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    // Upgrade DOM: wrap standalone .image-block in .multi-image-grid
    document.querySelectorAll('.image-block').forEach(block => {
        if (!block.parentElement.classList.contains('multi-image-grid')) {
            const grid = document.createElement('div');
            grid.className = 'multi-image-grid';
            block.parentElement.insertBefore(grid, block);
            grid.appendChild(block);
        }
    });

    // Make static captions editable and add 'Add Image' buttons
    const grids = document.querySelectorAll('.multi-image-grid');
    grids.forEach((grid, gridIndex) => {
        // Editable captions
        grid.querySelectorAll('.img-caption').forEach(cap => {
            cap.setAttribute('contenteditable', 'true');
            cap.addEventListener('blur', saveAllImages);
        });

        // Add button block
        const addBtnBlock = document.createElement('div');
        addBtnBlock.className = 'image-block add-btn-block';
        addBtnBlock.innerHTML = `
            <div class="img-placeholder add-action" onclick="this.querySelector('input').click()">
                <i class="fa-solid fa-plus-circle" style="font-size: 2.5rem; color: var(--blue);"></i>
                <p style="color: var(--blue); font-weight: 600; margin-top: 10px;">Add Multiple Images</p>
                <input type="file" accept="image/*" multiple style="display:none" onchange="loadMultipleImages(event, ${gridIndex})">
            </div>
        `;
        grid.appendChild(addBtnBlock);
    });

    // 1. Load persisted images (grid-based array)
    for (let i = 0; i < grids.length; i++) {
        const grid = grids[i];
        const gridData = await loadFromDB(STORE_IMAGES, `${pageId}-grid-${i}`);

        if (gridData && gridData.length > 0) {
            const staticBlocks = grid.querySelectorAll('.image-block:not(.add-btn-block)');
            const addBtnBlock = grid.querySelector('.add-btn-block');

            gridData.forEach((data, index) => {
                const isDynamicRecord = data.isDynamic || index >= staticBlocks.length;
                if (!isDynamicRecord && index < staticBlocks.length) {
                    // Apply to static block
                    if (data.dataUrl) {
                        applyImageToUI(staticBlocks[index].querySelector('.img-placeholder'), data.dataUrl);
                    }
                    if (data.caption) {
                        staticBlocks[index].querySelector('.img-caption').innerText = data.caption;
                    }
                } else if (isDynamicRecord) {
                    // Create dynamic block
                    const newBlock = createDynamicBlock(data.dataUrl, data.caption);
                    grid.insertBefore(newBlock, addBtnBlock);
                }
            });
        } else {
            // Fallback for old index-based persistence (Migration)
            const staticBlocks = grid.querySelectorAll('.image-block:not(.add-btn-block)');
            const globalPlaceholders = Array.from(document.querySelectorAll('.image-block:not(.add-btn-block) .img-placeholder'));

            for (let j = 0; j < staticBlocks.length; j++) {
                const placeholder = staticBlocks[j].querySelector('.img-placeholder');
                const globalIndex = globalPlaceholders.indexOf(placeholder);
                if (globalIndex !== -1) {
                    const oldDataUrl = await loadFromDB(STORE_IMAGES, `${pageId}-img-${globalIndex}`);
                    if (oldDataUrl) {
                        applyImageToUI(placeholder, oldDataUrl);
                    }
                }
            }
        }
    }

    // 2. Load persisted trainer notes
    const notesAreas = document.querySelectorAll('.notes-area');
    for (let i = 0; i < notesAreas.length; i++) {
        const savedText = await loadFromDB(STORE_NOTES, `${pageId}-note-${i}`);
        if (savedText) {
            notesAreas[i].innerHTML = savedText;
        }
        // Save on blur or input
        notesAreas[i].addEventListener('blur', async (e) => {
            await saveToDB(STORE_NOTES, `${pageId}-note-${i}`, e.target.innerHTML);
        });
    }

    // ── ACTIVE TOC HIGHLIGHTING ON SCROLL ──────────────────────────────
    const sections = document.querySelectorAll('.content-section');
    const tocLinks = document.querySelectorAll('.toc-sidebar a');

    if (sections.length && tocLinks.length) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const id = entry.target.getAttribute('id');
                        tocLinks.forEach(link => {
                            link.classList.toggle('active-toc', link.getAttribute('href') === `#${id}`);
                        });
                    }
                });
            },
            { rootMargin: '-10% 0px -80% 0px', threshold: 0 }
        );
        sections.forEach(sec => observer.observe(sec));

        tocLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const target = document.querySelector(link.getAttribute('href'));
                if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            });
        });
    }
});
