import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import JSZip from 'jszip';
import { chromium } from 'playwright';
import { buildData } from './build-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'site', 'dist');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const safeRel = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safeRel === '/' ? 'index.html' : safeRel);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function visitAndAssert(page, url, expectedSubstring, { checkA11y = false } = {}) {
  const errors = [];
  const onConsole = (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  };
  const onPageError = (err) => errors.push(`pageerror: ${err.message}`);

  page.on('console', onConsole);
  page.on('pageerror', onPageError);
  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1', { timeout: 10000 });
    const h1Text = (await page.locator('h1').first().textContent())?.trim() || '';
    if (!h1Text) throw new Error(`Empty <h1> on ${url}`);
    if (expectedSubstring) {
      try {
        await page.waitForFunction(
          (sub) => document.body.innerText.includes(sub),
          expectedSubstring,
          { timeout: 10000 },
        );
      } catch {
        throw new Error(`Timed out waiting for "${expectedSubstring}" on ${url}`);
      }
    }
    if (checkA11y) {
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      const serious = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
      if (serious.length > 0) {
        const summary = serious
          .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)]`)
          .join('\n  ');
        throw new Error(`Accessibility violations on ${url}:\n  ${summary}`);
      }
    }
    if (errors.length > 0) {
      throw new Error(`Runtime errors on ${url}:\n  ${errors.join('\n  ')}`);
    }
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
}

async function runPageChecks() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error('site/dist/index.html missing; run npm run build first');
  }

  const { server, url } = await startStaticServer(DIST_DIR);
  const browser = await chromium.launch();

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();

    // 1. Check every primary route + WCAG 2.1 AA on core screens
    const routes = [
      { hash: '#/', expect: 'Media-trending CVEs only', a11y: true },
      { hash: '#/tracks', expect: 'Vulnerability Management', a11y: true },
      { hash: '#/practice', expect: 'What is Risk (Security Risk)?', a11y: true },
      { hash: '#/labs', expect: 'Hands-on Labs', a11y: true },
      { hash: '#/lab/validating-admission-policy-cel', expect: 'ValidatingAdmissionPolicy', a11y: true },
      { hash: '#/portfolio', expect: 'Security Portfolio', a11y: true },
      { hash: '#/product/rhacs?tab=whats-new', expect: 'CISA Known Exploited Vulnerabilities', a11y: true },
      { hash: '#/prep', expect: '5-Minute Meeting Prep Builder', a11y: true },
      { hash: '#/track/digital-sovereignty', expect: 'Digital Sovereignty', a11y: true },
      { hash: '#/track/ai-and-model-security', expect: 'AI & Model Security', a11y: false },
      { hash: '#/track/vulnerability-management?segment=fsi&q=what-to-fix-first', expect: 'We have thousands of CVEs', a11y: true },
      { hash: '#/search?q=PCI+6.3', expect: 'PCI DSS v4.0.1 6.3', a11y: true },
      { hash: '#/search?q=acs', expect: 'Red Hat Advanced Cluster Security', a11y: false },
      { hash: '#/search?q=copy+fail', expect: 'CVE-2026-31431', a11y: false },
      { hash: '#/prep/vulnerability-management?segment=fsi&aud=ciso', expect: 'Meeting prep sheet', a11y: true },
      { hash: '#/news', expect: 'All news & history', a11y: true },
      { hash: '#/news/copy-fail', expect: 'Copy Fail', a11y: false },
      { hash: '#/cve/CVE-2026-31431', expect: 'Media-trending CVEs only', a11y: false },
      { hash: '#/cve/CVE-2024-21626', expect: 'Red Hat OpenShift Container Platform', a11y: false },
      { hash: '#/topic/post-quantum-readiness', expect: 'Post-quantum readiness', a11y: false },
      { hash: '#/frameworks', expect: 'PCI DSS v4.0.1', a11y: true },
      { hash: '#/framework/pci-dss-4', expect: 'Tier 2 · External reference', a11y: false },
      { hash: '#/framework/nist-800-53-r5', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/framework/nerc-cip', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/control/pci-dss-4/6.3', expect: 'Related controls & regulations in this control hub', a11y: true },
      { hash: '#/control/nist-800-53-r5/AT-2', expect: 'Organizational / procedural control', a11y: true },
      { hash: '#/regulation/eu/dora', expect: 'Tier 1 · Verbatim-verified', a11y: true },
      { hash: '#/regulation/eu/eu-cloud-sovereignty', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/regulation/eu/gdpr', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/regulation/de/bsi-grundschutz', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/regulation/sa/sama-csf', expect: 'Tier 2 · External reference', a11y: false },
      { hash: '#/capability/risk-based-prioritization', expect: 'Risk-based prioritization', a11y: false },
      { hash: '#/product/rhacs', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/product/rhda', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/product/openshift-virtualization', expect: 'Tier 1 · Verbatim-verified', a11y: false },
      { hash: '#/feature/rhacs/risk-ranking', expect: 'Risk score ranking across deployments', a11y: false },
      { hash: '#/demo/rbac-default-roles', expect: 'Tier 3 · Syntax-checked only', a11y: false },
      { hash: '#/glossary', expect: 'VEX', a11y: false },
      { hash: '#/glossary/vex', expect: 'VEX', a11y: false },
      { hash: '#/resources', expect: 'NIST SP 800-190', a11y: false },
      { hash: '#/contribute', expect: 'security-prep-kit', a11y: false },
      { hash: '#/journey', expect: 'Security Field Guide', a11y: false },
    ];

    for (const r of routes) {
      await visitAndAssert(page, `${url}/${r.hash}`, r.expect, { checkA11y: r.a11y });
    }
    console.log(`PASS page check + WCAG 2.1 AA (${routes.length} routes verified with zero console/page errors).`);

    // 2. Interactive checks: Red Hat logo render, two clicks FSI -> Vulnerability Management, toggle CISO, Frameworks overlap tab
    const cleanCtx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const cleanPage = await cleanCtx.newPage();
    await cleanPage.goto(`${url}/#/tracks`, { waitUntil: 'networkidle' });
    const logoLoaded = await cleanPage.evaluate(() => {
      const img = document.querySelector('img.spk-masthead-logo');
      return Boolean(img && img.complete && img.naturalWidth > 0);
    });
    if (!logoLoaded) throw new Error('Official Red Hat logo failed to load in masthead');
    await cleanPage.locator('#seg-fsi button').click();
    await cleanPage.locator('#track-vulnerability-management').click();
    await cleanPage.waitForFunction(() => document.body.innerText.includes('FSI regulators'), null, { timeout: 10000 });
    // Switch to 3. Customer Q&A tab, expand question, and toggle CISO framing directly inline (zero nested tabs)
    await cleanPage.getByRole('tab', { name: /Customer Q&A/ }).click();
    await cleanPage.locator('#q-toggle-what-to-fix-first').click();
    await cleanPage.locator('#aud-ciso').click();
    await cleanPage.waitForFunction(
      () => document.body.innerText.includes('short, ranked risk queue'),
      null,
      { timeout: 10000 },
    );
    // Toggle CISO off
    await cleanPage.locator('#aud-ciso').click();
    await cleanPage.waitForFunction(
      () => !document.body.innerText.includes('Tailored for your audience: CISO'),
      null,
      { timeout: 10000 },
    );
    // Check Flashcards interactive 3D flip (Security 101 default)
    await cleanPage.goto(`${url}/#/practice`, { waitUntil: 'networkidle' });
    await cleanPage.locator('#btn-flip-card').click();
    await cleanPage.waitForFunction(() => document.body.innerText.includes('Everyday analogy'), null, { timeout: 10000 });
    // Check Search precision for short acronym "acs" (must NOT highlight EU AI Act as Best control match)
    await cleanPage.goto(`${url}/#/search?q=acs`, { waitUntil: 'networkidle' });
    await cleanPage.waitForFunction(() => document.body.innerText.includes('Red Hat Advanced Cluster Security'), null, { timeout: 10000 });
    const acsText = await cleanPage.evaluate(() => document.body.innerText);
    if (acsText.includes('Best control match') && acsText.includes('EU Artificial Intelligence Act')) {
      throw new Error('Search precision regression: "acs" falsely matched EU AI Act as Best control match');
    }
    // Check Frameworks Cross-framework overlap tab
    await cleanPage.goto(`${url}/#/frameworks`, { waitUntil: 'networkidle' });
    await cleanPage.getByRole('tab', { name: 'Cross-framework overlap' }).click();
    await cleanPage.waitForFunction(() => document.body.innerText.includes('Continuous vulnerability management'), null, { timeout: 10000 });
    await cleanCtx.close();
    console.log('PASS interactive Red Hat logo + 4-tab track + CISO toggle + flashcards flip + frameworks overlap check.');

    // 3. Print media check on prep sheet (masthead hidden & multi-page content not clipped to 1 viewport)
    await page.goto(`${url}/#/prep/vulnerability-management?segment=fsi&aud=ciso`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => document.body.innerText.includes('Vulnerability Management') && !document.querySelector('.pf-v6-c-spinner'),
      null,
      { timeout: 10000 },
    );
    await page.emulateMedia({ media: 'print' });
    const printMetrics = await page.evaluate(() => {
      const m = document.querySelector('.pf-v6-c-masthead');
      const main = document.querySelector('.pf-v6-c-page__main');
      const pageEl = document.querySelector('.pf-v6-c-page');
      return {
        mastheadHidden: m ? window.getComputedStyle(m).display === 'none' : true,
        mainOverflow: main ? window.getComputedStyle(main).overflowY : 'visible',
        pageHeight: pageEl ? pageEl.getBoundingClientRect().height : 0,
      };
    });
    if (!printMetrics.mastheadHidden) throw new Error('Masthead was not hidden in print media on prep sheet');
    if (printMetrics.mainOverflow !== 'visible' || printMetrics.pageHeight < 1200) {
      throw new Error(`Prep sheet clipped in print media: overflowY=${printMetrics.mainOverflow}, pageHeight=${printMetrics.pageHeight}`);
    }
    await page.emulateMedia({ media: 'screen' });
    console.log('PASS prep sheet print stylesheet hides masthead and renders full multi-page height.');

    // 4. Mobile 375px responsiveness & zero horizontal overflow check
    await page.setViewportSize({ width: 375, height: 812 });
    await visitAndAssert(page, `${url}/#/track/vulnerability-management?segment=fsi&q=what-to-fix-first`, 'Vulnerability Management');
    const mobileOverflow = await page.evaluate(() => {
      const main = document.querySelector('.pf-v6-c-page__main');
      return main ? main.scrollWidth - main.clientWidth : 0;
    });
    if (mobileOverflow > 2) {
      throw new Error(`Mobile 375px horizontal overflow detected: +${mobileOverflow}px`);
    }
    console.log('PASS 375px mobile viewport check (0 horizontal overflow).');

    // 5. Offline portable zip test (unzip to temp folder and open directly via file://)
    const zipPath = path.join(DIST_DIR, 'offline', 'security-kit-offline.zip');
    if (!fs.existsSync(zipPath)) {
      throw new Error(`Missing offline portable zip at ${zipPath} — run "npm run build:offline" after "vite build site".`);
    }
    {
      const tmpUnzip = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-offline-test-'));
      try {
        const zip = await JSZip.loadAsync(fs.readFileSync(zipPath));
        for (const [rel, entry] of Object.entries(zip.files)) {
          if (entry.dir) continue;
          const outFile = path.join(tmpUnzip, rel);
          fs.mkdirSync(path.dirname(outFile), { recursive: true });
          fs.writeFileSync(outFile, await entry.async('nodebuffer'));
        }
        const fileUrl = pathToFileURL(path.join(tmpUnzip, 'index.html')).href;
        const offlinePage = await context.newPage();
        await offlinePage.setViewportSize({ width: 1280, height: 900 });
        await visitAndAssert(offlinePage, `${fileUrl}#/`, 'Today');
        await visitAndAssert(offlinePage, `${fileUrl}#/search?q=PCI+6.3`, 'PCI DSS v4.0.1 6.3');
        await offlinePage.close();
        console.log('PASS portable offline zip opens and searches cleanly from file://.');
      } finally {
        fs.rmSync(tmpUnzip, { recursive: true, force: true });
      }
    }

    // 6. Browser Swap Test (section 1a): serve same dist JS with swapped fixture data, verify zero primary leakage
    const tmpSwapDist = fs.mkdtempSync(path.join(os.tmpdir(), 'spk-swap-dist-'));
    try {
      fs.cpSync(DIST_DIR, tmpSwapDist, { recursive: true });
      buildData({
        contentDir: path.join(ROOT, 'tests', 'swap-fixtures', 'content'),
        importedDir: path.join(ROOT, 'tests', 'swap-fixtures', 'imported'),
        outDir: path.join(tmpSwapDist, 'data'),
        checkIssueForm: false,
        quiet: true,
      });
      const swapSrv = await startStaticServer(tmpSwapDist);
      try {
        const swapPage = await context.newPage();
        await swapPage.setViewportSize({ width: 1280, height: 900 });
        await visitAndAssert(swapPage, `${swapSrv.url}/#/tracks`, 'Alt Vulnerability Management');
        await visitAndAssert(swapPage, `${swapSrv.url}/#/`, 'Alt Copy Fail');
        const bodyText = await swapPage.evaluate(() => document.body.innerText);
        if (bodyText.includes('CVE-2026-31431')) {
          throw new Error('Browser swap test failed: primary CVE-2026-31431 leaked onto screen');
        }
        await swapPage.close();
        console.log('PASS browser swap test (second fixture set renders cleanly with zero first-set leakage).');
      } finally {
        swapSrv.server.close();
      }
    } finally {
      fs.rmSync(tmpSwapDist, { recursive: true, force: true });
    }
  } finally {
    await browser.close();
    server.close();
  }
}

runPageChecks().catch((err) => {
  console.error(err);
  process.exit(1);
});
