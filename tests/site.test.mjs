import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadSite, runChecks, imageSize, visibleText } from '../scripts/check.mjs';

const IMG = join(loadSite().root, 'assets', 'img');
const WEBPS = ['hugo-almeida', 'libby-catalogo', 'libby-execucoes', 'ebooks-inicio', 'structflow-inicio'];

test('images-ready', () => {
  for (const name of WEBPS) {
    const p = join(IMG, `${name}.webp`);
    assert.ok(existsSync(p), `falta ${name}.webp`);
    assert.ok(statSync(p).size <= 300 * 1024, `${name}.webp maior que 300 KB`);
    const { width } = imageSize(readFileSync(p));
    assert.ok(width > 0 && width <= 1600, `${name}.webp com largura ${width}`);
  }
  const og = imageSize(readFileSync(join(IMG, 'og-image.png')));
  assert.deepEqual([og.width, og.height], [1200, 630]);
  assert.ok(existsSync(join(loadSite().root, 'favicon.svg')), 'falta favicon.svg');
});

test('page-basics', () => {
  const site = loadSite();
  assert.match(site.html, /<html lang="pt-BR">/);
  assert.match(site.html, /<title>Hugo L\. Almeida/);
  assert.deepEqual(runChecks(site), []);
});

// ---------- Task 3: conteúdo ----------
const site = () => loadSite();
const attrs = (html, tag) => [...html.matchAll(new RegExp(String.raw`<${tag}(?=[\s>])([^>]*)>`, 'gi'))].map((m) => m[1]);
const attr = (a, name) => (a.match(new RegExp(String.raw`(?:^|\s)${name}="([^"]*)"`, 'i')) || [])[1];
const hrefs = (html) => attrs(html, 'a').map((a) => attr(a, 'href')).filter(Boolean);
// conta elementos cuja lista de classes contém exatamente `cls`
const count = (html, cls) => [...html.matchAll(/class="([^"]*)"/g)].filter((m) => m[1].split(/\s+/).includes(cls)).length;
const section = (html, id) => (html.match(new RegExp(String.raw`<section[^>]*id="${id}"[\s\S]*?</section>`)) || [''])[0];

