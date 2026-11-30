// ==UserScript==
// @name         minpoke-pgo Coord Jump
// @namespace    https://github.com/ARPeggioRev2/minpoke-pgo-coord-jump
// @version      1.5.1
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

  let isOpen = false;

  const container = document.createElement('div');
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
    if (input.style.outline !== 'rgb(239, 68, 68) solid 2px') {
      input.style.borderColor = '#f97316';
    }
  });

  input.addEventListener('blur', () => {
    input.style.borderColor = '#3f444c';
  });

  const openBtn = document.createElement('button');
  openBtn.type = 'button';
  openBtn.textContent = LABELS.openButton;
  openBtn.style.cssText = [
    'padding: 4px 9px',
    'border-radius: 5px',
    'border: none',
    'background: #f973
