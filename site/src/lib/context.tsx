import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { BuiltCatalog, BuiltGlossary, BuiltMeta } from '../types/generated';
import { loadCatalog, loadGlossary, loadMeta, SUPPORTED_SCHEMA_VERSION } from './data';

const STORAGE_KEY = 'security-prep-kit:filters:v1';

export interface FilterState {
  segment: string; // '' or 'cross-industry' means no segment filter
  region: string; // '' means all regions
  audiences: string[];
}

interface AppContextValue {
  meta: BuiltMeta | null;
  catalog: BuiltCatalog | null;
  glossary: BuiltGlossary | null;
  loading: boolean;
  error: string | null;
  schemaMismatch: boolean;
  filters: FilterState;
  setSegment: (seg: string) => void;
  setRegion: (reg: string) => void;
  setAudiences: (audIds: string[]) => void;
  toggleAudience: (audId: string) => void;
  buildHref: (path: string, extraParams?: Record<string, string | undefined>) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

function readStoredFilters(): FilterState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { segment: '', region: '', audiences: [] };
    const parsed = JSON.parse(raw) as Partial<FilterState>;
    return {
      segment: typeof parsed.segment === 'string' ? parsed.segment : '',
      region: typeof parsed.region === 'string' ? parsed.region : '',
      audiences: Array.isArray(parsed.audiences) ? parsed.audiences.filter((x) => typeof x === 'string') : [],
    };
  } catch {
    return { segment: '', region: '', audiences: [] };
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

  const [meta, setMeta] = useState<BuiltMeta | null>(null);
  const [catalog, setCatalog] = useState<BuiltCatalog | null>(null);
  const [glossary, setGlossary] = useState<BuiltGlossary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schemaMismatch, setSchemaMismatch] = useState(false);

  const [filters, setFilters] = useState<FilterState>(() => {
    const stored = readStoredFilters();
    const qs = new URLSearchParams(location.search);
    const segment = qs.get('segment') ?? stored.segment;
    const region = qs.get('region') ?? stored.region;
    const audParam = qs.get('aud');
    const audiences = audParam !== null ? audParam.split(',').filter(Boolean) : stored.audiences;
    return { segment, region, audiences };
  });
  const filtersRef = useRef<FilterState>(filters);
  filtersRef.current = filters;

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
        const [cat, glos] = await Promise.all([loadCatalog(), loadGlossary()]);
        if (!active) return;
        setCatalog(cat);
        setGlossary(glos);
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

  // Sync URL query params into state when navigating via links
  useEffect(() => {
    const qs = new URLSearchParams(location.search);
    const hasSeg = qs.has('segment');
    const hasReg = qs.has('region');
    const hasAud = qs.has('aud');
    if (!hasSeg && !hasReg && !hasAud) return;

    setFilters((prev) => {
      const next: FilterState = {
        segment: hasSeg ? (qs.get('segment') ?? '') : prev.segment,
        region: hasReg ? (qs.get('region') ?? '') : prev.region,
        audiences: hasAud ? (qs.get('aud') ?? '').split(',').filter(Boolean) : prev.audiences,
      };
      filtersRef.current = next;
      writeStoredFilters(next);
      return next;
    });
  }, [location.search]);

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
      const searchStr = qs.toString();
      navigate(`${location.pathname}${searchStr ? `?${searchStr}` : ''}`, { replace: true });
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

  const setRegion = useCallback(
    (reg: string) => {
      updateFilters((prev) => ({ ...prev, region: reg }));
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

  const buildHref = useCallback(
    (targetPath: string, extraParams?: Record<string, string | undefined>) => {
      const [base, existingQs] = targetPath.split('?');
      const qs = new URLSearchParams(existingQs ?? '');
      if (filters.segment && filters.segment !== 'cross-industry') qs.set('segment', filters.segment);
      if (filters.region) qs.set('region', filters.region);
      if (filters.audiences.length > 0) qs.set('aud', filters.audiences.join(','));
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
      loading,
      error,
      schemaMismatch,
      filters,
      setSegment,
      setRegion,
      setAudiences,
      toggleAudience,
      buildHref,
    }),
    [meta, catalog, glossary, loading, error, schemaMismatch, filters, setSegment, setRegion, setAudiences, toggleAudience, buildHref],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
