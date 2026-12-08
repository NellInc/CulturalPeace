import fsPromises from 'node:fs/promises';
import path from 'node:path';

let fs, cheerio, minify, prettier;
async function loadBuildDeps() {
  if (fs) return;
  ({ default: fs } = await import('fs-extra'));
  cheerio = await import('cheerio');
  ({ minify } = await import('html-minifier-terser'));
  ({ default: prettier } = await import('prettier'));
}

// Curated, reviewable source pages. The raw Squarespace scrape remains an import
// artifact and contains obsolete routes, broken local assets, and duplicate H1s.
const SOURCE_DIR = './site-source';
const OUTPUT_DIR = process.env.OUTPUT_DIR || './docs';
const STATIC_DIR = './site-static';
const CNAME_DOMAIN = 'www.culturalpeace.org';
const SITE_ORIGIN = `https://${CNAME_DOMAIN}`;
const PAGE_SEO = {
  'index.html': {
    output: 'index.html',
    url: `${SITE_ORIGIN}/`,
    title: 'Cultural Peace | 14 Principles for Managing Political Polarization',
    description: 'Explore 14 principles for managing political polarization, protecting innocent people during cultural conflict, and strengthening civil discourse.',
    image: 'social-share.jpg',
    imageAlt: 'People gathering together beneath an open sky',
    type: 'WebPage'
  },
  'contact.html': {
    output: 'contact.html',
    url: `${SITE_ORIGIN}/contact.html`,
    title: 'Contact Cultural Peace | Questions and Collaboration',
    description: 'Contact Cultural Peace with questions, feedback, or collaboration ideas about the 14 principles for managing political polarization.',
    image: 'social-share.jpg',
    imageAlt: 'People gathering together beneath an open sky',
    type: 'ContactPage',
    breadcrumb: 'Contact'
  },
  'links.html': {
    output: 'links.html',
    url: `${SITE_ORIGIN}/links.html`,
    title: 'Political Polarization Resources | Cultural Peace',
    description: 'Explore curated articles, videos, tools, and organizations focused on political polarization, civil discourse, conflict management, and cultural peace.',
    image: 'links-social-share.jpg',
    imageAlt: 'A person looking toward a calm coastal landscape',
    type: 'CollectionPage',
    breadcrumb: 'Resources'
  }
};

function addSeoMetadata($, filePath) {
  const fileName = path.basename(filePath);
  const seo = PAGE_SEO[fileName];
  if (!seo) return;

  $('title, meta[name="description"], meta[name="robots"], meta[name^="twitter:"], meta[property^="og:"]').remove();
  $('link[rel="canonical"], link[rel="alternate"][hreflang], script[type="application/ld+json"]').remove();

  const organization = {
    '@type': 'Organization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: 'Cultural Peace',
    url: `${SITE_ORIGIN}/`,
    logo: { '@type': 'ImageObject', url: `${SITE_ORIGIN}/assets/logo.png`, width: 1500, height: 890 },
    description: 'An initiative presenting 14 principles for managing political polarization and cultural conflict.'
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: 'Cultural Peace',
    inLanguage: 'en',
    publisher: { '@id': `${SITE_ORIGIN}/#organization` }
  };
  const page = {
    '@type': seo.type,
    '@id': `${seo.url}#webpage`,
    url: seo.url,
    name: seo.title,
    description: seo.description,
    inLanguage: 'en',
    dateModified: new Date().toISOString().slice(0, 10),
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    about: { '@id': `${SITE_ORIGIN}/#organization` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${SITE_ORIGIN}/assets/${seo.image}`,
      width: 1200,
      height: 630
    }
  };
  if (fileName === 'index.html') {
    const principles = [
      'Self-Determination', 'Banking Neutrality', 'Immunity from Partiality',
      'Freedom from Assault', 'Freedom from Political Discrimination',
      'Judicial Reporting Embargo', 'Statute of Limitations',
      'Freedom from Secret Exclusion', 'Transparency of Judgment',
      'Freedom of Consciousness', 'Freedom to Enjoy Culture',
      'Equality of Public Access', 'Freedom of Association',
      'No Monopolies on Truth'
    ];
    page.mainEntity = {
      '@type': 'ItemList',
      name: '14 Principles for Cultural Peace',
      numberOfItems: principles.length,
      itemListElement: principles.map((name, index) => ({
        '@type': 'ListItem', position: index + 1, name
      }))
    };
    page.subjectOf = {
      '@type': 'DigitalDocument',
      name: 'Cultural Peace: 14 Principles Infographic',
      encodingFormat: 'application/pdf',
      contentUrl: `${SITE_ORIGIN}/Cultural-Peace-14-Principles-Infographic.pdf`
    };
  }
  const graph = [organization, website, page];
  if (seo.breadcrumb) {
    const breadcrumbId = `${seo.url}#breadcrumb`;
    page.breadcrumb = { '@id': breadcrumbId };
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: seo.breadcrumb, item: seo.url }
      ]
    });
  }

  const imageUrl = `${SITE_ORIGIN}/assets/${seo.image}`;
  const structuredData = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  $('head').prepend(`
    <title>${seo.title}</title>
    <meta name="description" content="${seo.description}">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <link rel="canonical" href="${seo.url}">
    <link rel="describedby" href="/llms.txt" type="text/markdown">
    <link rel="alternate" hreflang="en" href="${seo.url}">
    <link rel="alternate" hreflang="x-default" href="${seo.url}">
    <meta property="og:site_name" content="Cultural Peace">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${seo.title}">
    <meta property="og:description" content="${seo.description}">
    <meta property="og:url" content="${seo.url}">
    <meta property="og:image" content="${imageUrl}">
    <meta property="og:image:secure_url" content="${imageUrl}">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${seo.imageAlt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${seo.title}">
    <meta name="twitter:description" content="${seo.description}">
    <meta name="twitter:image" content="${imageUrl}">
    <meta name="twitter:image:alt" content="${seo.imageAlt}">
    <script type="application/ld+json">${structuredData}</script>
  `);
}

