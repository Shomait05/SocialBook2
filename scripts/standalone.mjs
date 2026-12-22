import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const output = resolve(root, 'standalone', 'SocialBook.html');
const indexPath = resolve(dist, 'index.html');
let html = await readFile(indexPath, 'utf8');

const mimeTypes = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

async function inlineFile(url, baseFile) {
  if (/^(?:data:|https?:|\/\/)/.test(url)) {
    throw new Error(`Expected a local build asset: ${url}`);
  }
  const path = fileURLToPath(new URL(url, pathToFileURL(baseFile)));
  const bytes = await readFile(path);
  return `data:${mimeTypes[extname(path)] ?? 'application/octet-stream'};base64,${bytes.toString('base64')}`;
}

// Inline the same production bundles used by the normal multi-file project.
for (const match of [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)]) {
  const href = /href="([^"]+)"/.exec(match[0])?.[1];
  if (!href) throw new Error('Stylesheet has no href');
  const cssPath = fileURLToPath(new URL(href, pathToFileURL(indexPath)));
  let css = await readFile(cssPath, 'utf8');
  for (const asset of [...css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)]) {
    if (asset[1].startsWith('data:')) continue;
    css = css.replace(asset[0], `url("${await inlineFile(asset[1], cssPath)}")`);
  }
  html = html.replace(match[0], () => `<style>${css}</style>`);
}

for (const match of [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*>\s*<\/script>/g)]) {
  const scriptPath = fileURLToPath(new URL(match[1], pathToFileURL(indexPath)));
  const script = (await readFile(scriptPath, 'utf8')).replace(/<\/script/gi, '<\\/script');
  html = html.replace(match[0], () => `<script type="module">${script}</script>`);
}

for (const match of [...html.matchAll(/<link\b[^>]*rel="icon"[^>]*>/g)]) {
  const href = /href="([^"]+)"/.exec(match[0])?.[1];
  if (href)
    html = html.replace(match[0], `<link rel="icon" href="${await inlineFile(href, indexPath)}">`);
}

if (/<(?:script|link)\b[^>]*(?:src|href)="(?!data:)/.test(html)) {
  throw new Error('The preview still depends on external files');
}

await mkdir(dirname(output), { recursive: true });
await writeFile(output, html);
console.log(`Created ${output}`);
