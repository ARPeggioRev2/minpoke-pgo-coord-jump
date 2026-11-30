// ==UserScript==
// @name         minpoke-pgo Coord Jump
// @namespace    https://github.com/ARPeggioRev2/minpoke-pgo-coord-jump
// @version      1.5.2
// @description  みんポケ（ポケモンGO共有マップ）上で座標からズーム18へ同一タブ移動する補助スクリプト
// @downloadURL  https://raw.githubusercontent.com/ARPeggioRev2/minpoke-pgo-coord-jump/refs/heads/main/minpoke-pgo-coord-jump.user.js
// @updateURL    https://raw.githubusercontent.com/ARPeggioRev2/minpoke-pgo-coord-jump/refs/heads/main/minpoke-pgo-coord-jump.user.js
// @match        https://9db.jp/pokemongo/map*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const ZOOM = 18;

  const LABELS = {
    toggleClosed: '📍',
    toggleOpen: '×',
    inputPlaceholder: '緯度,経度 を貼り付け',
    invalidPlaceholder: '形式エラー（例: 34.651926,135.389648）',
    openButton: '移動(z18)'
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

    const container = document.createElement('div');
    container.id = 'minpoke-pgo-coord-jump-root';
    container.style.cssText = [
      'position: fixed',
      'bottom: 124px',
      'left: 12px',
      'z-index: 999999',
      'display: flex',
      'align-items: center',
      'gap: 6px',
      'padding: 5px 7px',
      'background: rgba(20, 22, 25, 0.94)',
      'border: 1px solid rgba(249, 115, 22, 0.45)',
      'border-radius: 8px',
      'box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45)',
      'font-family: sans-serif',
      'font-size: 12px'
    ].join(';');

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.textContent = LABELS.toggleClosed;
    toggleBtn.title = '座標ジャンプ';
    toggleBtn.style.cssText = [
      'padding: 4px 8px',
      'border-radius: 5px',
      'border: 1px solid rgba(249, 115, 22, 0.5)',
      'background: #26292e',
      'color: #f97316',
      'font-weight: bold',
      'cursor: pointer',
      'font-size: 13px',
      'line-height: 1.1',
      'white-space: nowrap'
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
      'width: 155px',
      'padding: 4px 7px',
      'border-radius: 5px',
      'border: 1px solid #3f444c',
      'background: #111316',
      'color: #f3f4f6',
      'font-size: 12px'
    ].join(';');

    input.addEventListener('focus', () => {
      if (!isInvalid) {
        input.style.borderColor = '#f97316';
      }
    });

    input.addEventListener('blur', () => {
      input.style.borderColor = isInvalid ? '#ef4444' : '#3f444c';
    });

    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.textContent = LABELS.openButton;
    openBtn.style.cssText = [
      'padding: 4px 9px',
      'border-radius: 5px',
      'border: none',
      'background: #f97316',
      'color: #111316',
      'font-weight: bold',
      'cursor: pointer',
      'font-size: 11px',
      'white-space: nowrap'
    ].join(';');

    function setExpanded(nextState) {
      isOpen = nextState;
      panel.style.display = isOpen ? 'flex' : 'none';
      toggleBtn.textContent = isOpen ? LABELS.toggleOpen : LABELS.toggleClosed;
      toggleBtn.style.color = isOpen ? '#f3f4f6' : '#f97316';
      if (isOpen) {
        input.focus();
      }
    }

    function jumpInCurrentTab() {
      const coords = parseCoords(input.value);
      if (!coords) {
        isInvalid = true;
        input.style.outline = '2px solid #ef4448';
        input.style.borderColor = '#ef4444';
        input.placeholder = LABELS.invalidPlaceholder;
        return;
      }
      isInvalid = false;
      input.style.outline = '';
      input.style.borderColor = '#3f444c';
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

    if (document.body) {
      document.body.appendChild(container);
    } else {
      window.addEventListener('DOMContentLoaded', () => {
        document.body.appendChild(container);
      }, { once: true });
    }
  }

  mount();
})();
