import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import type { BuiltCatalog, BuiltGlossary, BuiltMeta, BuiltPortfolio } from '../types/generated';
import { loadCatalog, loadGlossary, loadMeta, loadPortfolio, SUPPORTED_SCHEMA_VERSION } from './data';

const STORAGE_KEY = 'security-prep-kit:filters:v1';

export type StackMode = 'all' | 'included-only';

export interface FilterState {
  segment: string; // '' or 'cross-industry' means no segment filter
  region: string; // '' means all regions
  audiences: string[];
  stackMode: StackMode;
  excludedProducts: string[];
}

interface AppContextValue {
  meta: BuiltMeta | null;
  catalog: BuiltCatalog | null;
  glossary: BuiltGlossary | null;
  portfolio: BuiltPortfolio | null;
  loading: boolean;
  error: string | null;
  schemaMismatch: boolean;
  filters: FilterState;
  setSegment: (seg: string) => void;
  setAudiences: (audIds: string[]) => void;
  toggleAudience: (audId: string) => void;
  setStackAll: () => void;
  setStackIncludedOnly: () => void;
  toggleExcludedProduct: (prodId: string, contextProducts?: { id: string; tier: string }[]) => void;
  buildHref: (path: string, extraParams?: Record<string, string | undefined>) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function parseUniqueList(raw: string | null): string[] {
  return raw ? [...new Set(raw.split(',').filter(Boolean))] : [];
}

function readStoredFilters(): FilterState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { segment: '', region: '', audiences: [], stackMode: 'all', excludedProducts: [] };
    const parsed = JSON.parse(raw) as Partial<FilterState>;
    return {
      segment: typeof parsed.segment === 'string' ? parsed.segment : '',
      region: typeof parsed.region === 'string' ? parsed.region : '',
      audiences: Array.isArray(parsed.audiences)
        ? [...new Set(parsed.audiences.filter((x): x is string => typeof x === 'string' && x.length > 0))]
        : [],
      stackMode: parsed.stackMode === 'included-only' ? 'included-only' : 'all',
      excludedProducts: Array.isArray(parsed.excludedProducts)
        ? [...new Set(parsed.excludedProducts.filter((x): x is string => typeof x === 'string' && x.length > 0))]
        : [],
    };
  } catch {
    return { segment: '', region: '', audiences: [], stackMode: 'all', excludedProducts: [] };
  }
}

