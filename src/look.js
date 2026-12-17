// Copyright (c) Synqt (Pty) Ltd. Licensed under the Apache License, Version 2.0 (see LICENSE).

import {colorTokens} from './generated.js';

// Where this file was loaded from, so the fonts beside it can be found. Read now: currentScript is only set while the
// script first runs.
export const SCRIPT_URL = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';

// The sheet's line icons and the Synqt wordmark. Icon paths are Phosphor Icons, Regular weight (@phosphor-icons/core
// 2.1.1, MIT licence, see THIRD_PARTY_NOTICES.md), on Phosphor's 256 by 256 grid; the wordmark paths and offsets are
// the master artwork. Never redraw them.

export const iconPaths = {
    lock: 'M208,80H176V56a48,48,0,0,0-96,0V80H48A16,16,0,0,0,32,96V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V96A16,16,0,0,0,208,80ZM96,56a32,32,0,0,1,64,0V80H96ZM208,208H48V96H208V208Zm-68-56a12,12,0,1,1-12-12A12,12,0,0,1,140,152Z',
    close: 'M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z',
    warning: 'M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm-8-80V80a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,172Z',
    chevronDown: 'M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z',
    copy: 'M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z',
    timer: 'M128,40a96,96,0,1,0,96,96A96.11,96.11,0,0,0,128,40Zm0,176a80,80,0,1,1,80-80A80.09,80.09,0,0,1,128,216ZM173.66,90.34a8,8,0,0,1,0,11.32l-40,40a8,8,0,0,1-11.32-11.32l40-40A8,8,0,0,1,173.66,90.34ZM96,16a8,8,0,0,1,8-8h48a8,8,0,0,1,0,16H104A8,8,0,0,1,96,16Z',
};

/** The wordmark's letters, each [x, y, path] on the 154.854 by 51.266 artwork. */
export const logoLetters = [
    [0.0, 10.8311, 'M14.81 11.49 C10.65 10.99 8.19 10.76 8.19 8.58 C8.19 6.73 10.21 5.61 13.29 5.61 C16.38 5.61 18.68 7.01 18.90 9.31 L26.47 9.31 C26.08 3.42 20.75 0.00 13.01 0.00 C5.61 -0.06 0.62 3.70 0.62 9.42 C0.62 15.14 5.83 16.88 12.56 17.66 C17.22 18.28 19.18 18.45 19.18 20.81 C19.18 22.83 17.16 23.89 13.86 23.89 C9.99 23.89 7.80 22.15 7.52 19.63 L0.00 19.63 C0.34 25.80 5.78 29.56 13.80 29.56 C21.82 29.56 26.92 25.91 26.92 20.19 C26.92 13.68 21.43 12.17 14.81 11.49 Z'],
    [60.7460, 10.8827, 'M16.55 0.00 C12.12 0.00 9.48 1.68 7.63 3.93 L6.90 0.34 L0.00 0.34 L0.00 29.17 L7.91 29.17 L7.91 14.42 C7.91 9.43 10.26 6.51 14.36 6.51 C18.46 6.51 20.20 9.09 20.20 13.97 L20.20 29.17 L28.11 29.17 L28.11 13.18 C28.11 3.31 22.78 0.00 16.55 0.00 Z'],
    [92.6092, 10.8827, 'M23.05 0.34 L22.05 0.34 L22.05 3.93 C20.19 1.61 17.35 0.00 13.41 0.00 C5.67 -0.06 0.00 5.89 0.00 14.81 C0.00 23.73 5.66 29.50 13.35 29.50 C17.33 29.50 20.14 27.82 22.04 25.46 L22.04 34.46 L22.05 34.46 L22.05 35.99 C22.05 38.41 24.02 40.38 26.45 40.38 L29.95 40.38 L29.95 19.25 C29.95 16.83 27.99 14.86 25.56 14.86 L22.05 14.86 L22.05 16.33 C21.53 20.35 18.98 23.05 15.15 23.05 C10.83 23.05 8.08 19.62 8.08 14.69 C8.08 9.75 10.83 6.44 15.15 6.44 C18.83 6.44 21.32 8.89 21.98 12.67 L22.05 12.64 L22.05 12.69 L25.56 12.69 C27.96 12.69 29.90 10.77 29.95 8.39 L29.95 8.32 C29.95 8.32 29.95 8.31 29.95 8.30 L29.95 0.33 L23.05 0.33 L23.05 0.34 Z'],
    [126.7834, 0.0, 'M0.00 19.19 C0.00 21.61 1.97 23.58 4.40 23.58 L7.91 23.58 L7.91 21.66 L7.91 21.66 L7.91 17.89 L14.53 17.89 L14.53 11.22 L7.91 11.22 L7.91 0.00 L0.00 0.00 L0.00 17.90 L0.00 19.19 L0.00 19.19 Z'],
    [126.7928, 25.7395, 'M10.77 7.63 C8.69 7.63 7.91 6.79 7.91 4.77 L7.91 0.75 C7.91 0.75 7.91 0.75 7.90 0.75 L7.90 0.00 L4.39 0.00 C1.97 0.00 0.00 1.97 0.00 4.39 L0.00 4.51 L0.00 6.06 L0.00 6.81 L0.03 6.81 C0.27 11.80 3.01 14.30 8.25 14.30 L14.70 14.30 L14.70 7.62 L10.77 7.62 L10.77 7.63 Z'],
    [27.3574, 11.2183, 'M30.74 0.00 L22.27 0.00 L15.43 20.53 L8.41 0.00 L0.00 0.00 L11.09 28.96 L6.78 40.05 L11.37 40.05 C13.67 40.05 15.73 38.64 16.56 36.50 L18.65 31.11 L30.73 0.00 L30.74 0.00 Z'],
];

