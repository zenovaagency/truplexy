/**
 * Shadow DOM styles. Every colour and size is a custom property the host page can override on `truplexy-chat`.
 *
 * Motion (described here because comments inside the stylesheet ship in the bundle): the launcher pops in whenever
 * it is shown, springs when pressed, and swaps Bubbly and the close icon by spinning the old one out fast and the new
 * one in. Bubbly bobs, blinks and glances aside in the launcher (only the small eye group moves inside the SVG; the
 * body is an image) and sits still in the header. The
 * window is closed by default and grows out of the launcher's centre (29px in from the side, 43px below the window)
 * when `data-state="open"` is set; element.ts hides it once it has faded out. Suggested questions rise in one after
 * another. Reduced motion keeps only the fades.
 *
 * The message box is one rounded field with the send button inside it. Focus draws an accent ring on the field's
 * border, with no glow. A team member's reply uses the same card as the assistant's; only its name line differs.
 *
 * The window is one sheet of frosted glass. `.panel` is the only element with a backdrop filter (it becomes the
 * backdrop root, so a filter on anything inside it would blur nothing); the header, bubbles, chips and message box are
 * translucent fills on top of it. The glass is --tx-bg let through by --tx-solid, over a soft wash of light (--tx-glow,
 * Bubbly's blue, violet and pink). It turns opaque where glass can't be drawn or isn't wanted: no backdrop-filter or
 * color-mix, reduced transparency, and the full-screen window on phones.
 *
 * Contrast is set for the worst page behind it: at 82% solid (88% in dark), muted text keeps about 4.5:1 with pure
 * black behind the light window and pure white behind the dark one. Lower --tx-solid only together with a stronger
 * --tx-muted.
 *
 * Suggested products sit under the reply as a row that scrolls sideways and snaps; one alone takes the full width. The
 * row runs to the window's edge, so a cut-off card shows there is more.
 *
 * The accent marks what the visitor does: the launcher, their messages, the send button. Accent fills darken a little
 * toward the foot (--tx-fill), which never weakens white text, and have a lit top edge. Dark themes lift the accent
 * toward the ink wherever it is text or an outline (--tx-accent-fg), and give accent fills a faint light edge
 * (--tx-ring), so a black or other dark accent still shows on the dark window.
 *
 * data-tx-pending holds the launcher back until the profile (with the business's look) arrives, so it doesn't jump. The
 * footer's wordmark is black, and turned white in the dark theme. A white accent (data-tx-light) gets dark text on it.
 */