function writeStoredFilters(f: FilterState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(f));
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();

  const [meta, setMeta] = useState<BuiltMeta | null>(null);
  const [catalog, setCatalog] = useState<BuiltCatalog | null>(null);
  const [glossary, setGlossary] = useState<BuiltGlossary | null>(null);
  const [portfolio, setPortfolio] = useState<BuiltPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schemaMismatch, setSchemaMismatch] = useState(false);

  const [filters, setFilters] = useState<FilterState>(() => {
    const stored = readStoredFilters();
    const qs = new URLSearchParams(location.search);
    const urlSegment = qs.get('segment');
    const urlRegion = qs.get('region');
    const segment = urlSegment ?? stored.segment;
    const region = urlRegion ?? (urlSegment !== null && urlSegment !== stored.segment ? '' : stored.region);
    const audParam = qs.get('aud');
    const audiences = audParam !== null ? parseUniqueList(audParam) : stored.audiences;
    const stackParam = qs.get('stack');
    const exParam = qs.get('exclude');
    let stackMode: StackMode = stored.stackMode;
    let excludedProducts = stored.excludedProducts;
    if (stackParam !== null || exParam !== null) {
      if (stackParam === 'included-only') {
        stackMode = 'included-only';
        excludedProducts = exParam !== null ? parseUniqueList(exParam) : [];
      } else if (stackParam === 'all') {
        stackMode = 'all';
        excludedProducts = exParam !== null ? parseUniqueList(exParam) : [];
      } else if (exParam !== null) {
        stackMode = 'all';
        excludedProducts = parseUniqueList(exParam);
      }
    }
    return { segment, region, audiences, stackMode, excludedProducts };
  });
  const filtersRef = useRef<FilterState>(filters);
  filtersRef.current = filters;
  const prevLocationRef = useRef({ key: location.key, search: location.search });
  const pendingReplaceSearchRef = useRef<string | null>(null);

  // Load initial meta, catalog, and glossary
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const m = await loadMeta();
        if (!active) return;
        setMeta(m);
        if (m.schema_version !== SUPPORTED_SCHEMA_VERSION) {
          setSchemaMismatch(true);
          setLoading(false);
          return;
        }
        const [cat, glos, port] = await Promise.all([loadCatalog(), loadGlossary(), loadPortfolio()]);
        if (!active) return;
        setCatalog(cat);
        setGlossary(glos);
        setPortfolio(port);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist cold-loaded URL overrides to localStorage and reflect restored filters onto initial URL
  // so pressing Browser Back (POP) to entry 0 restores active filters instead of wiping localStorage.
  useEffect(() => {
    const cur = filtersRef.current;
    writeStoredFilters(cur);
    const qs = new URLSearchParams(location.search);
    const hadExplicitStackAll = qs.get('stack') === 'all';
    if (cur.segment && cur.segment !== 'cross-industry') qs.set('segment', cur.segment);
    else qs.delete('segment');
    if (cur.region) qs.set('region', cur.region);
    else qs.delete('region');
    if (cur.audiences.length > 0) qs.set('aud', cur.audiences.join(','));
    else qs.delete('aud');
    if (cur.stackMode === 'included-only') qs.set('stack', 'included-only');
    else if (!hadExplicitStackAll) qs.delete('stack');
    if (cur.excludedProducts.length > 0) qs.set('exclude', cur.excludedProducts.join(','));
    else qs.delete('exclude');
    const desired = qs.toString();
    const current = new URLSearchParams(location.search).toString();
    if (desired !== current) {
      const nextSearch = desired ? `?${desired}` : '';
      pendingReplaceSearchRef.current = nextSearch;
      navigate(`${location.pathname}${nextSearch}`, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync URL query params into state when navigating via links or browser Back/Forward (POP)
  useEffect(() => {
    if (
      prevLocationRef.current.key === location.key &&
      prevLocationRef.current.search === location.search
    ) {
      return;
    }
    if (navigationType === 'REPLACE' && pendingReplaceSearchRef.current === location.search) {
      pendingReplaceSearchRef.current = null;
      prevLocationRef.current = { key: location.key, search: location.search };
      return;
    }
    pendingReplaceSearchRef.current = null;
    prevLocationRef.current = { key: location.key, search: location.search };
    const qs = new URLSearchParams(location.search);
    const hasSeg = qs.has('segment');
    const hasReg = qs.has('region');
    const hasAud = qs.has('aud');
    const hasStack = qs.has('stack');
    const hasEx = qs.has('exclude');

    if (navigationType === 'POP') {
      const next: FilterState = {
        segment: hasSeg ? (qs.get('segment') ?? '') : '',
        region: hasReg ? (qs.get('region') ?? '') : '',
        audiences: hasAud ? parseUniqueList(qs.get('aud')) : [],
        stackMode: qs.get('stack') === 'included-only' ? 'included-only' : 'all',
        excludedProducts: hasEx ? parseUniqueList(qs.get('exclude')) : [],
      };
      filtersRef.current = next;
      writeStoredFilters(next);
      setFilters(next);
      return;
    }

    if (!hasSeg && !hasReg && !hasAud && !hasStack && !hasEx) return;

    setFilters((prev) => {
      let nextStackMode = prev.stackMode;
      let nextExcluded = prev.excludedProducts;
      if (hasStack) {
        nextStackMode = qs.get('stack') === 'included-only' ? 'included-only' : 'all';
        nextExcluded = hasEx ? parseUniqueList(qs.get('exclude')) : [];
      } else if (hasEx) {
        nextStackMode = 'all';
        nextExcluded = parseUniqueList(qs.get('exclude'));
      }
      const nextSegment = hasSeg ? (qs.get('segment') ?? '') : prev.segment;
      const nextRegion = hasReg
        ? (qs.get('region') ?? '')
        : hasSeg && nextSegment !== prev.segment
          ? ''
          : prev.region;
      const next: FilterState = {
        segment: nextSegment,
        region: nextRegion,
        audiences: hasAud ? parseUniqueList(qs.get('aud')) : prev.audiences,
        stackMode: nextStackMode,
        excludedProducts: nextExcluded,
      };
      filtersRef.current = next;
      writeStoredFilters(next);
      return next;
    });
  }, [location.key, location.search, navigationType]);

  const updateFilters = useCallback(
    (updater: (prev: FilterState) => FilterState) => {
      const next = updater(filtersRef.current);
      filtersRef.current = next;
      setFilters(next);
      writeStoredFilters(next);
      const qs = new URLSearchParams(location.search);
      if (next.segment && next.segment !== 'cross-industry') qs.set('segment', next.segment);
      else qs.delete('segment');
      if (next.region) qs.set('region', next.region);
      else qs.delete('region');
      if (next.audiences.length > 0) qs.set('aud', next.audiences.join(','));
      else qs.delete('aud');
      if (next.stackMode === 'included-only') qs.set('stack', 'included-only');
      else qs.delete('stack');
      if (next.excludedProducts.length > 0) qs.set('exclude', next.excludedProducts.join(','));
      else qs.delete('exclude');
      const searchStr = qs.toString();
      const nextSearch = searchStr ? `?${searchStr}` : '';
      pendingReplaceSearchRef.current = nextSearch;
      navigate(`${location.pathname}${nextSearch}`, { replace: true });
    },
    [location.pathname, location.search, navigate],
  );

  const setSegment = useCallback(
    (seg: string) => {
      updateFilters((prev) => ({
        ...prev,
        segment: seg,
        region: prev.segment !== seg ? '' : prev.region,
      }));
    },
    [updateFilters],
  );

  const setAudiences = useCallback(
    (audIds: string[]) => {
      updateFilters((prev) => ({ ...prev, audiences: audIds }));
    },
    [updateFilters],
  );

  const toggleAudience = useCallback(
    (audId: string) => {
      updateFilters((prev) => {
        const exists = prev.audiences.includes(audId);
        return {
          ...prev,
          audiences: exists ? prev.audiences.filter((a) => a !== audId) : [...prev.audiences, audId],
        };
      });
    },
    [updateFilters],
  );

  const setStackAll = useCallback(() => {
    updateFilters((prev) => ({ ...prev, stackMode: 'all', excludedProducts: [] }));
  }, [updateFilters]);

  const setStackIncludedOnly = useCallback(() => {
    updateFilters((prev) => ({ ...prev, stackMode: 'included-only', excludedProducts: [] }));
  }, [updateFilters]);

  const toggleExcludedProduct = useCallback(
    (prodId: string, contextProducts?: { id: string; tier: string }[]) => {
      updateFilters((prev) => {
        const allPortfolioProducts = portfolio?.products ?? [];
        const target =
          contextProducts?.find((p) => p.id === prodId) ??
          allPortfolioProducts.find((p) => p.id === prodId);
        const targetIsAddon = target
          ? target.tier === 'add-on-product' || target.tier === 'partner-ecosystem'
          : false;
        const nextSet = new Set(prev.excludedProducts);
        if (prev.stackMode === 'included-only' && !targetIsAddon) {
          if (nextSet.has(prodId)) nextSet.delete(prodId);
          else nextSet.add(prodId);
          return {
            ...prev,
            stackMode: 'included-only',
            excludedProducts: [...nextSet],
          };
        }
        if (prev.stackMode === 'included-only') {
          const sourceProducts = allPortfolioProducts.length > 0 ? allPortfolioProducts : (contextProducts ?? []);
          for (const p of sourceProducts) {
            if (p.tier === 'add-on-product' || p.tier === 'partner-ecosystem') {
              nextSet.add(p.id);
            }
          }
          for (const p of contextProducts ?? []) {
            if (p.tier === 'add-on-product' || p.tier === 'partner-ecosystem') {
              nextSet.add(p.id);
            }
          }
        }
        if (nextSet.has(prodId)) nextSet.delete(prodId);
        else nextSet.add(prodId);
        const allAddons = allPortfolioProducts.filter(
          (p) => p.tier === 'add-on-product' || p.tier === 'partner-ecosystem',
        );
        if (allAddons.length > 0 && allAddons.every((p) => nextSet.has(p.id))) {
          const addonIds = new Set(allAddons.map((p) => p.id));
          return {
            ...prev,
            stackMode: 'included-only',
            excludedProducts: [...nextSet].filter((id) => !addonIds.has(id)),
          };
        }
        return {
          ...prev,
          stackMode: 'all',
          excludedProducts: [...nextSet],
        };
      });
    },
    [updateFilters, portfolio],
  );

  const buildHref = useCallback(
    (targetPath: string, extraParams?: Record<string, string | undefined>) => {
      const [base, existingQs] = targetPath.split('?');
      const qs = new URLSearchParams(existingQs ?? '');
      if (filters.segment && filters.segment !== 'cross-industry') qs.set('segment', filters.segment);
      if (filters.region) qs.set('region', filters.region);
      if (filters.audiences.length > 0) qs.set('aud', filters.audiences.join(','));
      if (filters.stackMode === 'included-only') qs.set('stack', 'included-only');
      if (filters.excludedProducts.length > 0) qs.set('exclude', filters.excludedProducts.join(','));
      if (extraParams) {
        for (const [k, v] of Object.entries(extraParams)) {
          if (v !== undefined && v !== '') qs.set(k, v);
          else qs.delete(k);
        }
      }
      const s = qs.toString();
      return `${base}${s ? `?${s}` : ''}`;
    },
    [filters],
  );

  const value = useMemo<AppContextValue>(
    () => ({
      meta,
      catalog,
      glossary,
      portfolio,
      loading,
      error,
      schemaMismatch,
      filters,
      setSegment,
      setAudiences,
      toggleAudience,
      setStackAll,
      setStackIncludedOnly,
      toggleExcludedProduct,
      buildHref,
    }),
    [
      meta,
      catalog,
      glossary,
      portfolio,
      loading,
      error,
      schemaMismatch,
      filters,
      setSegment,
      setAudiences,
      toggleAudience,
      setStackAll,
      setStackIncludedOnly,
      toggleExcludedProduct,
      buildHref,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