/** The wordmark's dot, always brand magenta. */
export const logoDot = [145.7092, 31.0714, 'M4.57 9.14 C7.10 9.14 9.14 7.10 9.14 4.57 C9.14 2.05 7.10 0.00 4.57 0.00 C2.05 0.00 0.00 2.05 0.00 4.57 C0.00 7.10 2.05 9.14 4.57 9.14 Z'];

// The sheet's look: Synqt colour tokens, Instrument Sans, icons, the wordmark and the Orbit loader. Mobile type scale
// in Instrument Sans, spacing in 4, 8, 16 and 24, 12 radius cards and inputs, 48 high pill buttons, a visible focus
// ring, light and dark. Text sizes are in rem, so they grow with the browser's text size.

export const MAGENTA = '#F318FF';
/** Brand aqua, for the Orbit loader only. */
export const AQUA = '#27FFE2';

/** An inline SVG icon; decorative, as the control it sits on carries the label. */
export const icon = (name, size = 24) =>
    `<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 256 256" style="width:${size / 16}rem;height:${size / 16}rem"><path fill="currentColor" d="${iconPaths[name]}"/></svg>`;

/** The Synqt wordmark, 26 high: letters in the logo ink (positive on light, negative on dark), the dot always magenta. */
export const logo = (label) =>
    `<svg class="logo" role="img" aria-label="${label.replace(/[&"<]/g, (character) => `&#${character.charCodeAt(0)};`)}" viewBox="0 0 154.854 51.266"><g fill="var(--logo-ink)">` +
    logoLetters.map(([x, y, pathData]) => `<path transform="translate(${x} ${y})" d="${pathData}"/>`).join('') +
    `</g><path fill="${MAGENTA}" transform="translate(${logoDot[0]} ${logoDot[1]})" d="${logoDot[2]}"/></svg>`;

export let fontsAdded = false;

/** Instrument Sans, from the SDK's own font files. @font-face does not work inside a shadow root, so it goes in the page once. */
export function addFonts() {
    if (fontsAdded) return;
    fontsAdded = true;
    const face = (file, weight) =>
        `@font-face{font-family:SynqtInstrumentSans;font-weight:${weight};font-display:swap;src:url(${new URL(`fonts/${file}`, SCRIPT_URL || location.href)}) format("truetype")}`;
    const style = document.createElement('style');
    style.textContent = face('synqt_instrument_sans_regular.ttf', 400) + face('synqt_instrument_sans_medium.ttf', 500) + face('synqt_instrument_sans_semibold.ttf', 600);
    document.head.append(style);
}