export const STYLES = /* css */ `
:host {
  --tx-accent: var(--truplexy-accent, #0a0a0a);
  --tx-accent-ink: var(--truplexy-accent-ink, #ffffff);
  --tx-bg: var(--truplexy-background, #ffffff);
  --tx-surface: var(--truplexy-surface, rgb(255 255 255 / 0.72));
  --tx-ink: var(--truplexy-ink, #12101c);
  --tx-muted: var(--truplexy-muted, #4c4a5c);
  --tx-line: var(--truplexy-line, rgb(30 20 70 / 0.12));
  --tx-edge: rgb(255 255 255 / 0.75);
  --tx-solid: 82%;
  --tx-glow: var(--truplexy-glow, radial-gradient(95% 260px at 0 0, rgb(120 175 255 / 0.36), transparent), radial-gradient(95% 260px at 100% 0, rgb(255 150 210 / 0.3), transparent), radial-gradient(90% 220px at 50% 100%, rgb(165 140 255 / 0.24), transparent));
  --tx-fill: linear-gradient(transparent, rgb(0 0 0 / 0.16)), var(--tx-accent);
  --tx-lit: inset 0 1px 0 rgb(255 255 255 / 0.24), inset 0 0 0 1px var(--tx-ring);
  --tx-accent-fg: var(--tx-accent);
  --tx-ring: transparent;
  --tx-danger: var(--truplexy-danger, #a32f06);
  --tx-radius: var(--truplexy-radius, 24px);
  --tx-font: var(--truplexy-font, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif);
  --tx-width: var(--truplexy-width, 380px);
  --tx-height: var(--truplexy-height, 600px);
  --tx-x: var(--truplexy-offset-x, 20px);
  --tx-y: var(--truplexy-offset-y, 20px);
  --tx-z: var(--truplexy-z-index, 2147483000);
  --tx-shadow: 0 28px 70px -16px rgb(30 20 70 / 0.38), 0 6px 18px rgb(30 20 70 / 0.1);
  --tx-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --tx-out: cubic-bezier(0.16, 1, 0.3, 1);
  all: initial;
  font-family: var(--tx-font);
  color: var(--tx-ink);
  font-size: 15px;
  line-height: 1.45;
}
:host([hidden]) { display: none !important; }
:host([data-tx-pending]) .launcher { display: none; }
:host([data-tx-theme='dark']) {
  --tx-bg: var(--truplexy-background, #14121d);
  --tx-surface: var(--truplexy-surface, rgb(255 255 255 / 0.08));
  --tx-ink: var(--truplexy-ink, #f5f4fa);
  --tx-muted: var(--truplexy-muted, #d0cddd);
  --tx-line: var(--truplexy-line, rgb(255 255 255 / 0.14));
  --tx-edge: rgb(255 255 255 / 0.16); --tx-solid: 88%;
  --tx-accent-fg: color-mix(in oklab, var(--tx-accent), var(--tx-ink) 75%);
  --tx-ring: rgb(255 255 255 / 0.14);
  --tx-danger: var(--truplexy-danger, #fb923c);
}
@media (prefers-color-scheme: dark) {
  :host([data-tx-theme='auto']) {
    --tx-bg: var(--truplexy-background, #14121d);
    --tx-surface: var(--truplexy-surface, rgb(255 255 255 / 0.08));
    --tx-ink: var(--truplexy-ink, #f5f4fa);
    --tx-muted: var(--truplexy-muted, #d0cddd);
    --tx-line: var(--truplexy-line, rgb(255 255 255 / 0.14));
    --tx-edge: rgb(255 255 255 / 0.16); --tx-solid: 88%;
    --tx-accent-fg: color-mix(in oklab, var(--tx-accent), var(--tx-ink) 75%);
    --tx-ring: rgb(255 255 255 / 0.14);
    --tx-danger: var(--truplexy-danger, #fb923c);
  }
}
:host([data-tx-light]) {
  --tx-accent-ink: var(--truplexy-accent-ink, #12101c); --tx-accent-fg: var(--tx-ink); --tx-ring: rgb(30 20 70 / 0.12);
  --tx-fill: linear-gradient(135deg, rgb(120 175 255 / 0.3), rgb(165 140 255 / 0.16), rgb(255 150 210 / 0.3)), var(--tx-accent);
}
*, *::before, *::after { box-sizing: border-box; }
button, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--tx-accent-fg); outline-offset: 2px; }
[hidden] { display: none !important; }

.launcher {
  position: fixed; bottom: var(--tx-y); right: var(--tx-x); z-index: calc(var(--tx-z) + 1);
  width: 58px; height: 58px; border-radius: 50%; border: 0; padding: 0;
  display: grid; place-items: center;
  background: var(--tx-fill); color: var(--tx-accent-ink);
  box-shadow: var(--tx-lit), 0 0 0 5px rgb(255 255 255 / 0.28), var(--tx-shadow);
  -webkit-tap-highlight-color: transparent;
  transition: transform 0.35s var(--tx-spring), box-shadow 0.25s ease, opacity 0.15s ease 0.18s;
  animation: tx-pop 0.45s var(--tx-spring) backwards;
}
@media (hover: hover) {
  .launcher:hover { transform: translateY(-2px) scale(1.05); box-shadow: var(--tx-lit), 0 0 0 7px rgb(255 255 255 / 0.34), var(--tx-shadow); }
}
.launcher:active { transform: scale(0.92); transition-duration: 0.08s; }
:host([open]) .launcher { opacity: 0; visibility: hidden; transition: opacity 0.2s, visibility 0s 0.2s; }
.launcher .bubbly { width: 36px; height: 40px; margin: 4px 0 0 4px; transition: transform 0.4s var(--tx-spring); }
.launcher .bubbly svg { animation: tx-bob 3.4s ease-in-out infinite; }
.launcher .eyes { animation: tx-look 6s ease-in-out infinite; }
.launcher .eye { animation: tx-blink 4.6s infinite; }
@media (hover: hover) { :host(:not([open])) .launcher:hover .bubbly { transform: rotate(-6deg); } }
.bubbly { display: block; }
.bubbly svg { display: block; width: 100%; height: 100%; }
.eyes, .eye { transform-box: fill-box; transform-origin: center; }
@keyframes tx-bob { 50% { transform: translateY(-2.3%); } }
@keyframes tx-look { 0%, 22%, 60%, 100% { transform: none; } 30%, 52% { transform: translate(-40px, 6px); } }
@keyframes tx-blink { 0%, 87%, 93%, 100% { transform: none; } 90% { transform: scaleY(0.08); } }
:host([data-tx-position='left']) .launcher { right: auto; left: var(--tx-x); }
.badge {
  position: absolute; top: -2px; right: -2px; min-width: 20px; height: 20px; padding: 0 6px;
  border-radius: 10px; background: var(--tx-danger); color: #fff;
  font-size: 12px; font-weight: 700; line-height: 20px; text-align: center;
  border: 2px solid var(--tx-bg);
  animation: tx-pop 0.35s var(--tx-spring) backwards;
}
@keyframes tx-pop { from { opacity: 0; transform: scale(0.4); } }

.panel {
  position: fixed; z-index: var(--tx-z);
  bottom: var(--tx-y); right: var(--tx-x);
  width: min(var(--tx-width), calc(100vw - 2 * var(--tx-x)));
  height: min(var(--tx-height), calc(100vh - var(--tx-y) - 28px));
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--tx-glow), var(--tx-bg); border-radius: var(--tx-radius);
  box-shadow: 0 0 0 1px var(--tx-line), var(--tx-shadow);
  --r: 0px; --b: 0px;
  --from: inset(calc(100% - 58px - var(--b)) var(--r) var(--b) calc(100% - 58px - var(--r)) round 29px);
}
.panel::before { content: ''; position: absolute; inset: 0; background: var(--tx-fill); pointer-events: none; opacity: 0; transition: opacity 0.3s; }
.panel > * { transition: opacity 0.25s ease 0.25s; }
.panel:not([data-state='open']) { pointer-events: none; }
.panel:not([data-state='open'])::before { opacity: 1; }
.panel:not([data-state='open']) > * { opacity: 0; transition: opacity 0.1s; }
.panel::after { content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: inset 0 0 0 1px var(--tx-edge); }
@supports (color: color-mix(in srgb, red, red)) and ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .panel {
    background: var(--tx-glow), color-mix(in srgb, var(--tx-bg) var(--tx-solid), transparent);
    -webkit-backdrop-filter: blur(26px) saturate(1.8); backdrop-filter: blur(26px) saturate(1.8);
  }
}
:host([data-tx-position='left']) .panel { right: auto; left: var(--tx-x); --from: inset(calc(100% - 58px - var(--b)) calc(100% - 58px - var(--r)) var(--b) var(--r) round 29px); }

:host([mode='inline']) { display: block; }
:host([mode='inline']) .launcher { display: none; }
:host([mode='inline']) .panel {
  position: relative; inset: auto; width: 100%; height: var(--tx-height);
  box-shadow: 0 0 0 1px var(--tx-line); transition: none;
}

header { display: flex; align-items: center; gap: 12px; padding: 16px 14px 12px 18px; }
.avatar {
  flex: none; width: 42px; height: 42px; border-radius: 50%; overflow: hidden;
  display: grid; place-items: center; background: var(--tx-surface); box-shadow: 0 0 0 1px var(--tx-edge), 0 4px 12px -4px rgb(30 20 70 / 0.4);
}
.avatar img { width: 100%; height: 100%; object-fit: cover; }
.avatar .bubbly { width: 29px; height: 32px; margin: 3px 0 0 3px; }
.heading { flex: 1; min-width: 0; }
.title { margin: 0; font-size: 16px; font-weight: 650; letter-spacing: -0.01em; line-height: 1.25; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.subtitle { margin: 2px 0 0; font-size: 13px; color: var(--tx-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.icon {
  flex: none; width: 34px; height: 34px; border: 0; border-radius: 50%; padding: 0;
  display: grid; place-items: center; background: transparent; color: var(--tx-muted);
  transition: background-color 0.15s ease, color 0.15s ease;
}
.icon:hover { background: var(--tx-line); color: var(--tx-ink); }
.icon svg { width: 17px; height: 17px; }
:host([mode='inline']) .close { display: none; }

.log {
  flex: 1; overflow-y: auto; overscroll-behavior: contain;
  padding: 14px 16px 10px; display: flex; flex-direction: column; gap: 10px;
  scrollbar-width: thin;
  -webkit-mask-image: linear-gradient(transparent, #000 14px); mask-image: linear-gradient(transparent, #000 14px);
}
.msg { display: flex; flex-direction: column; max-width: 86%; gap: 4px; }
.msg.user { align-self: flex-end; align-items: flex-end; }
.msg.assistant { align-self: flex-start; }
.who { font-size: 12px; font-weight: 600; color: var(--tx-muted); padding: 0 4px; }
.bubble {
  padding: 10px 14px; border-radius: 18px; overflow-wrap: anywhere;
  background: var(--tx-surface); color: var(--tx-ink); box-shadow: inset 0 0 0 1px var(--tx-line);
}
.user .bubble { background: var(--tx-fill); color: var(--tx-accent-ink); box-shadow: var(--tx-lit), 0 6px 16px -8px rgb(30 20 70 / 0.5); border-bottom-right-radius: 6px; white-space: pre-wrap; }
.assistant .bubble { border-bottom-left-radius: 6px; }
.msg.notice-line { align-self: center; max-width: 92%; padding: 2px 8px; font-size: 12px; text-align: center; color: var(--tx-muted); }
.pending .bubble { opacity: 0.65; }
.bubble p { margin: 0; }
.bubble p + p, .bubble p + ul, .bubble p + ol, .bubble ul + p, .bubble ol + p, .bubble pre + p, .bubble p + pre { margin-top: 8px; }
.bubble ul, .bubble ol { margin: 0; padding-left: 20px; }
.bubble li + li { margin-top: 2px; }
.bubble a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
.bubble code { font-size: 0.9em; padding: 1px 5px; border-radius: 5px; background: rgb(127 127 127 / 0.15); }
.bubble pre { margin: 0; padding: 10px; border-radius: 10px; overflow-x: auto; background: rgb(127 127 127 / 0.12); }
.bubble pre code { padding: 0; background: none; }
.sources { margin: 4px 0 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: 6px; max-width: 100%; }
.sources li { display: flex; min-width: 0; max-width: 100%; }
.sources a {
  display: inline-flex; align-items: center; gap: 5px; min-width: 0; height: 28px; padding: 0 9px 0 12px; border-radius: 999px;
  font-size: 12px; font-weight: 500; line-height: 1; text-decoration: none; color: var(--tx-ink); background: var(--tx-surface);
  box-shadow: inset 0 0 0 1px var(--tx-line); transition: box-shadow 0.15s ease;
}
.sources span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.5; }
.sources svg { flex: none; width: 12px; height: 12px; color: var(--tx-muted); }
.sources a:hover { box-shadow: inset 0 0 0 1.5px var(--tx-accent-fg); }
.sources a:hover svg { color: inherit; }
.msg.wide { max-width: 100%; width: 100%; }
.wide > * { max-width: 86%; align-self: flex-start; }
.wide > .products {
  max-width: none; align-self: stretch; margin: 4px -16px 0; padding: 2px 16px 6px; list-style: none;
  display: flex; gap: 8px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; scrollbar-width: thin;
}
.products li { flex: none; width: 176px; scroll-snap-align: start; display: flex; }
.products li:only-child { width: 100%; }
.product {
  width: 100%; display: flex; flex-direction: column; gap: 3px; padding: 6px 6px 12px; border-radius: 16px;
  color: inherit; text-decoration: none; background: var(--tx-surface); box-shadow: inset 0 0 0 1px var(--tx-line);
  transition: box-shadow 0.15s ease;
}
a.product:hover { box-shadow: inset 0 0 0 1.5px var(--tx-accent-fg); }
.product img { width: 100%; height: 132px; margin-bottom: 5px; border-radius: 11px; object-fit: contain; background: #fff; }
.product span { padding: 0 6px; font-size: 13px; line-height: 1.35; overflow-wrap: anywhere; }
.product .p-name { font-size: 14px; font-weight: 600; }
.product .p-name, .product .p-text { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.product .p-price { font-weight: 600; }
.product .p-stock, .product .p-text { color: var(--tx-muted); }
.products li:only-child .p-text { -webkit-line-clamp: 4; }
.photo-sent { display: block; max-width: 220px; max-height: 240px; border-radius: 18px; box-shadow: 0 0 0 1px var(--tx-line); }
.pending .photo-sent { opacity: 0.65; }
.failed { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--tx-danger); padding: 0 4px; }
.failed button { border: 0; background: none; padding: 0; font-weight: 700; color: inherit; text-decoration: underline; }
.in, .typing { transform-origin: 0 100%; animation: tx-pop 0.4s var(--tx-out) backwards; }
.user.in { transform-origin: 100% 100%; }
.grow .bubble { overflow: hidden; }
.grow .bubble > * { min-width: var(--full); }
.grow .w { animation: tx-rise 0.3s ease calc(var(--w) * var(--step)) backwards; }
.dots { display: inline-flex; gap: 5px; padding: 7px 1px; }
.dots i { width: 8px; height: 8px; border-radius: 50%; background: #5b9dff; animation: tx-dot 1.2s infinite ease-in-out; }
.dots i:nth-child(2) { background: #9a7bff; animation-delay: 0.15s; }
.dots i:nth-child(3) { background: #ee72c0; animation-delay: 0.3s; }
@keyframes tx-dot { 0%, 60%, 100% { opacity: 0.45; transform: none; } 30% { opacity: 1; transform: translateY(-5px); } }

.notice { margin: 0 16px 8px; padding: 9px 12px; border-radius: 14px; font-size: 13px; color: var(--tx-muted); background: var(--tx-surface); text-align: center; }
.actions { display: flex; justify-content: center; padding: 0 16px 8px; }
.handoff {
  border: 1px solid var(--tx-accent-fg); color: var(--tx-accent-fg); background: transparent;
  border-radius: 999px; padding: 7px 16px; font-size: 14px; font-weight: 600;
}
.handoff:hover { background: var(--tx-fill); color: var(--tx-accent-ink); }
.handoff:disabled { opacity: 0.5; cursor: default; }

.details { display: grid; gap: 8px; padding: 12px 16px 10px; border-top: 1px solid var(--tx-line); }
.details[hidden], .composer[hidden], .closed[hidden] { display: none; }
.closed { display: grid; gap: 10px; justify-items: center; padding: 12px 16px 10px; border-top: 1px solid var(--tx-line); }
.closed p { margin: 0; font-size: 13px; color: var(--tx-muted); text-align: center; }
.closed-new {
  border: 0; background: var(--tx-fill); color: var(--tx-accent-ink); cursor: pointer; box-shadow: var(--tx-lit);
  border-radius: 999px; padding: 9px 18px; min-height: 40px; font-size: 14px; font-weight: 600;
}
.closed-new:hover { opacity: 0.86; }
.details p { margin: 0; }
.details-title { font-weight: 600; }
.details-hint { font-size: 13px; color: var(--tx-muted); }
.details input {
  border: 1px solid var(--tx-line); border-radius: 14px; padding: 10px 14px; min-height: 44px;
  font: inherit; color: inherit; background: var(--tx-surface); outline: none;
  transition: border-color 0.2s ease;
}
.details input:focus { border-color: var(--tx-accent-fg); }
.details input::placeholder { color: var(--tx-muted); }
.details-error { font-size: 13px; color: var(--tx-danger); }
.details-buttons { display: flex; justify-content: flex-end; gap: 8px; }
.details-buttons button { border-radius: 999px; padding: 8px 16px; font-size: 14px; font-weight: 600; cursor: pointer; }
.details-cancel { border: 1px solid var(--tx-line); background: transparent; color: var(--tx-muted); }
.details-start { border: 0; background: var(--tx-fill); color: var(--tx-accent-ink); box-shadow: var(--tx-lit); }
.composer { padding: 6px 14px 8px; }
.brand {
  display: flex; align-items: center; justify-content: center; gap: 5px;
  padding: 2px 12px 9px; font-size: 11px; line-height: 1.4;
  color: var(--tx-muted); text-decoration: none;
}
.brand img { display: block; height: 16px; width: auto; opacity: 0.85; transition: opacity 0.15s; }
.brand:hover, .brand:focus-visible { color: var(--tx-ink); }
.brand:hover img, .brand:focus-visible img { opacity: 1; }
:host([data-tx-theme='dark']) .wordmark { filter: brightness(0) invert(1); }
@media (prefers-color-scheme: dark) {
  :host([data-tx-theme='auto']) .wordmark { filter: brightness(0) invert(1); }
}
.field {
  display: flex; align-items: flex-end; gap: 6px; padding: 4px 4px 4px 16px;
  border-radius: 24px; background: var(--tx-surface);
  box-shadow: inset 0 0 0 1px var(--tx-line), 0 8px 20px -12px rgb(30 20 70 / 0.35);
  transition: background-color 0.2s ease, box-shadow 0.2s ease;
}
.field:focus-within {
  background: var(--tx-bg);
  box-shadow: inset 0 0 0 1.5px var(--tx-accent-fg);
}
.photos .field { padding-left: 4px; }
.photo { width: 38px; height: 38px; }
.photo svg { width: 20px; height: 20px; }
.preview { position: relative; width: max-content; margin: 0 0 8px 6px; }
.preview img { display: block; width: 72px; height: 72px; object-fit: cover; border-radius: 14px; box-shadow: 0 0 0 1px var(--tx-line); }
.unphoto, .unphoto:hover { position: absolute; top: -8px; right: -10px; width: 26px; height: 26px; background: var(--tx-ink); color: var(--tx-bg); }
.unphoto svg { width: 12px; height: 12px; }
.field textarea {
  flex: 1; min-width: 0; resize: none; border: 0; margin: 0; padding: 8px 0;
  min-height: 38px; max-height: 128px; line-height: 1.4;
  background: transparent; outline: none; scrollbar-width: thin;
}
textarea::placeholder { color: var(--tx-muted); }
.send {
  flex: none; width: 38px; height: 38px; border: 0; border-radius: 50%; padding: 0;
  display: grid; place-items: center; background: var(--tx-fill); color: var(--tx-accent-ink);
  box-shadow: var(--tx-lit);
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, transform 0.35s var(--tx-spring);
}
@media (hover: hover) { .send:not(:disabled):hover { opacity: 0.86; } }
.send:not(:disabled):active { transform: scale(0.9); transition-duration: 0.08s; }
.send:disabled { background: var(--tx-line); color: var(--tx-muted); box-shadow: none; transform: scale(0.9); cursor: default; }
.send svg { width: 18px; height: 18px; }
.suggestions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; padding: 2px 14px 6px; }
.chip {
  max-width: 100%; border: 1px solid var(--tx-line); border-radius: 999px; padding: 7px 13px;
  background: var(--tx-surface);
  font-size: 13.5px; font-weight: 500; line-height: 1.3; text-align: left;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease, transform 0.3s var(--tx-spring);
  animation: tx-rise 0.4s var(--tx-out) calc(var(--i, 0) * 50ms + 120ms) backwards;
}
@media (hover: hover) { .chip:hover { background: var(--tx-accent); border-color: var(--tx-accent); color: var(--tx-accent-ink); } }
.chip:active { transform: scale(0.96); }
@keyframes tx-rise { from { opacity: 0; transform: translateY(6px); } }

@media (prefers-reduced-transparency: reduce) { :host([data-tx-theme]) { --tx-solid: 100%; } }
@media (max-width: 480px) {
  :host(:not([mode='inline'])) { --tx-solid: 100%; }
  :host(:not([mode='inline'])) .panel::after { content: none; }
  :host(:not([mode='inline'])) .panel {
    inset: 0; width: 100%; height: 100%; max-height: none; border-radius: 0; box-shadow: none;
    --r: var(--tx-x); --b: var(--tx-y);
  }
  textarea, .details input { font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .launcher, .launcher > *, .badge, .panel, .log, .send, .chip { transform: none !important; }
  .dots i, .bubbly *, .msg, .w { animation: none !important; }
  .panel { clip-path: none !important; }
  .panel:not([data-state='open']) { opacity: 0; }
  .panel::before { content: none; }
}
`;
