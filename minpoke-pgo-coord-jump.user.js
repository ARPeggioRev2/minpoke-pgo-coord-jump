// ==UserScript==
// @name         minpoke-pgo Coord Jump
// @namespace    https://github.com/ARPeggioRev2/minpoke-pgo-coord-jump
// @version      1.5.3
// @description  みんポケ（ポケモンGO共有マップ）で、入力した座標へ同一タブのまま移動する補助スクリプト（ズームは既定18、スクリプト内の ZOOM で変更可）
// @downloadURL  https://raw.githubusercontent.com/ARPeggioRev2/minpoke-pgo-coord-jump/refs/heads/main/minpoke-pgo-coord-jump.user.js
// @updateURL    https://raw.githubusercontent.com/ARPeggioRev2/minpoke-pgo-coord-jump/refs/heads/main/minpoke-pgo-coord-jump.user.js
// @match        https://9db.jp/pokemongo/map*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const ZOOM = 18; // 移動時のズーム。任意の数値に書き換え可
  const GAP = 6;               // #search との余白(px)
  const FALLBACK_BOTTOM = 200; // #search が見つからない場合の bottom(px)
  const FALLBACK_RIGHT = 5;    // 同 right(px)
  const DEFAULT_ICON = 24;     // アイコン一辺の既定値(px)

  const LABELS = {
    toggleClosed: '📍',
    toggleOpen: '×',
    inputPlaceholder: '緯度,経度 を貼り付け',
    invalidPlaceholder: '形式エラー（例: 34.651926,135.389648）',
    openButton: '移動'
  };

  function parseCoords(raw) {
    if (!raw) return null;
    const m = raw.trim().match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    if (!m) return null;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat: m[1], lng: m[2] };
  }

  function mount() {
    if (document.getElementById('minpoke-pgo-coord-jump-root')) return;

    let isOpen = false;
    let isInvalid = false;

    // #search と同じ見た目(白・薄い枠・角丸4px・padding 5px)
    const container = document.createElement('div');
    container.id = 'minpoke-pgo-coord-jump-root';
    container.style.cssText = [
      'position: fixed',
      `bottom: ${FALLBACK_BOTTOM}px`,
      `right: ${FALLBACK_RIGHT}px`,
      'z-index: 999999',
      'display: flex',
      'flex-direction: row-reverse', // 📍を右端に固定し、パネルは左へ展開
      'align-items: center',
      'gap: 6px',
      'box-sizing: border-box',
      'padding: 5px',
      'background-color: rgba(255, 255, 255, 0.9)',
      'background-clip: padding-box',
      'border: 2px solid rgba(0, 0, 0, 0.2)',
      'border-radius: 4px',
      'font-family: sans-serif',
      'font-size: 12px'
    ].join(';');

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.textContent = LABELS.toggleClosed;
    toggleBtn.title = '座標ジャンプ';
    toggleBtn.style.cssText = [
      `width: ${DEFAULT_ICON}px`,
      `height: ${DEFAULT_ICON}px`,
      'padding: 0',
      'margin: 0',
      'border: none',
      'background: transparent',
      'color: #333',
      'cursor: pointer',
      'font-size: 16px',
      'line-height: 1',
      'display: flex',
      'align-items: center',
      'justify-content: center',
      'flex: none'
    ].join(';');

    const panel = document.createElement('div');
    panel.style.cssText = [
      'display: none',
      'align-items: center',
      'gap: 6px'
    ].join(';');

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = LABELS.inputPlaceholder;
    input.style.cssText = [
      'box-sizing: border-box',
      'width: 155px',
      `height: ${DEFAULT_ICON}px`,
      'padding: 0 7px',
      'border-radius: 3px',
      'border: 1px solid #bbb',
      'background: #fff',
      'color: #222',
      'font-size: 12px'
    ].join(';');

    input.addEventListener('focus', () => {
      if (!isInvalid) {
        input.style.borderColor = '#f97316';
      }
    });

    input.addEventListener('blur', () => {
      input.style.borderColor = isInvalid ? '#ef4444' : '#bbb';
    });

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.textContent = LABELS.openButton;
    openBtn.style.cssText = [
      'box-sizing: border-box',
      `height: ${DEFAULT_ICON}px`,
      'padding: 0 9px',
      'border-radius: 3px',
      'border: none',
      'background: #f97316',
      'color: #fff',
      'font-weight: bold',
      'cursor: pointer',
      'font-size: 11px',
      'white-space: nowrap'
    ].join(';');

    function setIconSize(px) {
      const v = `${px}px`;
      toggleBtn.style.width = v;
      toggleBtn.style.height = v;
      input.style.height = v;
      openBtn.style.height = v;
    }

    function placeContainer() {
      let bottom = FALLBACK_BOTTOM;
      let right = FALLBACK_RIGHT;

      const search = document.querySelector('#search');
      if (search) {
        const r = search.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          // #search と同じ大きさにそろえる(枠 2px×2 + padding 5px×2 を除いた内側)
          const icon = Math.max(16, Math.round(r.width) - 14);
          setIconSize(icon);

          bottom = Math.round(window.innerHeight - r.top + GAP);
          right = Math.round(document.documentElement.clientWidth - r.right);
        }
      }

      const b = `${bottom}px`;
      const rt = `${right}px`;
      if (container.style.bottom !== b) container.style.bottom = b;
      if (container.style.right !== rt) container.style.right = rt;
    }

    let placeTimer = null;
    function schedulePlace() {
      clearTimeout(placeTimer);
      placeTimer = setTimeout(placeContainer, 150);
    }

    function setExpanded(nextState) {
      isOpen = nextState;
      panel.style.display = isOpen ? 'flex' : 'none';
      toggleBtn.textContent = isOpen ? LABELS.toggleOpen : LABELS.toggleClosed;
      toggleBtn.style.fontSize = isOpen ? '20px' : '16px';
      if (isOpen) {
        input.focus();
      }
    }

    function jumpInCurrentTab() {
      const coords = parseCoords(input.value);
      if (!coords) {
        isInvalid = true;
        input.style.outline = '2px solid #ef4444';
        input.style.borderColor = '#ef4444';
        input.placeholder = LABELS.invalidPlaceholder;
        return;
      }
      isInvalid = false;
      input.style.outline = '';
      input.style.borderColor = '#bbb';
      input.placeholder = LABELS.inputPlaceholder;

      const nextHash = `#${coords.lat},${coords.lng},${ZOOM}`;
      const prevHash = window.location.hash;

      setExpanded(false);

      if (prevHash === nextHash) {
        window.location.reload();
        return;
      }

      window.location.hash = nextHash;

      setTimeout(() => {
        if (window.location.hash === nextHash) {
          const expectedPrefix = `${coords.lat.slice(0, 7)},${coords.lng.slice(0, 7)}`;
          if (!prevHash.includes(expectedPrefix)) {
            window.location.reload();
          }
        }
      }, 350);
    }

    toggleBtn.addEventListener('click', () => {
      setExpanded(!isOpen);
    });

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        jumpInCurrentTab();
      }
    });

    openBtn.addEventListener('click', jumpInCurrentTab);

    panel.appendChild(input);
    panel.appendChild(openBtn);
    container.appendChild(toggleBtn);
    container.appendChild(panel);

    function attach() {
      document.body.appendChild(container);
      placeContainer();

      window.addEventListener('resize', schedulePlace);
      new MutationObserver((mutations) => {
        // 自分自身の変更は無視(無限ループ防止)
        if (mutations.every((m) => container.contains(m.target))) return;
        schedulePlace();
      }).observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style', 'class']
      });
      setTimeout(placeContainer, 500);
      setTimeout(placeContainer, 1500);
    }

    if (document.body) {
      attach();
    } else {
      window.addEventListener('DOMContentLoaded', attach, { once: true });
    }
  }

  mount();
})();
