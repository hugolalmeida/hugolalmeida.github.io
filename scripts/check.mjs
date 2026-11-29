// Validações da página. Sem dependências.
// Uso: node scripts/check.mjs  (sai com código 1 se houver erro)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['.git', 'node_modules', '.superpowers', 'tmp', 'docs']);

function walk(dir, root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, root, out);
    else out.push(relative(root, p).replaceAll('\\', '/'));
  }
  return out;
}

export function visibleText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Lê largura/altura de PNG e WebP (VP8, VP8L, VP8X) pelo cabeçalho.
export function imageSize(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const kind = buf.toString('ascii', 12, 16);
    if (kind === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (kind === 'VP8L') {
      const b = buf.readUInt32LE(21);
      return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 };
    }
    if (kind === 'VP8X') return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  }
  return { width: 0, height: 0 };
}

export function loadSite(root = ROOT) {
  const html = existsSync(join(root, 'index.html')) ? readFileSync(join(root, 'index.html'), 'utf8') : '';
  return { root, html, text: visibleText(html), files: walk(root, root) };
}

export function runChecks(site) {
  const errors = [];
  const { html } = site;
  if (!html) return ['index.html não encontrado'];
  if (!/<html lang="pt-BR">/.test(html)) errors.push('falta <html lang="pt-BR">');
  if (!/<title>[^<]+<\/title>/.test(html)) errors.push('falta <title>');
  if (!/<meta name="description" content="[^"]{50,}"/.test(html)) errors.push('falta meta description (≥ 50 caracteres)');

  const SECTIONS = ['inicio', 'servicos', 'projetos', 'depoimentos', 'como-funciona', 'sobre', 'faq', 'contato'];
  for (const id of SECTIONS) if (!html.includes(`id="${id}"`)) errors.push(`falta a seção #${id}`);

  const alts = [...html.matchAll(/<img[^>]*\salt="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const visible = (site.text + ' ' + alts).toLowerCase();
  for (const term of ['R$ 400', 'R$ 80', 'mais vendido', 'presencial', 'Canella']) {
    if (visible.includes(term.toLowerCase())) errors.push(`termo proibido visível: ${term}`);
  }
  if (/canellahub/i.test(html)) errors.push('termo proibido no HTML: canellahub');

  for (const [, href] of html.matchAll(/href="([^"]*wa\.me[^"]*)"/g)) {
    const m = href.match(/^https:\/\/wa\.me\/5524999877658\?text=(.+)$/);
    if (!m || !decodeURIComponent(m[1]).endsWith('(vim pelo site)')) errors.push(`link de WhatsApp inválido: ${href}`);
  }

  for (const [, src] of html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) {
    if (!site.files.includes(src)) errors.push(`imagem inexistente: ${src}`);
  }
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errors = runChecks(loadSite());
  if (errors.length) {
    for (const e of errors) console.error('✗ ' + e);
    process.exit(1);
  }
  console.log('✓ verificações ok');
}