test('sections-order', () => {
  const ids = [...site().html.matchAll(/<section[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['inicio', 'servicos', 'projetos', 'depoimentos', 'como-funciona', 'sobre', 'faq', 'contato']);
});

test('services-and-prices', () => {
  const s = section(site().html, 'servicos');
  assert.equal(count(s, 'service-card'), 6);
  const t = visibleText(s);
  assert.match(t, /valor sob consulta/);
  assert.match(t, /valor sob orçamento/);
  assert.equal((t.match(/sob orçamento/gi) || []).length, 5);
  assert.ok(!/R\$\s*60|R\$\s*250/.test(t));
});

test('forbidden-terms', () => {
  const { html, text } = site();
  const alts = attrs(html, 'img').map((a) => attr(a, 'alt') || '').join(' ');
  for (const term of ['R$ 400', 'R$ 80', 'mais vendido', 'presencial', 'Canella']) {
    assert.ok(!(text + ' ' + alts).toLowerCase().includes(term.toLowerCase()), `termo proibido visível: ${term}`);
  }
  assert.ok(!html.toLowerCase().includes('canellahub'), 'canellahub no HTML');
});

test('whatsapp-links-decode', () => {
  const wa = hrefs(site().html).filter((h) => h.includes('wa.me'));
  assert.ok(wa.length >= 3, 'esperava ao menos 3 links de WhatsApp');
  for (const h of wa) {
    const m = h.match(/^https:\/\/wa\.me\/5524999877658\?text=(.+)$/);
    assert.ok(m, `link inválido: ${h}`);
    assert.match(decodeURIComponent(m[1]), /\(vim pelo site\)$/);
  }
  const msgs = wa.map((h) => decodeURIComponent(h.split('text=')[1]));
  assert.ok(msgs.includes('Olá, Hugo! Quero agendar a sessão de diagnóstico. (vim pelo site)'));
});

test('projects', () => {
  const { html } = site();
  const p = section(html, 'projetos');
  assert.equal(count(p, 'project'), 4);
  for (const name of ['Libby', 'DisBot', 'Biblioteca de Ebooks', 'StructFlow']) assert.ok(visibleText(p).includes(name), name);
  const links = hrefs(html);
  assert.ok(links.includes('https://structflow.vercel.app/'));
  assert.ok(links.includes('https://github.com/Tsug07/DisBot_Canella'));
  assert.ok(links.includes('https://hugolalmeida.github.io/hugo-almeida-portfolio/'));
});

test('faq-content', () => {
  const f = section(site().html, 'faq');
  assert.equal((f.match(/<details class="faq-item"/g) || []).length, 8);
  const t = visibleText(f);
  for (const frag of ['Definido na proposta', 'Pix', 'entrada', 'restante na entrega', 'sob consulta', 'videochamada', '24 horas', 'Meta One']) {
    assert.ok(t.includes(frag), `FAQ sem: ${frag}`);
  }
});

test('contacts', () => {
  const { html, text } = site();
  const links = hrefs(html);
  for (const l of ['mailto:hugogule@gmail.com', 'https://www.linkedin.com/in/hugollalmeida/', 'https://github.com/hugolalmeida', 'https://www.instagram.com/hugollalmeida/']) {
    assert.ok(links.includes(l), `falta ${l}`);
  }
  assert.match(text, /terça e quinta, 18h–20h/);
  assert.match(text, /sábado, 9h–14h/);
  assert.match(visibleText((html.match(/<footer class="site-footer"[\s\S]*?<\/footer>/) || [''])[0]), /H Solutions/);
  assert.equal((text.match(/H Solutions/g) || []).length, 1, 'H Solutions só no rodapé');
});

test('testimonials-hidden', () => {
  const { html } = site();
  assert.match(html, /<section[^>]*id="depoimentos"[^>]*\bhidden\b/);
  assert.ok(!hrefs(html).includes('#depoimentos'));
  const ld = (html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1] || '';
  assert.ok(!/depoiment|review/i.test(ld));
});

test('json-ld', () => {
  const raw = (site().html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1];
  assert.ok(raw, 'sem JSON-LD');
  const ld = JSON.parse(raw);
  assert.equal(ld['@type'], 'ProfessionalService');
  assert.equal(ld.name, 'Hugo L. Almeida');
  const offers = JSON.stringify(ld);
  assert.ok(!/"60"|"250"/.test(offers), 'JSON-LD ainda publica preço fixo do diagnóstico ou do agente');
  assert.ok(offers.includes('Sessão de diagnóstico') && offers.includes('Configuração de agente de IA no WhatsApp'));
});

test('content-without-js', () => {
  const { html } = site();
  const hiddenEls = [...html.matchAll(/<(\w+)[^>]*\s(hidden|style="[^"]*display:\s*none)[^>]*>/g)];
  assert.equal(hiddenEls.length, 1, 'só #depoimentos pode estar oculto');
  assert.match(html, /<details class="nav-mobile"/);
});

test('images-have-alt', () => {
  const imgs = attrs(site().html, 'img');
  assert.equal(imgs.length, 5);
  imgs.forEach((a, i) => {
    assert.ok((attr(a, 'alt') || '').trim(), `img ${i} sem alt`);
    assert.ok(attr(a, 'width') && attr(a, 'height'), `img ${i} sem width/height`);
    assert.ok(existsSync(join(loadSite().root, attr(a, 'src'))), `img ${i} aponta para arquivo inexistente`);
  });
});

test('runChecks-catches-content-errors', () => {
  const good = loadSite();
  const bad = (html) => runChecks({ ...good, html, text: visibleText(html) });
  assert.ok(bad(good.html.replace('Planilhas que ninguém aguenta mais', 'Planilhas que ninguém aguenta mais R$ 400')).some((e) => e.includes('R$ 400')));
  assert.ok(bad(good.html.replace('(vim%20pelo%20site)', '')).some((e) => e.includes('WhatsApp')));
  assert.ok(bad(good.html.replace('id="faq"', 'id="duvidas"')).some((e) => e.includes('faq')));
});

// ---------- Task 4: visual ----------
const css = (f) => (existsSync(join(loadSite().root, 'assets', 'css', f)) ? readFileSync(join(loadSite().root, 'assets', 'css', f), 'utf8') : '');

test('css-tokens', () => {
  const t = css('tokens.css').toLowerCase();
  for (const c of ['#141318', '#e5e1e9', '#c9c4d3', '#c7bfff', '#a79cf9', '#180064']) {
    assert.ok(t.includes(c), `tokens sem ${c}`);
  }
  for (const f of ['Mulish', 'Instrument Sans', 'Source Code Pro']) assert.ok(css('tokens.css').includes(f), `tokens sem ${f}`);
  for (const c of ['#110d24', '#f1edff', '#aaa4c4', '#b9a0ff', '#779cff']) assert.ok(t.includes(c), `links sem ${c}`);
  for (const f of ['Manrope', 'DM Sans', 'Georgia']) assert.ok(css('tokens.css').includes(f), `links sem fonte ${f}`);
  const { html } = loadSite();
  assert.ok(html.includes('href="assets/css/tokens.css"') && html.includes('href="assets/css/site.css"'), 'CSS não ligado no HTML');
  assert.match(html, /family=Mulish|family=Instrument\+Sans/);
  assert.ok(!/M17\.472/.test(html), 'logo oficial do WhatsApp');
});

test('editorial-motion', () => {
  const s = css('site.css');
  assert.match(s, /@media \(hover: hover\) and \(pointer: fine\)/);
  assert.match(s, /scale\(0\.97\)/);
  assert.match(s, /#141318|var\(--bg\)/);
  assert.ok(!/transition:[^;{}]*background-color/.test(s), 'transição não anima background-color');
  assert.ok(!/transition:[^;{}]*\bcolor\b/.test(s), 'transição não anima color');
  const durations = [...s.matchAll(/transition:[^;]*?(\d*\.?\d+)s/g)].map((m) => Number(m[1]));
  assert.ok(durations.length > 0, 'sem transição');
  assert.ok(durations.every((n) => n < 0.3), `transição ≥ 300ms: ${durations}`);
});

test('reduced-motion-css', () => {
  const s = css('site.css');
  const block = (s.match(/@media \(prefers-reduced-motion: reduce\)\s*\{([\s\S]*?)\n\}/) || [])[1] || '';
  assert.match(block, /animation:\s*none/);
  assert.match(block, /transition:\s*none/);
});

test('no-eyebrow-labels', () => {
  assert.ok(!/class="eyebrow"/.test(loadSite().html), 'rótulo acima de título é proibido pela direção visual');
});

// ---------- Task 5: JS ----------
test('js-syntax-and-guard', async () => {
  const { execFileSync } = await import('node:child_process');
  const file = join(loadSite().root, 'assets', 'js', 'site.js');
  assert.ok(existsSync(file), 'falta site.js');
  execFileSync(process.execPath, ['--check', file]);
  const js = readFileSync(file, 'utf8');
  assert.ok(js.includes("matchMedia('(prefers-reduced-motion: reduce)')"), 'sem checagem de movimento reduzido');
  assert.ok(js.includes("'IntersectionObserver' in window"), 'sem guarda para IntersectionObserver');
  assert.match(loadSite().html, /<script src="assets\/js\/site\.js" defer><\/script>/);
});

test('lists-keep-wrap-centering', () => {
  // regressão: "ul[role=list] { margin: 0 }" anulava o margin-inline:auto da .wrap e colava a faixa lavanda na borda
  const s = css('site.css');
  const rule = (s.match(/ul\[role='list'\][^{]*\{([^}]*)\}/) || [])[1] || '';
  assert.ok(!/(^|;|\s)margin\s*:/.test(rule), 'a regra de listas não pode zerar margin-inline');
});

// ---------- Task 6: publicação ----------
test('deploy-publishes-only-site-files', () => {
  const p = join(loadSite().root, '.github', 'workflows', 'pages.yml');
  assert.ok(existsSync(p), 'falta pages.yml');
  const y = readFileSync(p, 'utf8');
  assert.match(y, /npm test/);
  assert.match(y, /cp -r index\.html 404\.html favicon\.svg assets links en _site\//);
  assert.match(y, /cp -r kit _site\//);
  assert.match(y, /path: _site/);
  for (const leak of ['docs', 'PRODUCT.md', '.impeccable', 'tools']) assert.ok(!new RegExp(`cp[^\n]*${leak.replace('.', '\.')}`).test(y), `publicaria ${leak}`);
});

// ---------- Task 7: segurança ----------
test('external-links-safe', () => {
  for (const a of attrs(loadSite().html, 'a')) {
    if (attr(a, 'target') === '_blank') assert.equal(attr(a, 'rel'), 'noopener noreferrer', `rel ausente em ${attr(a, 'href')}`);
  }
});

test('csp-meta', () => {
  const csp = (loadSite().html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  for (const d of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'", 'https://fonts.googleapis.com', 'https://fonts.gstatic.com']) {
    assert.ok(csp.includes(d), `CSP sem ${d}`);
  }
  assert.ok(!csp.includes("'unsafe-inline'") && !csp.includes("'unsafe-eval'"), 'CSP não pode liberar inline/eval');
  assert.match(loadSite().html, /<meta name="referrer" content="strict-origin-when-cross-origin">/);
});

test('no-secrets-in-repo', () => {
  const { files, root } = loadSite();
  const bad = files.filter((f) => /(^|\/)\.env|\.pem$|\.key$|credentials/i.test(f));
  assert.deepEqual(bad, []);
  for (const f of files.filter((x) => /\.(html|js|mjs|css|json|yml|md|py)$/.test(x))) {
    const t = readFileSync(join(root, f), 'utf8');
    assert.ok(!/(api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i.test(t), `possível segredo em ${f}`);
  }
});

test('hero-proof-is-dominant-on-desktop', () => {
  // contrato de direção: desktop 5/7, a captura (prova) ganha a coluna maior
  assert.match(css('site.css'), /\.hero-inner\s*\{\s*grid-template-columns:\s*minmax\(0,\s*5fr\)\s+minmax\(0,\s*7fr\)/);
});

// ---------- Página /links (bio do Instagram) ----------
const LINKS = join(loadSite().root, 'links', 'index.html');
const linksHtml = () => (existsSync(LINKS) ? readFileSync(LINKS, 'utf8') : '');
const cspOf = (h) => (h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1];

test('links-page-content', () => {
  const h = linksHtml();
  assert.ok(h, 'falta links/index.html');
  assert.match(h, /<html lang="pt-BR">/);
  const t = visibleText(h);
  const order = ['Agendar diagnóstico', 'Agente de IA no WhatsApp', 'Falar no WhatsApp', 'Ver serviços e projetos', 'Portfólio', 'Instagram', 'LinkedIn', 'GitHub'];
  const pos = order.map((label) => t.indexOf(label));
  pos.forEach((p, i) => assert.ok(p >= 0, `falta "${order[i]}"`));
  assert.deepEqual([...pos].sort((a, b) => a - b), pos, 'botões fora da ordem do design');
  assert.ok(t.includes('valor sob consulta') && t.includes('valor sob orçamento'));
  assert.ok(!/R\$\s*60|R\$\s*250|abatid/i.test(t));
  assert.ok(hrefs(h).includes('https://www.instagram.com/hugollalmeida/'), 'falta o link do Instagram');
  assert.match(h, /<script type="module" src="\.\.\/assets\/js\/origem\.js"><\/script>/);
  for (const frag of [
    'Transformo rotinas manuais em sites, sistemas e automações',
    'Desenvolvimento de Software · BYU–Idaho',
    'O que eu construo',
    'Agentes de IA e automações',
    'Atendimento, captação de leads e rotinas repetitivas.',
    'Sistemas web e internos',
    'Com Python, FastAPI, PostgreSQL e Next.js.',
    'Sites e landing pages',
    'Páginas rápidas e limpas para pequenos negócios.',
    '1 hora por videochamada · valor sob consulta',
    'Atende, tira dúvidas e marca horários · valor sob orçamento',
    'Atendimento com hora marcada: terça e quinta,',
    'English version',
  ]) assert.ok(t.includes(frag), `falta "${frag}"`);
  assert.ok(!/diploma|diplomad/i.test(t), 'não afirmar diploma');
  assert.ok(h.includes('Transformo rotinas manuais em sites, sistemas e automações <em>sob medida</em>.'));
  assert.ok(h.includes('Atendimento com hora marcada: terça e quinta, <span class="nowrap">18h–20h</span>, e sábado, <span class="nowrap">9h–14h</span>.'));
  assert.match(css('links.css'), /\.profile p\.edu\s*\{\s*max-width:\s*none;\s*white-space:\s*nowrap;/);
  assert.ok(hrefs(h).includes('../en/'), 'falta o link da versão em inglês');
  assert.ok(t.indexOf('O que eu construo') < t.indexOf('Agendar diagnóstico'), 'a seção nova deve vir antes dos botões');
});

test('links-origin-from-url', async () => {
  const { origemDe, trocarOrigem } = await import('../assets/js/origem.js');
  assert.equal(origemDe(''), 'Instagram');
  assert.equal(origemDe('?de=linkedin'), 'LinkedIn');
  assert.equal(origemDe('?de=LinkedIn'), 'LinkedIn');
  assert.equal(origemDe('?de=<script>'), 'Instagram', 'valor desconhecido cai no padrão');
  const ig = 'https://wa.me/5524999877658?text=' + encodeURIComponent('Olá, Hugo! Quero agendar a sessão de diagnóstico. (vim pelo Instagram)');
  const li = trocarOrigem(ig, 'LinkedIn');
  assert.equal(decodeURIComponent(li.split('text=')[1]), 'Olá, Hugo! Quero agendar a sessão de diagnóstico. (vim pelo LinkedIn)');
  assert.equal(trocarOrigem(ig, 'Instagram'), ig);
  assert.equal(trocarOrigem('https://github.com/hugolalmeida', 'LinkedIn'), 'https://github.com/hugolalmeida', 'só mexe em links do WhatsApp');
});

test('links-whatsapp-from-instagram', () => {
  const wa = hrefs(linksHtml()).filter((x) => x.includes('wa.me'));
  assert.equal(wa.length, 3);
  for (const x of wa) {
    const m = x.match(/^https:\/\/wa\.me\/5524999877658\?text=(.+)$/);
    assert.ok(m, `link inválido: ${x}`);
    assert.match(decodeURIComponent(m[1]), /\(vim pelo Instagram\)$/);
  }
});

test('links-safe', () => {
  const h = linksHtml();
  assert.equal(cspOf(h), cspOf(loadSite().html), 'CSP diferente da home');
  for (const a of attrs(h, 'a')) {
    if (attr(a, 'target') === '_blank') assert.equal(attr(a, 'rel'), 'noopener noreferrer');
  }
  const t = (visibleText(h) + ' ' + attrs(h, 'img').map((a) => attr(a, 'alt') || '').join(' ')).toLowerCase();
  for (const term of ['r$ 400', 'r$ 80', 'mais vendido', 'presencial', 'canella']) assert.ok(!t.includes(term), `termo proibido: ${term}`);
  const imgs = attrs(h, 'img');
  assert.ok(imgs.length >= 1);
  for (const a of imgs) {
    assert.ok((attr(a, 'alt') || '').trim() && attr(a, 'width') && attr(a, 'height'));
    assert.ok(existsSync(join(loadSite().root, 'links', attr(a, 'src'))), `imagem inexistente: ${attr(a, 'src')}`);
  }
});

test('deploy-includes-links', () => {
  const y = readFileSync(join(loadSite().root, '.github', 'workflows', 'pages.yml'), 'utf8');
  assert.match(y, /cp -r index\.html 404\.html favicon\.svg assets links en _site\//);
});

// ---------- Página /en (cartão em inglês) ----------
const EN = join(loadSite().root, 'en', 'index.html');
const enHtml = () => (existsSync(EN) ? readFileSync(EN, 'utf8') : '');

test('en-card-content', () => {
  const h = enHtml();
  assert.ok(h, 'falta en/index.html');
  assert.match(h, /<html lang="en">/);
  assert.match(h, /<link rel="canonical" href="https:\/\/hugolalmeida\.github\.io\/en\/">/);
  assert.match(h, /<meta name="theme-color" content="#141318">/);
  assert.match(h, /<meta name="color-scheme" content="dark">/);
  assert.match(h, /<meta property="og:locale" content="en_US">/);
  assert.match(h, /href="\.\.\/assets\/css\/tokens\.css"/);
  assert.match(h, /href="\.\.\/assets\/css\/links\.css"/);
  assert.match(h, /href="\.\.\/favicon\.svg"/);
  const t = visibleText(h).replaceAll('&amp;', '&');
  for (const frag of [
    'Hugo L. Almeida',
    'Software developer & AI automation specialist',
    'custom',
    'Software Development · BYU–Idaho',
    'What I build',
    'AI Agents & Automations',
    'Customer support, lead intake, and repetitive workflows.',
    'Web Apps & Internal Systems',
    'Built with Python, FastAPI, PostgreSQL, and Next.js.',
    'Websites & Landing Pages',
    'Fast, clean pages tailored for small businesses.',
    'Connect on LinkedIn',
    'Experience, background & direct message',
    'Message on WhatsApp',
    'Quick chat · remote projects',
    'Portfolio',
    'GitHub',
    'Instagram',
    'Available for remote projects',
    'Versão em português',
  ]) assert.ok(t.includes(frag), `falta "${frag}"`);
  assert.ok(!/diploma|graduat/i.test(t), 'não afirmar diploma');
  const links = hrefs(h);
  for (const l of [
    'https://www.linkedin.com/in/hugollalmeida/',
    'https://wa.me/5524999877658?text=Hi%20Hugo!%20Great%20meeting%20you%20%E2%80%94%20let%27s%20connect.',
    'https://hugolalmeida.github.io/hugo-almeida-portfolio/',
    'https://github.com/hugolalmeida',
    'https://www.instagram.com/hugollalmeida/',
    '../links/',
  ]) assert.ok(links.includes(l), `falta ${l}`);
  assert.equal(count(h, 'link--offer'), 2);
  assert.ok(!/M17\.472/.test(h), 'logo oficial do WhatsApp');
});

test('en-card-safe', () => {
  const h = enHtml();
  assert.equal(cspOf(h), cspOf(loadSite().html), 'CSP diferente da home');
  for (const a of attrs(h, 'a')) {
    if (attr(a, 'target') === '_blank') assert.equal(attr(a, 'rel'), 'noopener noreferrer');
  }
  const t = (visibleText(h) + ' ' + attrs(h, 'img').map((a) => attr(a, 'alt') || '').join(' ')).toLowerCase();
  for (const term of ['r$ 400', 'r$ 80', 'mais vendido', 'presencial', 'canella']) assert.ok(!t.includes(term), `termo proibido: ${term}`);
  const imgs = attrs(h, 'img');
  assert.equal(imgs.length, 1);
  for (const a of imgs) {
    assert.ok((attr(a, 'alt') || '').trim() && attr(a, 'width') && attr(a, 'height'));
    assert.ok(existsSync(join(loadSite().root, 'en', attr(a, 'src'))), `imagem inexistente: ${attr(a, 'src')}`);
  }
  assert.match(css('links.css'), /\.link-row\s*\{\s*display:\s*grid;\s*grid-template-columns:\s*repeat\(3,/);
  assert.match(css('links.css'), /\.link-row--pair\s*\{\s*grid-template-columns:\s*repeat\(2,/);
});

test('deploy-includes-en', () => {
  const y = readFileSync(join(loadSite().root, '.github', 'workflows', 'pages.yml'), 'utf8');
  assert.match(y, /cp -r index\.html 404\.html favicon\.svg assets links en _site\//);
});