async function cleanHTML(htmlContent, filePath) {
  const $ = cheerio.load(htmlContent);
  
  // Remove Squarespace-specific elements
  $('.sqs-block-id').remove();
  $('.sqs-block-code').removeClass('sqs-block-code');
  $('[data-block-type]').removeAttr('data-block-type');
  $('[data-block-json]').removeAttr('data-block-json');
  $('[id^="yui_"]').removeAttr('id');
  $('.sqs-layout').removeClass('sqs-layout');
  
  // Remove empty divs and spans
  $('div:empty, span:empty').remove();
  
  // Clean up classes
  $('[class]').each((_, el) => {
    const classes = $(el).attr('class').split(' ').filter(c => 
      !c.startsWith('sqs-') && 
      !c.startsWith('yui') &&
      c.length > 0
    );
    if (classes.length > 0) {
      $(el).attr('class', classes.join(' '));
    } else {
      $(el).removeAttr('class');
    }
  });
  
  // Fix internal links for GitHub Pages
  $('a[href]').each((_, el) => {
    let href = $(el).attr('href');
    if (href && !href.startsWith('http') && !href.startsWith('#')) {
      // Remove leading slash for relative paths
      if (href.startsWith('/')) {
        href = href.slice(1);
      }
      // Add .html extension if missing
      if (!href.includes('.') && !href.endsWith('/')) {
        href = href + '.html';
      }
      $(el).attr('href', href);
    }
  });
  
  // Fix asset paths
  $('img[src], link[href], script[src]').each((_, el) => {
    const attr = el.tagName === 'link' ? 'href' : 'src';
    let path = $(el).attr(attr);
    if (path && !path.startsWith('http') && !path.startsWith('data:')) {
      // Make paths relative
      if (path.startsWith('/')) {
        path = path.slice(1);
      }
      $(el).attr(attr, path);
    }
  });
  
  // Add viewport meta if missing
  if ($('meta[name="viewport"]').length === 0) {
    $('head').prepend('<meta name="viewport" content="width=device-width, initial-scale=1.0">');
  }
  
  // Add charset if missing
  if ($('meta[charset]').length === 0) {
    $('head').prepend('<meta charset="UTF-8">');
  }

  addSeoMetadata($, filePath);
  
  // Add a simple navigation menu
  if ($('nav').length === 0) {
    const nav = `
    <nav style="background: #2c3e50; padding: 1em; text-align: center;">
      <a href="index.html" style="color: white; margin: 0 15px; text-decoration: none;">Home</a>
      <a href="about.html" style="color: white; margin: 0 15px; text-decoration: none;">About</a>
      <a href="contact.html" style="color: white; margin: 0 15px; text-decoration: none;">Contact</a>
    </nav>`;
    $('body').prepend(nav);
  }
  
  // Add responsive CSS
  const responsiveCSS = `
    <style>
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        line-height: 1.6;
        color: #333;
        margin: 0;
        padding: 0;
      }
      main, .content {
        max-width: 1200px;
        margin: 0 auto;
        padding: 20px;
      }
      img {
        max-width: 100%;
        height: auto;
      }
      @media (max-width: 768px) {
        body { font-size: 14px; }
        main, .content { padding: 10px; }
        h1 { font-size: 1.8em; }
        h2 { font-size: 1.4em; }
      }
      blockquote {
        border-left: 4px solid #3498db;
        margin: 1em 0;
        padding-left: 1em;
        color: #555;
        font-style: italic;
      }
      a {
        color: #3498db;
      }
      a:hover {
        color: #2980b9;
      }
      pre {
        background: #f4f4f4;
        padding: 1em;
        overflow-x: auto;
        border-radius: 4px;
      }
      code {
        background: #f4f4f4;
        padding: 0.2em 0.4em;
        border-radius: 3px;
      }
    </style>
  `;
  
  $('head').append(responsiveCSS);
  
  return $.html();
}

