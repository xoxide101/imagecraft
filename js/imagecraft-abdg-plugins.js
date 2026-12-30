/* Unified Craft Suite Plugin Dock for ImageCraft (imagecraft-abdg-plugins.js)
 * Mirrors PressCraft's 2-column monochrome SVG plugin toolbar (#ic-abdg-bar) at the top
 * of ImageCraft's left sidebar (#left), enabling 1-click asset exchange with Craft Hub,
 * 10-Color Palettes, Design Kit (150-2400 DPI), Vault Fonts, PressCraft & ABDGCraft.
 * 100% offline. */
(function () {
  'use strict';
  if (window.ImageCraftABDGPlugins) return;

  const PLUG = '../pluginscraft/include/';
  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    loaded[src] = new Promise((res) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => res(true);
      s.onerror = () => res(false);
      document.head.appendChild(s);
    });
    return loaded[src];
  }

  async function ensurePlugins() {
    await Promise.all([
      window.CraftBus ? Promise.resolve() : loadScript(PLUG + 'craft-suite-bus.js?v=3'),
      window.CraftPalette10 ? Promise.resolve() : loadScript(PLUG + 'craft-palette10.js?v=3'),
      window.CraftFontPicker ? Promise.resolve() : loadScript(PLUG + 'craft-font-picker.js?v=3'),
      window.CraftDesignKit ? Promise.resolve() : loadScript(PLUG + 'craft-design-kit.js?v=7'),
    ]);
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (el) {
      el.textContent = msg;
      el.hidden = false;
      clearTimeout(toast._t);
      toast._t = setTimeout(() => { el.hidden = true; }, 3200);
    }
  }

  function hubCount() {
    try {
      const arr = JSON.parse(localStorage.getItem('craft-suite-bus-v1') || '[]');
      return Array.isArray(arr) ? arr.length : 0;
    } catch (_) { return 0; }
  }

  async function openDataUrlInImageCraft(name, dataUrl) {
    if (window.craftAPI && typeof window.craftAPI.open === 'function') {
      try {
        const res = await window.craftAPI.open({ name: name || 'CraftHub_Asset.png', dataUrl });
        if (res && res.ok) {
          toast('Opened "' + (name || 'asset') + '" in ImageCraft!');
          return true;
        }
      } catch (_) {}
    }
    toast('Open a picture or paste from clipboard (Ctrl+V) in ImageCraft.');
    return false;
  }

  function svgToPngDataUrl(svgText, dpi) {
    return new Promise((resolve) => {
      const mult = Math.max(1.5, Math.min(6, (Number(dpi) || 300) / 96));
      const mW = /\bwidth="([\d.]+)(?:px)?"/i.exec(svgText);
      const mH = /\bheight="([\d.]+)(?:px)?"/i.exec(svgText);
      const w = Math.round((mW ? (parseFloat(mW[1]) || 600) : 600) * mult);
      const h = Math.round((mH ? (parseFloat(mH[1]) || 400) : 400) * mult);
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/png'));
        } catch (_) {
          resolve('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText));
        }
      };
      img.onerror = () => resolve('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    });
  }

  async function sendActiveImageToHub() {
    await ensurePlugins();
    if (!window.CraftBus || typeof window.CraftBus.send !== 'function') {
      toast('Craft Hub (CraftBus) unavailable.');
      return;
    }
    let dataUrl = '', name = 'ImageCraft_Picture', w = 0, h = 0;
    try {
      const inner = window.ImageCraft && window.ImageCraft._inner;
      const curPic = inner && typeof inner.pic === 'function' ? inner.pic() : null;
      const curImg = inner && typeof inner.now === 'function' ? inner.now() : null;
      if (curImg && window.IC && window.IC.filters && window.IC.filters.canvasOf) {
        const c = window.IC.filters.canvasOf(curImg);
        dataUrl = c.toDataURL('image/png');
        w = c.width; h = c.height;
        name = (curPic && curPic.name) ? curPic.name.replace(/\.[^.]+$/, '') : name;
      }
    } catch (_) {}
    if (!dataUrl) {
      const viewC = document.getElementById('view');
      if (viewC && viewC.width > 0 && viewC.height > 0 && !document.getElementById('stage')?.hidden) {
        dataUrl = viewC.toDataURL('image/png');
        w = viewC.width; h = viewC.height;
      }
    }
    if (!dataUrl) {
      toast('Open a picture in ImageCraft first to send it to Craft Hub.');
      return;
    }
    const svgWrap = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w || 800} ${h || 600}" width="${w || 800}" height="${h || 600}"><image href="${dataUrl}" width="${w || 800}" height="${h || 600}"/></svg>`;
    window.CraftBus.send({
      kind: 'clipart',
      source: 'ImageCraft',
      title: name,
      svg: svgWrap,
      png: dataUrl,
      width: w,
      height: h,
    });
    toast(`Sent "${name}" (${w}×${h}) to Craft Hub — ready in PressCraft & ABDGCraft!`);
  }

  function mountDock() {
    const left = document.getElementById('left');
    if (!left || document.getElementById('ic-abdg-bar')) return;

    if (!document.getElementById('ic-abdg-style')) {
      const st = document.createElement('style');
      st.id = 'ic-abdg-style';
      st.textContent = `
        #ic-abdg-bar {
          display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
          padding: 7px 7px 6px; border-bottom: 1px solid rgba(148,163,184,0.18);
          background: rgba(15,23,42,0.16);
        }
        #ic-abdg-bar button, #ic-abdg-bar a {
          display: inline-flex; align-items: center; gap: 5px;
          height: 27px; padding: 0 7px; border-radius: 6px; box-sizing: border-box;
          border: 1px solid rgba(148,163,184,0.24); background: rgba(255,255,255,0.06);
          color: inherit; font: 600 11px/1 system-ui, -apple-system, Segoe UI, sans-serif;
          text-decoration: none; cursor: pointer; white-space: nowrap; overflow: hidden;
          transition: background .12s, border-color .12s;
        }
        #ic-abdg-bar button:hover, #ic-abdg-bar a:hover {
          background: rgba(99,102,241,0.22); border-color: #6366f1;
        }
        #ic-abdg-bar button.ic-pri {
          background: #4f46e5; border-color: #6366f1; color: #fff;
        }
        #ic-abdg-bar button.ic-pri:hover { background: #4338ca; }
        #ic-abdg-bar svg {
          width: 13px; height: 13px; flex: none; stroke: currentColor;
          fill: none; stroke-width: 1.85; stroke-linecap: round; stroke-linejoin: round;
        }
        #ic-abdg-bar .ic-cnt {
          margin-left: auto; padding: 1px 5px; border-radius: 99px;
          background: rgba(99,102,241,0.32); font-size: 9.5px; font-weight: 700;
        }
      `;
      document.head.appendChild(st);
    }

    const ICO = {
      send: '<svg viewBox="0 0 16 16"><path d="M8 10V2.8M5.2 5.4L8 2.6l2.8 2.8M2.8 9.8v3.2h10.4V9.8"/></svg>',
      hub:  '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.2"/><circle cx="3" cy="4" r="1.4"/><circle cx="13" cy="4" r="1.4"/><circle cx="8" cy="13.5" r="1.4"/><path d="M4.2 5l2.2 1.7M11.8 5L9.6 6.7M8 10.2v1.9"/></svg>',
      pal:  '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><circle cx="6" cy="6.2" r="1" fill="currentColor" stroke="none"/><circle cx="9.8" cy="5.8" r="1" fill="currentColor" stroke="none"/><circle cx="10.8" cy="9.2" r="1" fill="currentColor" stroke="none"/><circle cx="6.2" cy="10" r="1" fill="currentColor" stroke="none"/></svg>',
      kit:  '<svg viewBox="0 0 16 16"><rect x="2.2" y="2.2" width="11.6" height="11.6" rx="1.8"/><rect x="4.8" y="4.8" width="6.4" height="6.4" rx="0.8"/></svg>',
      font: '<svg viewBox="0 0 16 16"><path d="M3 13L7 3h2l4 10M4.6 9.5h6.8"/></svg>',
      go:   '<svg viewBox="0 0 16 16"><path d="M5 11L11 5M6.2 5H11v4.8"/></svg>',
    };

    const bar = document.createElement('div');
    bar.id = 'ic-abdg-bar';
    bar.innerHTML = `
      <button type="button" id="ic-btn-send" class="ic-pri" title="Send current ImageCraft picture to Craft Hub (for PressCraft, WordCraft, DesignCraft & ABDGCraft)">${ICO.send}<span>Send to Hub</span></button>
      <button type="button" id="ic-btn-hub" title="Open Craft Hub to import shared artwork into ImageCraft">${ICO.hub}<span>Craft Hub</span><span class="ic-cnt">${hubCount()}</span></button>
      <button type="button" id="ic-btn-pal" title="Open Unified 10-Color Semantic Palette & Dual-Font Studio">${ICO.pal}<span>Palettes</span></button>
      <button type="button" id="ic-btn-kit" title="Open Craft Design Kit (150–2400 DPI borders, backgrounds & art) into ImageCraft">${ICO.kit}<span>Design Kit</span></button>
      <button type="button" id="ic-btn-fonts" title="Browse 208,500+ NAS Font Vault & AI-Built Fonts">${ICO.font}<span>Vault Fonts</span></button>
      <a href="../presscraft/index.html" target="_blank" rel="noopener" title="Open PressCraft Desktop Publishing Studio">${ICO.go}<span>PressCraft</span></a>
    `;

    left.insertBefore(bar, left.firstChild);

    bar.querySelector('#ic-btn-send').onclick = sendActiveImageToHub;
    bar.querySelector('#ic-btn-hub').onclick = async () => {
      await ensurePlugins();
      if (!window.CraftBus) return toast('Craft Hub unavailable.');
      window.CraftBus.openHub({
        filter: 'all',
        showPlacement: false,
        onUse: async (it) => {
          if (!it) return;
          if (it.png) await openDataUrlInImageCraft((it.title || 'CraftHub') + '.png', it.png);
          else if (it.svg) await openDataUrlInImageCraft((it.title || 'CraftHub') + '.png', await svgToPngDataUrl(it.svg, 300));
        }
      });
    };
    bar.querySelector('#ic-btn-pal').onclick = async () => {
      await ensurePlugins();
      if (window.CraftPalette10) window.CraftPalette10.open({});
    };
    bar.querySelector('#ic-btn-kit').onclick = async () => {
      await ensurePlugins();
      if (!window.CraftDesignKit) return toast('CraftDesignKit unavailable.');
      window.CraftDesignKit.open({
        tab: 'border',
        showPlacement: false,
        onInsert: async (item) => {
          if (item && item.svg) await openDataUrlInImageCraft((item.title || 'DesignKit') + '.png', await svgToPngDataUrl(item.svg, 300));
        }
      });
    };
    bar.querySelector('#ic-btn-fonts').onclick = async () => {
      await ensurePlugins();
      if (window.CraftFontPicker) window.CraftFontPicker.open({});
    };

    const syncCnt = () => {
      const el = bar.querySelector('.ic-cnt');
      if (el) el.textContent = String(hubCount());
    };
    window.addEventListener('storage', (e) => { if (e.key === 'craft-suite-bus-v1') syncCnt(); });
    try { if (typeof BroadcastChannel !== 'undefined') { const bc = new BroadcastChannel('craft-suite-bus'); bc.onmessage = syncCnt; } } catch (_) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountDock);
  else mountDock();
  setTimeout(mountDock, 500);

  window.ImageCraftABDGPlugins = { mountDock, ensurePlugins, sendActiveImageToHub, openDataUrlInImageCraft };
})();