export const css = `
:host { all: initial; }
dialog {
${colorTokens.light}
  color-scheme: light;
  font-family: SynqtInstrumentSans, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-size: 1rem; line-height: 1.3; color: var(--text); background: var(--surface);
  border: 0; padding: 0; margin: auto auto 0; width: 100%; max-width: 100%; max-height: 92dvh;
  border-radius: 16px 16px 0 0; box-sizing: border-box; overflow: hidden;
}
@media (prefers-color-scheme: dark) {
  dialog {
${colorTokens.dark}
color-scheme: dark;
  }
}
@media (min-width: 600px) { dialog { margin: auto; max-width: 500px; border-radius: 16px; max-height: 88dvh; } }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgba(26,28,41,.5); }
*, *::before, *::after { box-sizing: border-box; }
:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
h2, h3, p, fieldset, legend { margin: 0; padding: 0; border: 0; }
[hidden] { display: none !important; }
.icon { display: block; flex: none; }
header { display: flex; align-items: center; justify-content: space-between; padding: 8px 6px 8px 16px; border-bottom: 1px solid var(--border); }
.logo { height: 26px; width: auto; display: block; }
.icon-button { min-width: 44px; min-height: 44px; display: grid; place-items: center; background: none; border: 0; border-radius: 22px; color: var(--text); cursor: pointer; padding: 0; }
.icon-button:hover { background: var(--pressed-overlay); }
.icon-button.muted { color: var(--text-muted); }
.body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 16px 16px 8px; }
footer { border-top: 1px solid var(--border); padding: 8px 16px 16px; display: flex; flex-direction: column; gap: 8px; }
.card { background: var(--surface-panel); border-radius: 12px; padding: 16px; }
.eyebrow { font-size: .8125rem; font-weight: 500; letter-spacing: 1px; text-transform: uppercase; color: var(--eyebrow); }
.amount { font-size: 1.75rem; font-weight: 600; font-variant-numeric: tabular-nums; margin: 4px 0 16px; }
.rule { border: 0; border-top: 1px solid var(--border); margin: 0; }
.row { display: flex; align-items: center; gap: 16px; padding-top: 8px; min-height: 2rem; }
.row .label { color: var(--text-muted); }
.row .value { flex: 1; text-align: end; font-weight: 500; overflow-wrap: anywhere; }
.num { font-variant-numeric: tabular-nums; }
.row .copy-slot { width: 44px; flex: none; }
.title { font-size: 1.25rem; font-weight: 600; margin: 24px 0 8px; } /* ranks above the section headings (17 SemiBold) */
.muted { color: var(--text-muted); }
.intro { margin-bottom: 16px; }
.title.no-intro { margin-bottom: 16px; }
.section { font-size: 1.0625rem; font-weight: 600; margin: 8px 0 16px; display: block; }
.field { margin-bottom: 16px; }
.field label { display: block; font-weight: 500; margin-bottom: 8px; }
.field input, .field select {
  width: 100%; min-height: 52px; padding: 0 16px; font: inherit; color: var(--text); background: var(--surface);
  border: 1px solid var(--border-control); border-radius: 12px; appearance: none;
}
.field select { padding-right: 48px; background-image: none; }
.select { position: relative; }
.select .icon { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); pointer-events: none; }
.field input::placeholder { color: var(--placeholder); opacity: 1; }
.field input:focus, .field select:focus { outline: none; border: 2px solid var(--focus-ring); padding-left: 15px; }
.field [aria-invalid="true"] { border-color: var(--danger); }
.help { font-size: .8125rem; color: var(--text-muted); margin-top: 4px; }
.help.error { color: var(--danger); }
.help:empty { display: none; }
.tiles { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.tile { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 8px 16px; border: 1px solid var(--border-control); border-radius: 12px; font-weight: 500; cursor: pointer; background: var(--surface); }
.tile:has(input:checked) { border: 2px solid var(--action); background: var(--action-tint); padding: 7px 15px; }
.tile input { appearance: none; margin: 0; width: 20px; height: 20px; border: 2px solid var(--text-muted); border-radius: 50%; flex: none; display: grid; place-items: center; }
.tile input:checked { border-color: var(--action); }
.tile input:checked::after { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--action); }
.banner { display: flex; gap: 8px; align-items: flex-start; padding: 16px; margin-bottom: 16px; border-radius: 12px; background: var(--danger-tint); border: 1px solid var(--danger-line); color: var(--danger); white-space: pre-line; }
.button { min-height: 48px; width: 100%; padding: 12px 24px; border-radius: 999px; border: 0; font: inherit; font-weight: 500; font-variant-numeric: tabular-nums; cursor: pointer; background: var(--action); color: var(--on-action); }
.button:hover { box-shadow: inset 0 0 0 100px var(--pressed-overlay); }
.button.outline { background: var(--surface); color: var(--text); border: 1px solid var(--border-control); }
.field .label { font-weight: 500; margin-bottom: 8px; }
.banks-failed .banner { margin-bottom: 8px; }
.button[aria-disabled="true"] { position: relative; cursor: default; box-shadow: none; }
/* The text stays, unseen, as the button's name while the loader shows. */
.button[aria-disabled="true"] span { opacity: 0; }
.button .spinner { position: absolute; inset: 0; margin: auto; width: 28px; height: 28px; color: var(--text); }
.secure { display: flex; align-items: center; justify-content: center; text-align: center; gap: 8px; margin-top: 12px; font-size: .8125rem; color: var(--text-muted); }
/* Short viewports (landscape phones, high browser zoom): the fixed bars give the form their room back. */
@media (max-height: 500px) {
  dialog { max-height: 100dvh; }
  header { padding-block: 0; }
  footer { padding-bottom: 8px; }
}
.processing { position: absolute; inset: 0; background: var(--surface); display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 32px; gap: 8px; z-index: 2; }
.processing canvas { width: 72px; height: 72px; margin-bottom: 16px; }
.processing h2 { font-size: 1.25rem; font-weight: 600; }
.reference-card { border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin: 24px 0 8px; display: flex; flex-direction: column; align-items: flex-end; text-align: end; }
.reference-line { display: flex; align-items: center; justify-content: flex-end; width: 100%; margin-right: -12px; }
.reference-value { font-size: 1.5rem; font-weight: 600; overflow-wrap: anywhere; user-select: all; }
.countdown { font-size: 1.75rem; font-weight: 600; font-variant-numeric: tabular-nums; display: flex; gap: 8px; align-items: center; }
.reference-card .rule { width: 100%; margin: 16px 0 8px; }
.expired { color: var(--danger); }
.strong { font-weight: 500; margin-bottom: 8px; }
.notice { margin: 16px 0 8px; }
.notice h3 { font-size: 1rem; font-weight: 500; }
.notice p { margin-top: 8px; }
.qr { display: flex; flex-direction: column; align-items: center; margin: 16px 0; }
.qr-box { width: 240px; height: 240px; padding: 12px; background: #FFFFFF; border: 1px solid var(--border); border-radius: 12px; }
.qr-box img { width: 100%; height: 100%; image-rendering: pixelated; display: block; }
.qr p { font-size: .8125rem; margin-top: 8px; text-align: center; }
/* A zero-height anchor between the form and the footer: the toast sits just above the footer, however tall it is. */
.toast-anchor { position: relative; height: 0; }
.toast { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); background: var(--text); color: var(--surface); padding: 8px 16px; border-radius: 999px; z-index: 3; white-space: nowrap; }
.toast:empty { display: none; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
`;