async function processFile(sourcePath, destPath) {
  const content = await fs.readFile(sourcePath, 'utf-8');
  const ext = path.extname(sourcePath).toLowerCase();
  
  if (ext === '.html' || ext === '.htm') {
    // Clean and process HTML
    let cleaned = await cleanHTML(content, sourcePath);
    
    // Format with prettier
    try {
      cleaned = await prettier.format(cleaned, {
        parser: 'html',
        printWidth: 120,
        tabWidth: 2
      });
    } catch (e) {
      console.warn(`Could not format ${sourcePath}: ${e.message}`);
    }
    
    // Minify for production
    const minified = await minify(cleaned, {
      collapseWhitespace: true,
      removeComments: true,
      minifyCSS: true,
      minifyJS: true,
      removeEmptyAttributes: true,
      removeRedundantAttributes: true
    });
    
    await fs.writeFile(destPath, minified);
  } else {
    // Copy other files as-is
    await fs.copy(sourcePath, destPath);
  }
}

async function processCanonicalPage(sourcePath, destPath) {
  const html = await fs.readFile(sourcePath, 'utf-8');
  const $ = cheerio.load(html, { decodeEntities: false });
  addSeoMetadata($, sourcePath);
  const minified = await minify($.html(), {
    collapseWhitespace: true,
    removeComments: true,
    minifyCSS: true,
    minifyJS: true,
    removeEmptyAttributes: true,
    removeRedundantAttributes: true
  });
  await fs.writeFile(destPath, minified);
}

async function generateSitemap(outputDir) {
  const pages = Object.values(PAGE_SEO);
  const lastModified = new Date().toISOString().split('T')[0];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url>
    <loc>${page.url}</loc>
    <lastmod>${lastModified}</lastmod>
  </url>`).join('\n')}
</urlset>`;
  
  await fs.writeFile(path.join(outputDir, 'sitemap.xml'), sitemap);
}

