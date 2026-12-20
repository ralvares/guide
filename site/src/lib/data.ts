import type {
  BuiltCapabilityPage,
  BuiltCatalog,
  BuiltCvePage,
  BuiltDemoPage,
  BuiltFlashcards,
  BuiltFrameworkPage,
  BuiltGlossary,
  BuiltLabs,
  BuiltMarkdownPage,
  BuiltMeta,
  BuiltNewsPage,
  BuiltPortfolio,
  BuiltProductPage,
  BuiltRegulationRegionPage,
  BuiltResources,
  BuiltToday,
  BuiltTopicPage,
  BuiltTrackPage,
} from '../types/generated';

export const SUPPORTED_SCHEMA_VERSION = '1.0';

declare global {
  interface Window {
    __PREPKIT_OFFLINE_DATA__?: Record<string, unknown>;
  }
}

const cache = new Map<string, Promise<unknown>>();

function resolveDataUrl(relPath: string, rootFallback = false): string {
  if (rootFallback || import.meta.env.DEV) {
    return `/data/${relPath}`;
  }
  return `./data/${relPath}`;
}

async function fetchJsonOnce<T>(relPath: string, noStore = false): Promise<T> {
  const init: RequestInit | undefined = noStore ? { cache: 'no-store' } : undefined;
  let url = resolveDataUrl(relPath, false);
  let res = await fetch(url, init);
  let text = await res.text();
  const isHtml = /^\s*</.test(text);

  // If a non-hash pathname caused ./data/... to hit SPA HTML fallback, retry from site root /data/...
  if ((!res.ok || isHtml) && !url.startsWith('/') && window.location.protocol !== 'file:') {
    url = resolveDataUrl(relPath, true);
    res = await fetch(url, init);
    text = await res.text();
  }

  if (!res.ok) {
    throw new Error(`Failed to load data/${relPath} (${res.status})`);
  }
  if (/^\s*</.test(text)) {
    throw new Error(
      `Data file data/${relPath} was not found (received HTML instead of JSON). If you refreshed during a rebuild or followed an old link, try reloading or returning to Today.`,
    );
  }
  return JSON.parse(text) as T;
}

async function fetchDataJson<T>(relPath: string): Promise<T> {
  if (cache.has(relPath)) {
    return cache.get(relPath) as Promise<T>;
  }
  const promise = (async () => {
    const offline = window.__PREPKIT_OFFLINE_DATA__;
    if (offline) {
      if (Object.prototype.hasOwnProperty.call(offline, relPath)) {
        return offline[relPath] as T;
      }
      cache.delete(relPath);
      throw new Error(`Data file data/${relPath} was not found in the offline bundle.`);
    }
    try {
      return await fetchJsonOnce<T>(relPath, false);
    } catch (firstErr) {
      // Retry once after a brief pause in case a dev data rebuild was in flight
      await new Promise((r) => setTimeout(r, 250));
      try {
        return await fetchJsonOnce<T>(relPath, true);
      } catch {
        cache.delete(relPath);
        throw firstErr;
      }
    }
  })();
  cache.set(relPath, promise);
  return promise;
}

export const loadMeta = () => fetchDataJson<BuiltMeta>('meta.json');
export const loadCatalog = () => fetchDataJson<BuiltCatalog>('catalog.json');
export const loadToday = () => fetchDataJson<BuiltToday>('today.json');
export const loadGlossary = () => fetchDataJson<BuiltGlossary>('glossary.json');
export const loadResources = () => fetchDataJson<BuiltResources>('resources.json');
export const loadPortfolio = () => fetchDataJson<BuiltPortfolio>('portfolio.json');
export const loadFlashcards = () => fetchDataJson<BuiltFlashcards>('flashcards.json');
export const loadLabs = () => fetchDataJson<BuiltLabs>('labs.json');
export const loadTrackPage = (id: string) => fetchDataJson<BuiltTrackPage>(`tracks/${id}.json`);
export const loadNewsPage = (id: string) => fetchDataJson<BuiltNewsPage>(`news/${id}.json`);
export const loadTopicPage = (id: string) => fetchDataJson<BuiltTopicPage>(`topics/${id}.json`);
export const loadCvePage = (id: string) => fetchDataJson<BuiltCvePage>(`cves/${id}.json`);
export const loadFrameworkPage = async (id: string): Promise<BuiltFrameworkPage> => {
  const page = await fetchDataJson<BuiltFrameworkPage>(`controls/${id}.json`);
  if (!page.hub_data) return page;
  return {
    ...page,
    controls: page.controls.map((c) => {
      const h = page.hub_data?.[c.hub];
      if (!h) return c;
      return {
        ...c,
        other_controls: c.other_controls.length > 0 ? c.other_controls : h.other_controls,
        regulations: c.regulations.length > 0 ? c.regulations : h.regulations,
        capabilities: c.capabilities.length > 0 ? c.capabilities : h.capabilities,
        compliance_blueprint: c.compliance_blueprint ?? h.compliance_blueprint,
        questions: c.questions.length > 0 ? c.questions : h.questions,
      };
    }),
  };
};
export const loadRegulationRegion = (region: string) =>
  fetchDataJson<BuiltRegulationRegionPage>(`regulations/${region}.json`);
export const loadProductPage = (id: string) => fetchDataJson<BuiltProductPage>(`products/${id}.json`);
export const loadCapabilityPage = (id: string) => fetchDataJson<BuiltCapabilityPage>(`capabilities/${id}.json`);
export const loadDemoPage = (id: string) => fetchDataJson<BuiltDemoPage>(`demos/${id}.json`);
export const loadMarkdownPage = (name: 'contribute' | 'journey') =>
  fetchDataJson<BuiltMarkdownPage>(`pages/${name}.json`);
export const loadSearchIndexJson = () => fetchDataJson<unknown>('search-index.json');

export function buildGitHubEditUrl(meta: BuiltMeta | null, file: string): string | null {
  if (!meta?.repo_url) return null;
  const branch = meta.branch || 'main';
  return `${meta.repo_url}/edit/${branch}/${file}`;
}
