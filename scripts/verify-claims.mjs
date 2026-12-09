/**
 * Honesty audit for the built homepage. Run after `npm run build`:
 *
 *   npm run verify
 *
 * 1. Every visible mention of a channel that is not live must sit close to a
 *    "Coming soon" label (badge, diagram node, status row or footer list). This
 *    covers the homepage and every built page under /channels, /docs, /pricing,
 *    /solutions and /blog.
 * 2. No chat bubble (demo conversation) may mention a channel that is not live.
 * 3. Platforms connected in one click (`connect` in the registry) have no
 *    setup docs: no /docs/<id> page, and their channel page doesn't link to one.
 *
 * The list of non-live channels comes straight from the registry in
 * src/data/channels.ts (Node strips its types on import), so flipping a
 * channel to 'live' there updates this check too.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { CONNECT_CHANNELS, SOON_CHANNELS } from '../src/data/channels.ts';

const NOT_LIVE = SOON_CHANNELS.map((c) => c.name);
const WINDOW = 700; // characters of markup either side of a mention

// Scripts, styles, comments and inline SVG carry no visible text (no
// component uses SVG <text>); SVG path data would only pad the distance
// between a channel name and its label.
// With an on-demand route (src/pages/api/*) the static pages are in dist/client.
const distRoot = new URL('../dist/', import.meta.url);
const dist = existsSync(new URL('client/', distRoot)) ? new URL('client/', distRoot) : distRoot;
const strip = (file) =>
  readFileSync(file, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<svg[\s\S]*?<\/svg>/g, '');

/** Every index.html under dist/<dir>. */
function pagesUnder(dir) {
  const root = new URL(dir, dist);
  const walk = (path) =>
    readdirSync(path).flatMap((name) => {
      const full = new URL(name + (statSync(new URL(name, path)).isDirectory() ? '/' : ''), path);
      return full.pathname.endsWith('/') ? walk(full) : name === 'index.html' ? [full] : [];
    });
  try {
    return walk(root);
  } catch {
    return [];
  }
}

const pages = [new URL('index.html', dist), ...pagesUnder('channels/'), ...pagesUnder('docs/'), ...pagesUnder('pricing/'), ...pagesUnder('solutions/'), ...pagesUnder('blog/')];
const html = strip(pages[0]);

let failures = 0;

for (const name of NOT_LIVE) {
  let count = 0;
  for (const file of pages) {
    const page = strip(file);
    let from = 0;
    for (;;) {
      const i = page.indexOf(name, from);
      if (i === -1) break;
      from = i + name.length;
      // Skip occurrences inside attribute values (aria-labels, titles, classes).
      const lastOpen = page.lastIndexOf('<', i);
      const lastClose = page.lastIndexOf('>', i);
      if (lastOpen > lastClose) continue;
      count++;
      const near = page.slice(Math.max(0, i - WINDOW), i + WINDOW);
      if (!/Coming soon/i.test(near)) {
        failures++;
        console.log(`✗ "${name}" mentioned without a nearby Coming soon label in ${file.pathname.split('/dist/')[1]}: …${page.slice(i - 60, i + 60).replace(/\s+/g, ' ')}…`);
      }
    }
  }
  console.log(`  ${name.padEnd(16)} ${count} visible mention(s)`);
}
console.log(`  ${pages.length} pages checked`);

// Demo text: chat bubbles, plus any element marked data-demo (the day-cycle's transcript).
const bubbles = [...html.matchAll(/class="[^"]*\bbubble\b[^"]*"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => m[1]);
const marked = [...html.matchAll(/<(\w+)\b[^>]*\bdata-demo\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2]);
for (const b of [...bubbles, ...marked]) {
  const hit = NOT_LIVE.find((n) => b.includes(n));
  if (hit) {
    failures++;
    console.log(`✗ demo text mentions non-live channel "${hit}": ${b.replace(/<[^>]+>/g, '').trim().slice(0, 100)}`);
  }
}
console.log(`  ${bubbles.length} demo bubbles + ${marked.length} marked demo lines checked`);

// One-click Connect platforms: no docs page, and no link from their channel page into /docs.
const built = (path) => {
  try {
    return statSync(new URL(path, dist)).isFile();
  } catch {
    return false;
  }
};
for (const c of CONNECT_CHANNELS) {
  if (built(`docs/${c.id}/index.html`)) {
    failures++;
    console.log(`✗ ${c.name} connects in one click but has a docs page at /docs/${c.id}`);
  }
  if (built(`channels/${c.id}/index.html`)) {
    const page = strip(new URL(`channels/${c.id}/index.html`, dist));
    if (/href="\/docs\/(?!web-sdk|api|webhooks)/.test(page.replace(/<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/g, ''))) {
      failures++;
      console.log(`✗ /channels/${c.id} links to a setup guide; it should point at Connect in the dashboard`);
    }
  }
}
console.log(`  ${CONNECT_CHANNELS.length} one-click platforms checked for setup docs`);

if (failures) {
  console.log(`\nHonesty audit FAILED (${failures}).`);
  process.exit(1);
}
console.log('\nHonesty audit passed.');