/** Frames in one loop of the Lottie file (60fps), and how far aqua runs behind magenta. */
export const ORBIT_LOOP = 174;
export const ORBIT_DELAY = 7.2;

/**
 * The Synqt Orbit loader on `canvas`, drawn from the designer's Lottie file: a hub in the text colour, with a magenta
 * and an aqua dot that each turn once, glide into the hub and back out. Decorative, so the canvas is hidden from
 * screen readers; with reduced motion on it holds still. Returns a function that stops it.
 */
export function orbitLoader(canvas) {
    canvas.setAttribute('aria-hidden', 'true');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frameId;
    const draw = (ms) => {
        const size = canvas.clientWidth || 72;
        const scale = devicePixelRatio || 1;
        if (canvas.width !== size * scale) canvas.width = canvas.height = size * scale;
        const context = canvas.getContext('2d');
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, size, size);
        const unit = size / 100; // the Lottie canvas is 100 by 100
        const dot = (x, y, color) => {
            context.fillStyle = color;
            context.beginPath();
            context.arc(x, y, 11 * unit, 0, 2 * Math.PI);
            context.fill();
        };
        const centre = size / 2;
        dot(centre, centre, getComputedStyle(canvas).color);
        const frame = still ? 0 : (ms / 1000) * 60;
        // Later dots are drawn on top, as in the Lottie file: hub, then aqua, then magenta.
        for (const [offset, color] of [[ORBIT_DELAY, AQUA], [0, MAGENTA]]) {
            const [angle, distance] = orbitDot(frame - offset);
            const rad = (angle * Math.PI) / 180;
            dot(centre + distance * unit * Math.sin(rad), centre - distance * unit * Math.cos(rad), color);
        }
        if (!still) frameId = requestAnimationFrame(draw);
    };
    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
}

/**
 * Where an Orbit dot is at `frame` (60fps, looping every 174): degrees clockwise from the top, and distance from the
 * centre on the 100-unit canvas. Keyframes from the Lottie file: turn 0 to 96.05, glide in to 120.06, wait, glide out
 * from 149.99 to 174.
 */
export function orbitDot(frame) {
    const loopFrame = ((frame % ORBIT_LOOP) + ORBIT_LOOP) % ORBIT_LOOP;
    const angle = loopFrame < 96.05 ? 360 * ease(loopFrame / 96.05) : 360;
    if (loopFrame < 96.05) return [angle, 40];
    if (loopFrame < 120.06) return [angle, 40 * (1 - ease((loopFrame - 96.05) / 24.01))];
    if (loopFrame < 149.99) return [angle, 0];
    return [angle, 40 * ease((loopFrame - 149.99) / 24.01)];
}

/** The file's one easing curve, cubic-bezier(0.65, 0, 0.35, 1), solved for x by bisection. */
export function ease(progress) {
    const bezier = (curveTime, firstControl, secondControl) => 3 * (1 - curveTime) * (1 - curveTime) * curveTime * firstControl + 3 * (1 - curveTime) * curveTime * curveTime * secondControl + curveTime * curveTime * curveTime;
    let lo = 0;
    let hi = 1;
    for (let step = 0; step < 24; step++) {
        const mid = (lo + hi) / 2;
        if (bezier(mid, 0.65, 0.35) < progress) lo = mid;
        else hi = mid;
    }
    return bezier((lo + hi) / 2, 0, 1);
}
