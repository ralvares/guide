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

export function clearDataCache(): void {
  cache.clear();
}

export async function fetchDataJson<T>(relPath: string): Promise<T> {
  if (cache.has(relPath)) {
    return cache.get(relPath) as Promise<T>;
  }
  const promise = (async () => {
    const offline = window.__PREPKIT_OFFLINE_DATA__;
    if (offline && Object.prototype.hasOwnProperty.call(offline, relPath)) {
      return offline[relPath] as T;
    }
    const res = await fetch(`./data/${relPath}`);
    if (!res.ok) {
      throw new Error(`Failed to load data/${relPath} (${res.status})`);
    }
    return (await res.json()) as T;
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
export const loadFrameworkPage = (id: string) => fetchDataJson<BuiltFrameworkPage>(`controls/${id}.json`);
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

export function buildSuggestIssueUrl(
  meta: BuiltMeta | null,
  template: 'add-question.yml' | 'suggest-news.yml',
  params: Record<string, string | undefined> = {},
): string | null {
  if (!meta?.repo_url) return null;
  const qs = new URLSearchParams({ template });
  for (const [k, v] of Object.entries(params)) {
    if (v) qs.set(k, v);
  }
  return `${meta.repo_url}/issues/new?${qs.toString()}`;
}