async function generate404Page(outputDir) {
  const page404 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, follow">
  <title>404 - Page Not Found | Cultural Peace</title>
  <link rel="icon" type="image/x-icon" href="assets/favicon.ico">
  <link rel="stylesheet" href="https://use.typekit.net/ycr5rin.css">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: adobe-garamond-pro, Georgia, serif;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      padding: 24px;
      text-align: center;
      color: #fff;
      background: linear-gradient(160deg, #101d1b 0%, #162724 55%, #1d3934 100%);
    }
    img { height: 72px; width: auto; margin-bottom: 40px; opacity: 0.95; }
    .code {
      font-family: adobe-garamond-pro, Georgia, serif;
      font-size: clamp(90px, 18vw, 150px);
      line-height: 1;
      color: #f4e3c6;
      letter-spacing: 0.02em;
    }
    h1 {
      font-weight: 400;
      font-size: clamp(22px, 4vw, 30px);
      margin: 18px 0 10px;
    }
    p { font-size: 19px; color: rgba(255,255,255,0.7); max-width: 44ch; }
    a.btn {
      display: inline-block;
      margin-top: 34px;
      padding: 16px 34px;
      background: #fff;
      color: #174e49;
      text-decoration: none;
      border-radius: 100px;
      font-family: proxima-nova, sans-serif;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 2px;
      text-transform: uppercase;
      transition: transform 0.3s ease, box-shadow 0.3s ease;
    }
    a.btn:hover { transform: translateY(-2px); box-shadow: 0 12px 30px rgba(0,0,0,0.3); }
  </style>
</head>
<body>
  <img src="assets/logo-white.webp" alt="Cultural Peace">
  <div class="code">404</div>
  <h1>This page has wandered off.</h1>
  <p>The page you are looking for does not exist, but the 14 Principles are right where you left them.</p>
  <a class="btn" href="index.html">Return Home</a>
</body>
</html>`;
  
  await fs.writeFile(path.join(outputDir, '404.html'), page404);
}

async function createGitHubPagesConfig(outputDir) {
  // Create CNAME file for custom domain
  if (CNAME_DOMAIN && !CNAME_DOMAIN.includes('github.io')) {
    await fs.writeFile(path.join(outputDir, 'CNAME'), CNAME_DOMAIN);
  }
  
  // Create Jekyll config to disable Jekyll processing
  await fs.writeFile(path.join(outputDir, '.nojekyll'), '');
  
  // Create robots.txt
  const robots = `User-agent: *
Allow: /

Sitemap: https://${CNAME_DOMAIN}/sitemap.xml`;
  
  await fs.writeFile(path.join(outputDir, 'robots.txt'), robots);
}

async function copyDirectory(source, dest) {
  await fs.ensureDir(dest);
  const entries = await fs.readdir(source, { withFileTypes: true });
  
  for (const entry of entries) {
    const sourcePath = path.join(source, entry.name);
      const outputName = PAGE_SEO[entry.name]?.output || entry.name;
      const destPath = path.join(dest, outputName);
    
    if (entry.isDirectory()) {
      await copyDirectory(sourcePath, destPath);
    } else {
      console.log(`Processing: ${entry.name}`);
      await processFile(sourcePath, destPath);
    }
  }
}

