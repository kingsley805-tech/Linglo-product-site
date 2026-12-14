// Builds the Linglo website into dist/: plain HTML, CSS and JS that any static host can serve.
// Run: node website/build.mjs   (no packages needed)
// Settings live in site.config.json. The privacy policy is read from proxy/privacy.html, so the app's server and
// the website always show the same policy. Building inside the app's repo refreshes privacy-policy.html, the copy this
// folder carries for when it is built on its own (for example by Vercel from the website's own repo).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(root, 'src');
const out = path.join(root, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const problems = [];
const siteUrl = (cfg.siteUrl || '').trim().replace(/\/$/, '');
if (siteUrl && !/^https:\/\/[^\s/]+/.test(siteUrl)) problems.push('siteUrl must start with https://');
const email = (cfg.contactEmail || '').trim();
if (email && !/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) problems.push('contactEmail is not a valid email address');
for (const k of ['playStoreUrl', 'appStoreUrl']) if (cfg[k] && !/^https:\/\//.test(cfg[k])) problems.push(`${k} must start with https://`);
if (problems.length) { console.error('site.config.json:\n- ' + problems.join('\n- ')); process.exit(1); }

const contact = email
  ? `<a href="mailto:${esc(email)}">${esc(email)}</a>`
  : 'the developer email on Linglo’s Google Play or App Store listing';
const tokens = {
  UPDATED: esc(cfg.updated),
  YEAR: String(new Date().getFullYear()),
  CONTACT: contact,
  CONTACT_SUBJECT_LINK: email ? `<a href="mailto:${esc(email)}?subject=Delete%20my%20Linglo%20account">${esc(email)}</a>` : contact,
  PLAY_URL: esc(cfg.playStoreUrl),
  APP_STORE: cfg.appStoreUrl
    ? `<a class="store" href="${esc(cfg.appStoreUrl)}"><span class="store-k">Download on the</span><span class="store-n">App Store</span></a>`
    : `<span class="store soon" aria-disabled="true"><span class="store-k">Coming soon to</span><span class="store-n">iPhone</span></span>`,
};

// The privacy policy, from the server's copy, with this site's own note added.
const serverPolicy = path.join(root, '..', 'proxy', 'privacy.html');
const policyCopy = path.join(root, 'privacy-policy.html');
const policy = fs.existsSync(serverPolicy) ? fs.readFileSync(serverPolicy, 'utf8') : fs.readFileSync(policyCopy, 'utf8');
if (fs.existsSync(serverPolicy) && (!fs.existsSync(policyCopy) || fs.readFileSync(policyCopy, 'utf8') !== policy)) fs.writeFileSync(policyCopy, policy);
const policyBody = policy.slice(policy.indexOf('<main>') + 6, policy.indexOf('</main>'))
  .replace(/<h1>.*?<\/h1>\s*/, '')
  .replace(/<p class="muted">.*?<\/p>\s*/, '')
  .replaceAll('{{UPDATED}}', tokens.UPDATED)
  .replaceAll('{{AI}}', esc(cfg.aiProvider))
  .replaceAll('{{TTS}}', esc(cfg.ttsProvider))
  .replaceAll('{{MAIL}}', esc(cfg.mailProvider))
  .replaceAll('{{CONTACT}}', `Questions or requests about your data: ${contact}.`)
  .replace('<h2>Changes</h2>', '<h2>This website</h2>\n<p>This website sets no cookies, runs no analytics or ads, and loads nothing from other companies. Your browser only remembers whether you prefer the light or dark look.</p>\n\n<h2>Changes</h2>')
  .replace('Go to <b>Settings › Your data</b>.', 'Go to <b>Settings › Your data</b>. You can also <a href="{{P}}delete-account/">ask us to delete your account</a> without the app.');

const pages = [
  { route: '', file: 'home.html', title: 'Linglo — speak a new language from day one', desc: 'Linglo is a free language-learning app with bite-size lessons from A1 to C1, an AI tutor and hands-free voice translation in 10 languages.', home: true },
  { route: 'privacy/', title: 'Privacy policy — Linglo', h1: 'Privacy policy', desc: 'What information the Linglo app uses, why, who else handles it, and how to delete it.', body: policyBody, legal: true },
  { route: 'terms/', file: 'terms.html', title: 'Terms of use — Linglo', h1: 'Terms of use', desc: 'The terms for using the Linglo language-learning app.', legal: true },
  { route: 'support/', file: 'support.html', title: 'Support — Linglo', h1: 'Support', desc: 'Help with the Linglo app: answers to common questions and how to contact us.' },
  { route: 'delete-account/', file: 'delete-account.html', title: 'Delete your account — Linglo', h1: 'Delete your Linglo account', desc: 'How to delete your Linglo account and data, in the app or without it.', legal: true },
  { route: '404', file: '404.html', title: 'Page not found — Linglo', h1: 'This page took a wrong turn', desc: 'Page not found.', noindex: true },
];

const nav = [['Features', '#features'], ['Languages', '#languages'], ['Support', 'support/'], ['Privacy', 'privacy/'], ['Delete account', 'delete-account/']];

function layout(p, body) {
  const depth = p.route === '404' ? null : p.route.split('/').filter(Boolean).length;
  const P = depth === null ? '/' : '../'.repeat(depth); // 404 is served at any address, so it uses root paths
  const url = siteUrl && depth !== null ? `${siteUrl}/${p.route}` : '';
  const link = (href) => (href.startsWith('#') ? (p.home ? href : `${P}${href}`) : `${P}${href}`);
  const head = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
${p.noindex ? '<meta name="robots" content="noindex">\n' : ''}${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">\n` : ''}<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:type" content="website">
${siteUrl ? `<meta property="og:image" content="${esc(siteUrl)}/assets/img/og.png">\n` : ''}<meta name="theme-color" content="#1D1546">
<link rel="icon" type="image/png" href="${P}assets/img/favicon.png">
<link rel="apple-touch-icon" href="${P}assets/img/apple-touch-icon.png">
<link rel="preload" href="${P}assets/fonts/PlusJakartaSans_800ExtraBold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="${P}assets/style.css">
<script>try{var t=localStorage.getItem('linglo-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body class="${p.home ? 'home' : 'page'}">
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <div class="wrap bar">
    <a class="brand" href="${P}" aria-label="Linglo home"><img src="${P}assets/img/mark.png" alt="" width="36" height="36"><span>Linglo</span></a>
    <nav aria-label="Main"><ul>${nav.map(([t, h]) => `<li><a href="${link(h)}">${t}</a></li>`).join('')}</ul></nav>
    <button class="theme" type="button" aria-label="Switch light or dark look"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9 7 7 0 0 1-9-9z"/></svg></button>
    <a class="btn small" href="${P}#get">Get the app</a>
  </div>
</header>
<main id="main">`;
  const page = p.home ? body : `
<section class="page-head"><div class="wrap narrow">
  <h1>${esc(p.h1)}</h1>
  ${p.legal ? `<p class="meta">Linglo · Last updated ${tokens.UPDATED}</p>` : ''}
</div></section>
<article class="wrap narrow prose">
${body}
</article>`;
  const foot = `</main>
<footer class="foot">
  <div class="wrap foot-grid">
    <div><a class="brand" href="${P}"><img src="${P}assets/img/mark.png" alt="" width="32" height="32"><span>Linglo</span></a>
      <p>Learn to speak, read and understand a new language, a few minutes a day. Free, with no ads.</p></div>
    <div><h2>App</h2><ul><li><a href="${link('#features')}">Features</a></li><li><a href="${link('#languages')}">Languages</a></li><li><a href="${P}#get">Download</a></li></ul></div>
    <div><h2>Help</h2><ul><li><a href="${P}support/">Support</a></li><li><a href="${P}delete-account/">Delete your account</a></li></ul></div>
    <div><h2>Legal</h2><ul><li><a href="${P}privacy/">Privacy policy</a></li><li><a href="${P}terms/">Terms of use</a></li></ul></div>
  </div>
  <div class="wrap fine">© ${tokens.YEAR} Linglo. Google Play is a trademark of Google LLC. App Store is a service mark of Apple Inc.</div>
</footer>
<script src="${P}assets/site.js" defer></script>
</body>
</html>
`;
  return (head + page + foot).replaceAll('{{P}}', P);
}

const fill = (s) => s.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k === 'P' ? m : tokens[k] ?? m));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(src, 'assets'), path.join(out, 'assets'), { recursive: true });
for (const p of pages) {
  const body = fill(p.body ?? fs.readFileSync(path.join(src, 'pages', p.file), 'utf8'));
  const left = body.match(/\{\{[A-Z_]+\}\}/g)?.filter((t) => t !== '{{P}}');
  if (left?.length) { console.error(`${p.file}: unknown ${[...new Set(left)].join(', ')}`); process.exit(1); }
  const file = p.route === '404' ? path.join(out, '404.html') : path.join(out, p.route, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, layout(p, body));
}
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}`);
if (siteUrl) fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => `  <url><loc>${esc(siteUrl)}/${p.route}</loc></url>`).join('\n')}\n</urlset>\n`);
// Security headers. Netlify and Cloudflare Pages read dist/_headers; Vercel reads vercel.json.
const themeScript = "try{var t=localStorage.getItem('linglo-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}";
const headers = {
  'Content-Security-Policy': `default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' 'sha256-${(await import('node:crypto')).createHash('sha256').update(themeScript).digest('base64')}'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'`,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
};
const assetCache = 'public, max-age=604800';
fs.writeFileSync(path.join(out, '_headers'), `/*\n${Object.entries(headers).map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n\n/assets/*\n  Cache-Control: ${assetCache}\n`);
const vercel = {
  $schema: 'https://openapi.vercel.sh/vercel.json',
  framework: null,
  buildCommand: 'node build.mjs',
  outputDirectory: 'dist',
  trailingSlash: true,
  headers: [
    { source: '/(.*)', headers: Object.entries(headers).map(([key, value]) => ({ key, value })) },
    { source: '/assets/(.*)', headers: [{ key: 'Cache-Control', value: assetCache }] },
  ],
};
const vercelFile = path.join(root, 'vercel.json');
const vercelText = `${JSON.stringify(vercel, null, 2)}\n`;
if (!fs.existsSync(vercelFile) || fs.readFileSync(vercelFile, 'utf8') !== vercelText) {
  // On Vercel the file has already been read, so a stale one would ship the wrong headers: stop instead.
  if (process.env.VERCEL) { console.error('vercel.json is out of date. Run node website/build.mjs locally and commit vercel.json.'); process.exit(1); }
  fs.writeFileSync(vercelFile, vercelText);
}
fs.writeFileSync(path.join(out, '.nojekyll'), '');

console.log(`Built ${pages.length} pages into ${path.relative(process.cwd(), out) || out}`);
if (!email) console.warn('Note: contactEmail is empty in site.config.json. Apple and Google expect a way to contact you; the pages point to the store listing until you add one.');
if (!siteUrl) console.warn('Note: siteUrl is empty, so there is no sitemap or canonical address yet. Add it once you know the site\'s address.');