const SMELL_SKIP_DIRS = new Set(['node_modules', 'vendor', '_backups', 'archive', '.git']);
const SMELL_EYEBROW_CLASSES = new Set(['eyebrow', 'kicker', 'section-kicker', 'overline', 'section-label']);
const SMELL_PULSE_CLASSES = new Set(['animate-pulse', 'animate-ping', 'status-dot', 'pulse-dot']);
const SMELL_PURPLE_CLASSES = new Set(['indigo-500', 'violet-500', 'aurora', 'floatingorbs', 'morphblob']);
const SMELL_CSS_EYEBROW_RE = /(?:^|[\s,{>+~])\.(eyebrow|kicker|section-kicker|section-label)(?=[\s.,:#[{>+~]|$)/i;
const SMELL_PULSE_RE = /\b(animate-pulse|animate-ping|status-dot|pulse-dot)\b|\b(SYSTEM\s+ONLINE|LIVE\s+TELEMETRY)\b/i;
const SMELL_PURPLE_RE = /#6366f1|#8b5cf6|#7c3aed|\bindigo-500\b|\bviolet-500\b|\bFloatingOrbs\b|\bMorphBlob\b/i;
const SMELL_AURORA_CSS_RE = /(?:^|[\s,{>+~])\.aurora(?=[\s.,:#[{>+~]|$)/i;
const SMELL_EMOJI_RE = /[🚀✨💡🔥🎯⚡📊]/u;
const SMELL_HYPE_RE = /\b(Supercharge|Unleash|Revolutionize|Cutting-edge|Next-generation)\b|It['’]s not just a\b/i;
const SMELL_STACK_RE = /\bBuilt with (?:React|Vite|Hugo)\b|100%\s*Client-Side\s+WebAssembly/i;

function stripTags(html) {
  return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function isAllowedCulturalPeaceOverline(classes, innerText, afterTag) {
  if (!classes.includes('overline')) return false;
  if (classes.some((c) => c !== 'overline' && SMELL_EYEBROW_CLASSES.has(c))) return false;
  // Genuine numbered principle IDs ("Principle 01" .. "Principle 14")
  if (/^Principle\s+\d{2}$/i.test(innerText)) return true;
  // Intentional amendment modal header paired with #amendHeading
  if (/^Propose an amendment$/i.test(innerText) && /id=["']amendHeading["']/i.test(afterTag.slice(0, 120))) {
    return true;
  }
  return false;
}

async function collectUiFiles(dir, out = []) {
  let entries;
  try {
    entries = await fsPromises.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (SMELL_SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectUiFiles(full, out);
    } else if (/\.(html?|css)$/i.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function scanCssSmells(rel, cssText, issues) {
  const cleaned = cssText.replace(/url\(data:[^)]*\)/gi, 'url(data:)');
  if (SMELL_CSS_EYEBROW_RE.test(cleaned)) {
    issues.push(`${rel}: Smell 1 (decorative eyebrow/kicker CSS selector)`);
  }
  if (SMELL_PULSE_RE.test(cleaned)) {
    issues.push(`${rel}: Smell 3 (pulsing badge / fake telemetry in CSS)`);
  }
  if (SMELL_PURPLE_RE.test(cleaned) || SMELL_AURORA_CSS_RE.test(cleaned)) {
    issues.push(`${rel}: Smell 4 (generic purple/indigo/aurora palette in CSS)`);
  }
}

async function checkLlmUiSmells(dirs = [STATIC_DIR, OUTPUT_DIR]) {
  const files = [];
  for (const dir of dirs) {
    await collectUiFiles(dir, files);
  }
  files.sort();
  const issues = [];

  for (const file of files) {
    const content = await fsPromises.readFile(file, 'utf-8');
    const rel = path.relative('.', file);
    if (/\.css$/i.test(file)) {
      scanCssSmells(rel, content, issues);
      continue;
    }

    const noComments = content.replace(/<!--[\s\S]*?-->/g, '');
    for (const m of noComments.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
      scanCssSmells(rel, m[1], issues);
    }

    const noScriptStyle = noComments
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

    // Check class attributes across all elements (Smells 1, 3, 4)
    for (const m of noScriptStyle.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*)>/gi)) {
      const tag = m[1].toLowerCase();
      const rawClass = m[3] ?? m[4] ?? '';
      const classes = rawClass.toLowerCase().split(/\s+/).filter(Boolean);
      const afterOpen = noScriptStyle.slice(m.index + m[0].length);

      const eyebrowHits = classes.filter((c) => SMELL_EYEBROW_CLASSES.has(c));
      if (eyebrowHits.length > 0) {
        const closeIdx = afterOpen.toLowerCase().indexOf(`</${tag}>`);
        const innerText = closeIdx >= 0 ? stripTags(afterOpen.slice(0, closeIdx)) : '';
        const afterClose = closeIdx >= 0 ? afterOpen.slice(closeIdx + tag.length + 3) : afterOpen;
        if (!isAllowedCulturalPeaceOverline(classes, innerText, afterClose)) {
          issues.push(`${rel}: Smell 1 (decorative eyebrow/kicker class="${rawClass}" text="${innerText.slice(0, 60)}")`);
        }
      }
      if (classes.some((c) => SMELL_PULSE_CLASSES.has(c))) {
        issues.push(`${rel}: Smell 3 (pulsing badge class="${rawClass}")`);
      }
      if (classes.some((c) => SMELL_PURPLE_CLASSES.has(c)) || SMELL_PURPLE_RE.test(rawClass)) {
        issues.push(`${rel}: Smell 4 (generic purple/indigo/aurora class="${rawClass}")`);
      }
    }

    // Smell 6 & 7: decorative emojis and startup hype inside headings, buttons, nav links, hero
    for (const m of noScriptStyle.matchAll(/<(h[1-4]|button)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
      const tag = m[1].toLowerCase();
      const txt = stripTags(m[2]);
      if (SMELL_EMOJI_RE.test(txt)) {
        issues.push(`${rel}: Smell 6 (decorative UI emoji in <${tag}>: "${txt.slice(0, 60)}")`);
      }
      const hype = txt.match(SMELL_HYPE_RE);
      if (hype) {
        issues.push(`${rel}: Smell 7 (hype copy "${hype[0]}" in <${tag}>)`);
      }
    }
    for (const nav of noScriptStyle.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/gi)) {
      for (const link of nav[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
        const txt = stripTags(link[1]);
        if (SMELL_EMOJI_RE.test(txt)) {
          issues.push(`${rel}: Smell 6 (decorative UI emoji in <nav> <a>: "${txt.slice(0, 60)}")`);
        }
      }
    }
    for (const m of noScriptStyle.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*\bclass\s*=\s*["'][^"']*\b(?:hero-sub|section-sub|btn)\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi)) {
      const txt = stripTags(m[2]);
      const hype = txt.match(SMELL_HYPE_RE);
      if (hype) {
        issues.push(`${rel}: Smell 7 (hype copy "${hype[0]}" in <${m[1].toLowerCase()}>)`);
      }
    }

    // Smell 2 & 3 visible text checks
    const visibleText = stripTags(noScriptStyle);
    const stackMatch = visibleText.match(SMELL_STACK_RE);
    if (stackMatch) {
      issues.push(`${rel}: Smell 2 (stack/framework leakage "${stackMatch[0]}")`);
    }
    const telemetryMatch = visibleText.match(/\b(SYSTEM\s+ONLINE|LIVE\s+TELEMETRY)\b/i);
    if (telemetryMatch) {
      issues.push(`${rel}: Smell 3 (static fake telemetry badge "${telemetryMatch[0]}")`);
    }
  }

  if (issues.length > 0) {
    throw new Error(`LLM UI Smells regression check failed (${issues.length} issue(s)):\n  - ${issues.join('\n  - ')}`);
  }
  console.log(`LLM UI Smells check passed (${files.length} files scanned across ${dirs.join(', ')}).`);
}

async function main() {
  if (process.argv.includes('--check') || process.argv.includes('--check-only')) {
    await checkLlmUiSmells([STATIC_DIR, OUTPUT_DIR]);
    return;
  }

  await loadBuildDeps();
  console.log('Starting GitHub Pages optimization...');
  
  // Check if source directory exists
  if (!await fs.pathExists(SOURCE_DIR)) {
    console.error(`Source directory ${SOURCE_DIR} not found. Please run scrape.mjs first.`);
    process.exit(1);
  }
  
  // Clean output directory
  await fs.emptyDir(OUTPUT_DIR);
  
  // Publish only the three canonical pages. The scrape also contains obsolete
  // Squarespace routes and test pages that must not become indexable again.
  for (const [sourceName, seo] of Object.entries(PAGE_SEO)) {
    console.log(`Processing: ${sourceName}`);
    await processCanonicalPage(
      path.join(SOURCE_DIR, sourceName),
      path.join(OUTPUT_DIR, seo.output)
    );
  }

  // Restore stable first-party assets that are not part of the Squarespace scrape.
  await fs.copy(STATIC_DIR, OUTPUT_DIR, { overwrite: true });
  
  // Generate additional files
  console.log('Generating sitemap...');
  await generateSitemap(OUTPUT_DIR);
  
  console.log('Creating 404 page...');
  await generate404Page(OUTPUT_DIR);
  
  console.log('Setting up GitHub Pages configuration...');
  await createGitHubPagesConfig(OUTPUT_DIR);

  await checkLlmUiSmells([STATIC_DIR, OUTPUT_DIR]);
  
  // Create a simple README
  const readme = `# Cultural Peace - Static Site

This is a static HTML version of CulturalPeace.org, optimized for GitHub Pages hosting.

## Setup

1. Push this repository to GitHub
2. Go to Settings > Pages
3. Select source: Deploy from a branch
4. Choose branch: main, folder: /docs
5. Save and wait for deployment

## Custom Domain

To use a custom domain:
1. Update the CNAME file in the docs folder
2. Configure DNS settings with your domain provider
3. Add A records pointing to GitHub Pages IPs

## Local Development

To run locally:
\`\`\`bash
cd docs
python -m http.server 8000
# or
npx serve docs
\`\`\`

Then visit http://localhost:8000

## Maintenance

To update content:
1. Run \`npm run full-clone\` to re-scrape the site
2. Commit and push changes
3. GitHub Pages will automatically update`;
  
  await fs.writeFile('README.md', readme);
  
  console.log('\n=== GitHub Pages Optimization Complete ===');
  console.log(`Output directory: ${OUTPUT_DIR}`);
  console.log('\nNext steps:');
  console.log('1. Review the generated files in the docs/ folder');
  console.log('2. Test locally: cd docs && python -m http.server 8000');
  console.log('3. Commit and push to GitHub');
  console.log('4. Enable GitHub Pages in repository settings');
  console.log('5. Configure custom domain if needed');
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exit(1);
});
