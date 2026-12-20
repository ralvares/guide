import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardTitle,
  Checkbox,
  Content,
  DataList,
  DataListCell,
  DataListItem,
  DataListItemCells,
  DataListItemRow,
  EmptyState,
  EmptyStateActions,
  EmptyStateBody,
  EmptyStateFooter,
  Flex,
  FlexItem,
  Gallery,
  GalleryItem,
  Label,
  PageSection,
  Radio,
  SearchInput,
  Sidebar,
  SidebarContent,
  SidebarPanel,
  Spinner,
  Stack,
  StackItem,
  Title,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon } from '@patternfly/react-icons';
import MiniSearch from 'minisearch';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useApp } from '../lib/context';
import { loadSearchIndexJson } from '../lib/data';
import {
  computeExcludedProductSet,
  isDemoAllowedForStack,
  isEffectiveSegment,
  isLabAllowedForStack,
  isResourceAllowedForStack,
  type StackProductMeta,
} from '../lib/resolution';
import { strings } from '../strings';

interface SearchDoc {
  id: string;
  type: string;
  title: string;
  text: string;
  route: string;
  official_url: string;
  segments: string;
  exact_aliases?: string;
  known_versions?: string;
  tier?: string;
  products?: string;
  env_needs?: string;
  addon_only?: string;
  citations?: string;
  score: number;
}

const ALL_TYPES = [
  'product',
  'framework',
  'control',
  'regulation',
  'question',
  'capability',
  'feature',
  'demo',
  'lab',
  'news',
  'cve',
  'track',
  'topic',
  'term',
  'resource',
] as const;

function isExactProductMatch(id: string, title: string, qNorm: string, exactAliases?: string): boolean {
  if (!qNorm || !id.startsWith('product:')) return false;
  const prodId = id.slice('product:'.length).toLowerCase();
  if (qNorm === prodId) return true;
  if (title.toLowerCase() === qNorm) return true;
  const strippedTitle = title.replace(/\s*\([^)]+\)\s*$/, '').trim().toLowerCase();
  if (strippedTitle && strippedTitle === qNorm) return true;
  if (exactAliases) {
    const aliasHit = exactAliases
      .split('|')
      .some((a) => a.trim().toLowerCase() === qNorm);
    if (aliasHit) return true;
  }
  const shortMatch = /\(([^)]+)\)\s*$/.exec(title);
  if (!shortMatch) return false;
  const prodShort = shortMatch[1].trim().toLowerCase();
  if (qNorm === prodShort) return true;
  if (/^rh[a-z]{2,}$/.test(prodShort) && qNorm === prodShort.slice(2)) return true;
  return false;
}

interface LoadedSearchIndex {
  index: MiniSearch<SearchDoc>;
  productVersionRe: RegExp | null;
  productVersionDecimalConjRe: RegExp | null;
  productVersionConjRe: RegExp | null;
  leadingProductVersionRe: RegExp | null;
  productNameRe: RegExp | null;
  indexedComplianceRe: RegExp | null;
  indexedComplianceAliases: Set<string>;
  productAliasToId: Map<string, string>;
  coreProductNames: Set<string>;
  indexedProductVersions: Map<string, Set<string>>;
}

let cachedIndexPromise: Promise<LoadedSearchIndex> | null = null;

function buildProductVersionIndex(raw: unknown): {
  productVersionRe: RegExp | null;
  productVersionDecimalConjRe: RegExp | null;
  productVersionConjRe: RegExp | null;
  leadingProductVersionRe: RegExp | null;
  productNameRe: RegExp | null;
  indexedComplianceRe: RegExp | null;
  indexedComplianceAliases: Set<string>;
  productAliasToId: Map<string, string>;
  coreProductNames: Set<string>;
  indexedProductVersions: Map<string, Set<string>>;
} {
  const prodNames = new Set<string>();
  const compNames = new Set<string>();
  const productAliasToId = new Map<string, string>();
  const coreProductNames = new Set<string>();
  const indexedProductVersions = new Map<string, Set<string>>();
  const parsed = raw as {
    documentIds?: Record<string, string>;
    storedFields?: Record<
      string,
      { type?: string; title?: string; exact_aliases?: string; known_versions?: string; official_url?: string; tier?: string }
    >;
  };
  const docIds = parsed?.documentIds ?? {};
  const storedMap = parsed?.storedFields ?? {};
  const addCompAlias = (val: string) => {
    const clean = val.trim().toLowerCase();
    if (clean.length < 3 || /^\d/.test(clean)) return;
    compNames.add(clean);
    const noStops = clean
      .replace(/\b(?:for|of|the|and|in|on|to|with)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (noStops.length >= 3 && !/^\d/.test(noStops)) compNames.add(noStops);
  };
  for (const [k, doc] of Object.entries(storedMap)) {
    const id = docIds[k] ?? '';
    if (id.startsWith('release:')) {
      const [, relProd, relVer] = id.split(':');
      if (relProd && relVer) {
        if (!indexedProductVersions.has(relProd)) indexedProductVersions.set(relProd, new Set());
        const verLower = relVer.toLowerCase();
        indexedProductVersions.get(relProd)!.add(verLower);
        if (/^\d+\.0$/.test(verLower)) indexedProductVersions.get(relProd)!.add(verLower.slice(0, -2));
      }
      continue;
    }
    if (doc?.type === 'framework' || doc?.type === 'regulation') {
      for (const a of String(doc.exact_aliases ?? '').split('|')) addCompAlias(a);
      const titleRaw = String(doc.title ?? '').trim();
      if (titleRaw.length >= 3) {
        addCompAlias(titleRaw);
        addCompAlias(titleRaw.replace(/\s*\([^)]*\)\s*$/, '').trim());
        const beforeParen = titleRaw.split('(')[0].trim();
        if (beforeParen.length >= 3) addCompAlias(beforeParen);
      }
      continue;
    }
    if (doc?.type !== 'product' || !id.startsWith('product:')) continue;
    const prodId = id.slice('product:'.length);
    const isCore = doc.tier === 'core-platform';
    const addAlias = (val: string) => {
      const clean = val.trim().toLowerCase();
      if (clean.length < 3) return;
      prodNames.add(clean);
      if (!productAliasToId.has(clean)) productAliasToId.set(clean, prodId);
      if (isCore) coreProductNames.add(clean);
    };
    for (const a of String(doc.exact_aliases ?? '').split('|')) addAlias(a);
    const titleRaw = String(doc.title ?? '').trim();
    if (titleRaw.length >= 3) addAlias(titleRaw);
    const titleClean = titleRaw.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (titleClean.length >= 3) addAlias(titleClean);
    const titleParen = titleRaw.match(/\(([^)]+)\)\s*$/);
    if (titleParen?.[1] && titleParen[1].trim().length >= 3) addAlias(titleParen[1]);
    const addProdVer = (ver: string) => {
      const verLower = ver.trim().toLowerCase();
      if (!verLower) return;
      if (!indexedProductVersions.has(prodId)) indexedProductVersions.set(prodId, new Set());
      indexedProductVersions.get(prodId)!.add(verLower);
      if (/^\d+\.0$/.test(verLower)) indexedProductVersions.get(prodId)!.add(verLower.slice(0, -2));
    };
    for (const kv of String(doc.known_versions ?? '').split('|')) addProdVer(kv);
    const urlVer = String(doc.official_url ?? '').match(/\/(\d+\.\d+)\/?$/);
    if (urlVer) addProdVer(urlVer[1]);
  }
  const sortedComp = [...compNames].sort((a, b) => b.length - a.length);
  const indexedComplianceRe =
    sortedComp.length > 0
      ? new RegExp(
          `(?<![a-z0-9-])(${sortedComp.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![a-z0-9-])`,
          'i',
        )
      : null;
  const sorted = [...prodNames].sort((a, b) => b.length - a.length);
  if (sorted.length === 0) {
    return {
      productVersionRe: null,
      productVersionDecimalConjRe: null,
      productVersionConjRe: null,
      leadingProductVersionRe: null,
      productNameRe: null,
      indexedComplianceRe,
      indexedComplianceAliases: compNames,
      productAliasToId,
      coreProductNames,
      indexedProductVersions,
    };
  }
  const escaped = sorted.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const prereleaseSuffix = `-(?:rc|alpha|beta|pre|preview|dev|ec|ea|ga|sp|patch|nightly|canary|snapshot)[a-z0-9.-]*`;
  const verTok = `(?:(?:version|release|ver\\.?)\\s*[:=-]?\\s*)?(?:v\\.?\\s*[:=-]?\\s*)?(?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?|\\d+)`;
  const verSep = `(?:\\s*(?:[,;/:+~|&=–—-]|->|=>|→|\\.\\.)\\s*|\\s+(?:and|or|vs\\.?|versus|to|from)\\s+|\\s+)`;
  const verList = `${verTok}(?:${verSep}${verTok})*`;
  const preWrap = `(?:(?:[\\s_-]+|\\s*(?:[:/,;=]|->|=>|→)\\s*)(?:(?:version|release|ver\\.?|v\\.?)(?:\\s*[:=-]?\\s*))?)?[\\s_:=,-]*`;
  // Match 1- or 2-segment product versions (X or X.Y, never 3-segment control IDs like 9.9.9 or 1.2.99)
  return {
    productVersionRe: new RegExp(
      `(?<![a-z0-9-])(${escaped})["')\\]}]?` +
        `(?:${preWrap}\\(\\s*(${verList})\\s*\\)(?![a-z0-9_])|` +
        `${preWrap}\\[\\s*(${verList})\\s*\\](?![a-z0-9_])|` +
        `${preWrap}\\{\\s*(${verList})\\s*\\}(?![a-z0-9_])|` +
        `${preWrap}"\\s*(${verList})\\s*"(?![a-z0-9_])|` +
        `${preWrap}'\\s*(${verList})\\s*'(?![a-z0-9_])|` +
        `(?:[\\s_-]+|\\s*(?:[:/,;+~|&=–—]|->|=>|→|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?((?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?(?![a-z0-9_]|\\.[a-z0-9])|(?:\\d{1,2}|(?:19|20)\\d{2})(?=-v?\\.?\\d+(?:\\.\\d+)?(?![a-z0-9_.-]))|\\d{3,}(?=-v?\\.?\\d+\\.\\d+(?![a-z0-9_.-]))|\\d+(?![a-z0-9_]|\\.[a-z0-9]|-\\d))))`,
      'gi',
    ),
    productVersionDecimalConjRe: new RegExp(
      `(?<![a-z0-9-])(${escaped})["')\\]}]?(?:\\s+(?:(?:upgrade|upgrading|migrate|migrating|update|updating)(?:\\s+(?:to|from))?|(?:to|from))\\s+|\\s+(?:and|or|vs\\.?|versus)\\s+|\\s*(?:->|=>|→|–|—|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?(\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?)["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9])`,
      'gi',
    ),
    productVersionConjRe: new RegExp(
      `(?<![a-z0-9-])(${escaped})["')\\]}]?(?:\\s+(?:(?:upgrade|upgrading|migrate|migrating|update|updating)(?:\\s+(?:to|from))?|(?:to|from))\\s+|\\s+(?:and|or|vs\\.?|versus)\\s+|\\s*(?:->|=>|→|–|—|\\.\\.)\\s*)(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?((?:\\d+\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?(?![a-z0-9_]|\\.[a-z0-9])|\\d+(?![a-z0-9_]|\\.[a-z0-9]|-\\d)))["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9])`,
      'gi',
    ),
    leadingProductVersionRe: new RegExp(
      `(^|\\b(?:in|to|for|on|of|from|about|upgrade|upgrading|migrate|migrating|update|updating|install|installing|new|version|release|ver\\.?)\\s+)(?:(?:from\\s+)?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?(\\d+(?:\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?)?)["')\\]}]?\\s*(?:\\b(?:to|and|or|vs\\.?|versus)\\b|->|=>|→|–|—|-|\\.\\.)\\s*)?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:v\\.?[\\s:=-]*)?["'(\\[{]?(?:(?:version|release|ver\\.?)[\\s:=-]+)?(?:(\\d{3,})-)?(?:v\\.?[\\s:=-]*)?(\\d+(?:\\.\\d+(?:[a-z]+|\\([a-z0-9]+\\)|${prereleaseSuffix})?)?)["')\\]}]?(?![a-z0-9_]|\\.[a-z0-9]|-\\d)(?:[\\s_-]+|\\s*(?:[:/,;+~|&=–—]|->|=>|→)\\s*)["'(\\[{]?(${escaped})(?![a-z0-9-])`,
      'gi',
    ),
    productNameRe: new RegExp(`(?<![a-z0-9-])(${escaped})(?![a-z0-9-])`, 'gi'),
    indexedComplianceRe,
    indexedComplianceAliases: compNames,
    productAliasToId,
    coreProductNames,
    indexedProductVersions,
  };
}

function getSearchIndex(): Promise<LoadedSearchIndex> {
  if (!cachedIndexPromise) {
    cachedIndexPromise = loadSearchIndexJson()
      .then((raw) => ({
        index: MiniSearch.loadJSON<SearchDoc>(JSON.stringify(raw), {
          fields: ['title', 'aliases', 'tags', 'text'],
          storeFields: [
            'title',
            'type',
            'route',
            'official_url',
            'segments',
            'text',
            'exact_aliases',
            'tier',
            'products',
            'env_needs',
            'addon_only',
            'citations',
          ],
          tokenize: (text) =>
            text
              .toLowerCase()
              .split(/[^a-z0-9.]+|(?<!\d)\.(?!\d)|(?<![a-z0-9])\.|\.(?![a-z0-9])/)
              .filter(Boolean),
        }),
        ...buildProductVersionIndex(raw),
      }))
      .catch((err) => {
        cachedIndexPromise = null;
        throw err;
      });
  }
  return cachedIndexPromise;
}

export function SearchPage() {
  const { catalog, portfolio, filters, setSegment, setStackAll, buildHref } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryParam = searchParams.get('q') ?? '';
  const typeParam = searchParams.get('type') ?? '';

  const [inputVal, setInputVal] = useState(queryParam);
  const [loadedIndex, setLoadedIndex] = useState<LoadedSearchIndex | null>(null);
  const [error, setError] = useState<string | null>(null);

  const stackProducts = useMemo<StackProductMeta[]>(
    () =>
      (portfolio?.products ?? []).map((p) => ({
        id: p.id,
        short: p.short,
        name: p.name,
        tier: p.tier,
        docs: p.docs,
      })),
    [portfolio],
  );
  const excludedProducts = useMemo(
    () => computeExcludedProductSet(stackProducts, filters.stackMode, filters.excludedProducts),
    [stackProducts, filters.stackMode, filters.excludedProducts],
  );

  const selectedTypes = useMemo(() => {
    if (!typeParam) return new Set<string>(ALL_TYPES);
    return new Set(typeParam.split(',').filter(Boolean));
  }, [typeParam]);

  useEffect(() => {
    setInputVal(queryParam);
  }, [queryParam]);

  useEffect(() => {
    let active = true;
    getSearchIndex()
      .then((loaded) => {
        if (active) setLoadedIndex(loaded);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const index = loadedIndex?.index ?? null;
  const productVersionRe = loadedIndex?.productVersionRe ?? null;
  const productVersionDecimalConjRe = loadedIndex?.productVersionDecimalConjRe ?? null;
  const productVersionConjRe = loadedIndex?.productVersionConjRe ?? null;
  const leadingProductVersionRe = loadedIndex?.leadingProductVersionRe ?? null;
  const productNameRe = loadedIndex?.productNameRe ?? null;
  const indexedComplianceRe = loadedIndex?.indexedComplianceRe ?? null;
  const indexedComplianceAliases = loadedIndex?.indexedComplianceAliases ?? null;
  const productAliasToId = loadedIndex?.productAliasToId ?? null;
  const coreProductNames = loadedIndex?.coreProductNames ?? null;
  const indexedProductVersions = loadedIndex?.indexedProductVersions ?? null;

  const {
    results,
    unfilteredCount,
    totalBeforeStackCount,
    hiddenByStackCount,
    typeBeforeStackCount,
    hiddenInSelectedTypesCount,
    hasExplicitControlIntent,
    hasProseHyphenOnly,
    qMatchNorm,
  } = useMemo<{
    results: SearchDoc[];
    unfilteredCount: number;
    totalBeforeStackCount: number;
    hiddenByStackCount: number;
    typeBeforeStackCount: number;
    hiddenInSelectedTypesCount: number;
    hasExplicitControlIntent: boolean;
    hasProseHyphenOnly: boolean;
    qMatchNorm: string;
  }>(() => {
    if (!index || !queryParam.trim()) {
      return {
        results: [],
        unfilteredCount: 0,
        totalBeforeStackCount: 0,
        hiddenByStackCount: 0,
        typeBeforeStackCount: 0,
        hiddenInSelectedTypesCount: 0,
        hasExplicitControlIntent: false,
        hasProseHyphenOnly: false,
        qMatchNorm: '',
      };
    }
    const STOP_WORDS = new Set([
      'how', 'hows', 'do', 'does', 'did', 'dont', 'doesnt', 'didnt', 'we', 'i', 'you', 'our',
      'can', 'cant', 'could', 'couldnt', 'should', 'shouldnt', 'would', 'wouldnt', 'wont',
      'is', 'isnt', 'are', 'arent', 'was', 'were', 'be', 'to', 'in', 'on', 'for', 'of', 'the', 'a', 'an',
      'with', 'by', 'from', 'at', 'about', 'that', 'thats', 'this', 'it', 'its', 'my',
      'what', 'whats', 'why', 'whys', 'when', 'whens', 'where', 'wheres', 'who', 'whos',
      'if', 'and', 'or', 'include', 'includes', 'have', 'havent', 'has', 'hasnt', 'get', 'need', 'still', 'handle',
      'comply', 'meet', 'pass', 'satisfy',
    ]);
    const CONTROL_PREFIX_WORDS = new Set([
      'req', 'reqs', 'requirement', 'requirements', 'section', 'sections', 'clause', 'clauses', 'safeguard', 'safeguards', 'rule', 'rules', 'control',
    ]);
    const COMPLIANCE_GLUE_WORDS = new Set([
      'help', 'helps', 'support', 'supports', 'address', 'addresses', 'cover', 'covers',
    ]);
    const rawTrimmed = queryParam
      .trim()
      .replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2018\u2019]/g, "'");
    const rawTokens = rawTrimmed.split(/\s+/).filter(Boolean);
    const cleanedTokens =
      rawTokens.length >= 2
        ? rawTokens.filter((t) => !STOP_WORDS.has(t.toLowerCase().replace(/[^a-z0-9]/g, '')))
        : rawTokens;

    const effSeg = isEffectiveSegment(filters.segment) ? filters.segment : '';
    const qNorm = rawTrimmed.toLowerCase();
    const stripOuterDelimiters = (s: string) => {
      let out = s.trim().replace(/^[?!.,:;]+|[?!.,:;]+$/g, '').trim();
      while (
        (out.startsWith('"') && out.endsWith('"')) ||
        (out.startsWith("'") && out.endsWith("'")) ||
        (out.startsWith('(') && out.endsWith(')')) ||
        (out.startsWith('[') && out.endsWith(']')) ||
        (out.startsWith('{') && out.endsWith('}'))
      ) {
        out = out.slice(1, -1).trim().replace(/^[?!.,:;]+|[?!.,:;]+$/g, '').trim();
      }
      return out;
    };
    const qMatchNorm = stripOuterDelimiters(
      cleanedTokens
        .filter((t) => t.toLowerCase().replace(/[^a-z0-9]/g, '') !== 'whats')
        .map((t) => t.replace(/^[?!.,:;]+|[?!.,:;]+$/g, ''))
        .filter(Boolean)
        .join(' ')
        .toLowerCase() || qNorm,
    );
    // Shared compliance/framework/regulation keyword detector (used for both product-version guarding and compliance-merge logic)
    const complianceKeywordRe =
      /\b(?:pci(?:[\s-]*dss|[\s-]*\d+[a-z]?)?|cis(?:\d+[a-z]?)?|iso(?:[\s/-]+iec)?(?:[\s-]*\d+[a-z]?)?|annex(?:\s+a)?|nist(?:[\s-]*\d+[a-z0-9-]*)?|sp[\s-]*800-\d+[a-z]?|disa|stig(?:\d+[a-z]?)?|nerc|cip|soc(?:\s*2|(?:[\s-]*|\s*[:/]\s*)["'(\[{]?\d+["')\]}]?)(?![/])|fips|hipaa|dora|digital\s+operational\s+resilience|nis(?:(?:[\s-]*|\s*[:/]\s*)["'(\[{]?\d+["')\]}]?)?|gdpr|general\s+data\s+protection|cra|cyber\s+resilience\s+act|eu\s+ai\s+act|ai\s+act|(?:regulation|directive)\s*\(eu|bsi|it-grundschutz|grundschutz|nca|ecc|ncsc|caf(?:\d+[a-z]?)?|cyber\s+assessment\s+framework|sama|uae\s+ia|nesa|nias?|national\s+information\s+assurance|niap|seal|cloud\s+sovereignty|fedramp|srg|cci|cobit|rev(?:ision)?\.?\s*\d+|controls?|benchmark|rules?|articles?|art\.?|reqs?\.?|requirements?|sections?|clauses?|safeguards?)\b/i;
    const isComplianceText = (s: string) => complianceKeywordRe.test(s) || Boolean(indexedComplianceRe?.test(s));
    const cveIdMatch = rawTrimmed.match(/\bCVE-\d{4}-\d{4,}\b/i);
    let hasProductVersion = false;
    let hasRejectedCoreVersion = false;
    const matchedProductIds = new Set<string>();
    const matchedProductVersions = new Map<string, Set<string>>();
    const matchedProductNames: string[] = [];
    const evalProductVerMatch = (
      full: string,
      prodName: string,
      rawVerList: string,
      offset: number,
      input: string,
    ) => {
      const vers = [
        ...rawVerList.matchAll(
          /(?:v\.?\s*[:=-]?\s*)?(\d+\.\d+(?:[a-z]+|\([a-z0-9]+\)|-(?:rc|alpha|beta|pre|preview|dev|ec|ea|ga|sp|patch|nightly|canary|snapshot)[a-z0-9.-]*)?|\d+)/gi,
        ),
      ].map((m) => m[1]);
      if (vers.length === 0) return full;
      const before = input.slice(Math.max(0, offset - 48), offset);
      const normProd = prodName.toLowerCase();
      const pid = productAliasToId?.get(normProd);
      const indexedVers = pid ? indexedProductVersions?.get(pid) : undefined;
      for (const ver of vers) {
        const isIndexedRelease = Boolean(indexedVers?.has(ver.toLowerCase()));
        const isPlausibleNonCoreVer = (() => {
          const vm = ver.match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
          if (!vm) return false;
          const maj = Number(vm[1]);
          const min = Number(vm[2]);
          if (maj === 0 && min === 0) return false;
          if (indexedVers && indexedVers.size > 0) {
            for (const iv of indexedVers) {
              const im = iv.match(/^(\d+)\.(\d+)$/);
              if (im && Number(im[1]) === maj && min <= Number(im[2])) return true;
            }
            return false;
          }
          return (maj === 1 || (maj === 0 && min >= 1)) && min <= 25;
        })();
        const isValidProductVer =
          isIndexedRelease ||
          (coreProductNames?.has(normProd) ? /^(?:4(?:\.(?:1\d|2\d))?|5\.0)$/.test(ver) : isPlausibleNonCoreVer);
        // Never treat HIPAA CFR 164.xxx section numbers as bogus product versions.
        if (/^164\.\d+(?:\([a-z0-9]+\))*$/i.test(ver) && !isIndexedRelease) {
          return full;
        }
        // Only accept valid product versions (real indexed releases, core-platform 4/4.1x-4.2x/5.0, or plausible non-core versions).
        // Exempt platform-specific CIS/STIG benchmark names (e.g. "CIS <platform> 2.1", "CIS <platform> 1.8 <key>")
        // from hasRejectedCoreVersion so real benchmark editions and 2-segment controls remain searchable.
        const isPlatformBenchmarkPrefix =
          Boolean(coreProductNames?.has(normProd)) &&
          ((/\bcis(?:(?!\bon\b).)*$/i.test(before) &&
            !/\bcis[\s-]+(?:critical\s+security\s+)?(?:controls|v?8(?:\.1)?)\b/i.test(before) &&
            !/\bcis-ocp\b/i.test(before) &&
            ver.includes('.')) ||
            (/\b(?:disa\s+stig|stig)(?:(?!\bon\b).)*$/i.test(before) && /^\d{4,}$/.test(ver)));
        if (!isValidProductVer) {
          if (!isPlatformBenchmarkPrefix) hasRejectedCoreVersion = true;
          return full;
        }
      }
      hasProductVersion = true;
      if (pid) {
        matchedProductIds.add(pid);
        if (!matchedProductVersions.has(pid)) matchedProductVersions.set(pid, new Set());
        for (const ver of vers) matchedProductVersions.get(pid)!.add(ver.toLowerCase());
      }
      matchedProductNames.push(prodName);
      return prodName;
    };
    const stripProdVerPass = (input: string, allowConj: boolean) => {
      let out = productVersionRe
        ? input.replace(
            productVersionRe,
            (
              full,
              prodName: string,
              verParen: string | undefined,
              verBracket: string | undefined,
              verBrace: string | undefined,
              verDQuote: string | undefined,
              verSQuote: string | undefined,
              verPlain: string | undefined,
              offset: number,
            ) =>
              evalProductVerMatch(
                full,
                prodName,
                verParen ?? verBracket ?? verBrace ?? verDQuote ?? verSQuote ?? verPlain ?? '',
                offset,
                input,
              ),
          )
        : input;
      if (!hasRejectedCoreVersion && productVersionDecimalConjRe) {
        out = out.replace(productVersionDecimalConjRe, (full, prodName: string, ver: string, offset: number) =>
          evalProductVerMatch(full, prodName, ver, offset, out),
        );
      }
      const isUpgradeIntent = /\b(?:upgrade|upgrading|migrate|migrating|update|updating)\b/i.test(out);
      if ((allowConj || isUpgradeIntent) && !hasRejectedCoreVersion && productVersionConjRe) {
        out = out.replace(productVersionConjRe, (full, prodName: string, ver: string, offset: number) => {
          if (!allowConj && !ver.includes('.')) {
            const after = out.slice(offset + full.length);
            const hasUpgradeVerb =
              /\b(?:upgrade|upgrading|migrate|migrating|update|updating)\b/i.test(full) ||
              (isUpgradeIntent && /\b(?:to|from)\b/i.test(full));
            if (hasUpgradeVerb) {
              if (
                /^\s+(?:clusters?|nodes?|pods?|namespaces?|regions?|zones?|sites?|apps?|workloads?|containers?|vms?|users?|teams?|tenants?|masters?|workers?|environments?|instances?|hours?|days?|weeks?|months?|minutes?)\b/i.test(
                  after,
                )
              ) {
                return full;
              }
            } else if (!/^\s*(?:$|[,;?!.)\]}]|\b(?:from|to|and|or|vs\.?|versus|in|on|with|for)\b)/i.test(after)) {
              return full;
            }
          }
          return evalProductVerMatch(full, prodName, ver, offset, out);
        });
      }
      if (!hasRejectedCoreVersion && leadingProductVersionRe) {
        out = out.replace(
          leadingProductVersionRe,
          (
            full,
            leadIn: string,
            fromVer: string | undefined,
            prefixNum: string | undefined,
            ver: string,
            prodName: string,
            offset: number,
          ) => {
            const beforeLead = out.slice(Math.max(0, offset - 48), offset);
            if (isComplianceText(beforeLead)) return full;
            const afterProd = out.slice(offset + full.length);
            if (
              (!fromVer || !fromVer.includes('.')) &&
              !ver.includes('.') &&
              !/\b(?:upgrade|upgrading|migrate|migrating|update|updating|install|installing|version|release|ver\.?)\b/i.test(
                leadIn,
              ) &&
              /^\s+(?:clusters?|nodes?|pods?|namespaces?|projects?|operators?|services?|routes?|deployments?|secrets?|certificates?|certs?|registries|pipelines?|gateways?|ingresses?|meshes?|policies|roles?|groups?|accounts?|keys?|tokens?|volumes?|disks?|backups?|snapshots?|alerts?|scans?|reports?|profiles?|regions?|zones?|sites?|apps?|applications?|workloads?|containers?|images?|builds?|vms?|users?|teams?|tenants?|masters?|workers?|environments?|instances?|networks?|subnets?|firewalls?|proxies|brokers?|queues?|databases?|tables?|buckets?|endpoints?|apis?|agents?|models?|gpus?|cpus?|cores?|daemons?|statefulsets?|configmaps?|jobs?|cronjobs?|controllers?|webhooks?|integrations?|connectors?|plugins?|extensions?|components?|modules?|layers?|tiers?|stages?|steps?|ways?|reasons?|options?|tools?|products?|capabilities)\b/i.test(
                afterProd,
              )
            ) {
              return full;
            }
            if (prefixNum) {
              hasRejectedCoreVersion = true;
              return full;
            }
            const verSpec = fromVer ? `${fromVer}, ${ver}` : ver;
            const replaced = evalProductVerMatch(
              full.slice(leadIn.length),
              prodName,
              verSpec,
              offset + leadIn.length,
              out,
            );
            return `${leadIn}${replaced}`;
          },
        );
      }
      return out;
    };
    let strippedProductVersions = stripProdVerPass(rawTrimmed, false);
    while (hasProductVersion && !hasRejectedCoreVersion) {
      const next = stripProdVerPass(strippedProductVersions, true);
      if (next === strippedProductVersions || next.length >= strippedProductVersions.length) break;
      strippedProductVersions = next;
    }
    const wantsLab = /\b(lab|labs|workshop|exercise)\b/i.test(qNorm);
    const wantsDemo = /\b(demo|demos|walkthrough)\b/i.test(qNorm);
    const wantsRelease = hasProductVersion || /\b(new|release|upgrade)\b|\d+\.\d+|\bv?[2345]\b/i.test(qNorm);
    const controlIntentRe =
      /\b(cis|nist|pci|iso|stig|nerc|cip|cntr-os|sp[\s-]*800-(?:53|190)|controls?|benchmark|compliance|audit|framework|reqs?\.?|requirements?|sections?|clauses?|safeguards?|rules?)\b|\b(?!(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|nis|tls|ssl|aes|sha|rsa|ssh|smb|bgp|arm|amd|x86|fips|cve|http|utf|rfc|rev|ver)-\d)[a-z]{1,4}-\d+(\.\d+)?\b|\b\d+\.\d+\.\d+\b|\ba\.\d+\.\d+\b/i;
    const hasControlIntent = controlIntentRe.test(strippedProductVersions.toLowerCase());
    const makeBoostDocument = (matchNorm: string) => {
      const cleanMatch = stripOuterDelimiters(matchNorm);
      return (id: unknown, _term: string, stored?: Record<string, unknown>) => {
        const strId = String(id);
        if (strId.startsWith('release:') && (!wantsRelease || hasControlIntent)) return hasControlIntent ? 0.25 : 0.55;
        if (stored?.type === 'lab') return wantsLab ? 2.5 : 0.7;
        if (stored?.type === 'demo' && wantsDemo) return 2.5;
        if (stored?.type === 'control' && hasControlIntent && strId.startsWith('control:')) {
          const ctrlKey = strId.slice(strId.lastIndexOf(':') + 1).toLowerCase();
          if (
            cleanMatch === ctrlKey ||
            cleanMatch.endsWith(` ${ctrlKey}`) ||
            cleanMatch.endsWith(`-${ctrlKey}`) ||
            cleanMatch.endsWith(`:${ctrlKey}`) ||
            cleanMatch.endsWith(`/${ctrlKey}`) ||
            cleanMatch.endsWith(`(${ctrlKey})`) ||
            cleanMatch.endsWith(`[${ctrlKey}]`) ||
            cleanMatch.endsWith(`{${ctrlKey}}`)
          ) {
            return 2.0;
          }
        }
        if (stored?.type === 'product' && strId.startsWith('product:')) {
          if (isExactProductMatch(strId, String(stored.title ?? ''), cleanMatch, String(stored.exact_aliases ?? ''))) {
            return 4.0;
          }
          return 1.5;
        }
        if (stored?.type === 'feature') {
          if (stored.tier === 'core-platform') return effSeg ? 2.48 : 1.65;
          if (stored.tier === 'included-operator') return effSeg ? 1.95 : 1.3;
          if (stored.tier === 'add-on-product' || stored.tier === 'partner-ecosystem') return 0.8;
        }
        if (stored?.type === 'framework') {
          if (
            stored.exact_aliases &&
            String(stored.exact_aliases)
              .split('|')
              .some((a) => a.trim().toLowerCase() === cleanMatch)
          ) {
            return 3.5;
          }
          return 1.8;
        }
        if (stored?.type === 'regulation') {
          if (
            stored.exact_aliases &&
            String(stored.exact_aliases)
              .split('|')
              .some((a) => a.trim().toLowerCase() === cleanMatch)
          ) {
            return 3.5;
          }
        }
        const segs = String(stored?.segments ?? '').split(',').filter(Boolean);
        if (effSeg) {
          if (stored?.type === 'regulation') {
            return segs.includes(effSeg) ? 1.8 : 0.45;
          }
          if (stored?.type === 'track' || stored?.type === 'question' || stored?.type === 'news') {
            if (segs.includes(effSeg)) return 1.5;
          }
        }
        if (stored?.type === 'regulation' || stored?.type === 'track') return 1.15;
        return 1;
      };
    };
    const boostDocument = makeBoostDocument(qMatchNorm);
    // Any compliance/framework/regulation keyword in the query
    const hasComplianceKeyword = isComplianceText(rawTrimmed);
    // Strip standard/benchmark name-embedded numerals (pinned to real indexed editions), tech specs, prose hyphenations,
    // and product versions before testing for control IDs.
    let strippedStandardNumerals = strippedProductVersions
      .replace(
        /\b(?:nis(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?2["')\]}]?(?:\s+directive)?(?:\s*\(eu\)?\s*2022\/2555\)?)?(?![a-z0-9]|\.[a-z0-9])|soc(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?2["')\]}]?(?:\s+type\s+(?:[12]|ii?)(?![a-z0-9]|\.[a-z0-9]))?(?!\s+type\b))/gi,
        ' ',
      )
      .replace(/\biso(?:[\s/-]+iec)?[\s-]*27001(?:(?:[:\s-]+|\s*[:/]\s*)["'(\[{]?|[:\s-]*["'(\[{])2022["')\]}]?(?![a-z0-9]|\.[a-z0-9]|[:.-]\d)(?!\s*["'(\[{]?\d{4}\b)/gi, 'iso')
      .replace(/\biso(?:[\s/-]+iec)?[\s-]*27001(?![a-z0-9]|\.[a-z0-9]|[:.-]\d)(?!\s*["'(\[{]?\d{4}\b)/gi, 'iso')
      .replace(/\b(?:nist(?:[\s-]*sp)?|sp)[\s-]*800-(?:53(?:(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(?:rev(?:ision)?\.?[\s:/=-]*["'(\[{]?5["')\]}]?|r5)["')\]}]?)?|190)(?![a-z0-9]|\.[a-z0-9])/gi, 'nist')
      .replace(/\bpci(?:[\s-]+dss)?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?4(?:\.0(?:\.1)?)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'pci')
      .replace(
        /\bcis(?:[\s-]+(?!(?:controls?|safeguards?|reqs?|requirements?|rules?|sections?|clauses?)\b)[a-z]+){0,6}(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?1\.8["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi,
        'cis',
      )
      .replace(
        /\bcis(?:[\s-]+(?:critical\s+security\s+)?controls)?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?8(?:\.1)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi,
        'cis',
      )
      .replace(/\b(?:ncsc\s+)?caf(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?4(?:\.0)?["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'caf')
      .replace(
        /\b(?:qatar\s+)?(?:national\s+information\s+assurance\s+(?:\(nia\)\s+)?standard|nias?)(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(?:v\.?\s*)?2\.1["')\]}]?(?:\s*\(nias?\s+v?2\.1\))?(?![a-z0-9]|\.[a-z0-9])/gi,
        'nia',
      )
      .replace(/\b(?:disa\s+)?stig(?:[\s-]+[a-z]+){0,6}(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])v2r6["')\]}]?(?![a-z0-9]|\.[a-z0-9])/gi, 'stig')
      .replace(/\bhipaa(?:\s+security\s+rule)?\s*\(45\s+cfr\s+part\s+164,\s*subpart\s+c\)/gi, 'hipaa')
      .replace(
        /\b(?:regulation\s*\(eu\)?\s*(?:2016\/679|2022\/2554|2024\/1689|2024\/2847)|directive\s*\(eu\)?\s*2022\/2555)\)?/gi,
        'eu-reg',
      )
      .replace(/\bnerc\s+cip\s+reliability\s+standards\s*\(cip-[0-9.a-z–-]+\)/gi, 'nerc cip')
      .replace(/\bfips[\s-]+140(?:-[23])?(?:\/140-3)?\b/gi, 'fips')
      .replace(/\btls[\s-]+1\.[23]\+?\b/gi, 'tls')
      .replace(/\b(?:aes|sha)[\s-]+(?:128|192|256|384|512)\b/gi, ' ')
      .replace(/\brsa[\s-]+(?:1024|2048|3072|4096)\b/gi, 'rsa')
      .replace(/\b(arm|aarch|amd|x86)-64\b/gi, '$164')
      .replace(/(?<![a-z0-9-])(?:layer|tier|day|phase|step|level|stage|gen|http|utf|rfc|ssh|ssl|smb|bgp)[\s-]+\d+(?:\.\d+)?(?![a-z0-9]|\.[a-z0-9])/gi, ' ')
      .replace(/\b\d+-(?:layer|tier|day|phase|step|level|stage|factor|hour|week|month|year)s?\b/gi, ' ')
      .replace(
        /\b(nist|iso|pci|cis|stig|disa-stig|nerc-cip|cip|hipaa|dora|gdpr|cra|bsi|ecc|caf|nia|soc2?)-(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d+\.\d+(?:\.\d+)*))/gi,
        '$1 ',
      )
      .replace(
        /\b(reqs?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\.|[-:/"'(\[{])\s*(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d+\.\d+(?:\.\d+)*|\d{4,}))/gi,
        '$1 ',
      );
    if (!hasComplianceKeyword) {
      strippedStandardNumerals = strippedStandardNumerals.replace(
        /(?<![a-z0-9-])(?:node|site|zone|rack|pod|host|app|env|dc|az)[\s-]+\d+(?:\.\d+)?(?![a-z0-9]|\.[a-z0-9])/gi,
        ' ',
      );
    }
    const hasProseHyphenOnly =
      strippedStandardNumerals.replace(/[^a-z0-9]/gi, '').length === 0 &&
      /(?<![a-z0-9-])(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az)[\s-]+\d+/i.test(
        rawTrimmed,
      );
    // Any token combining letters/digits with -, ., or _ (e.g. SV-257500r926212_rule, CCI-000366, CIP-999, A.99, E1.a, APP.9.9, 2-2-3-1, 164.312(a)(1), AC-2(2)),
    // excluding generic prose/infra/protocol hyphenations like Layer-7, Day-1, Tier-1, Node-1, Site-1, HTTP-2, HTTP-1.1, SSH-2, RFC-5280, UTF-8, NIS-2.
    const hasStructuredIdToken =
      /(?<![a-z0-9-])(?!(?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|http|utf|rfc|rsa|ssh|ssl|smb|bgp|arm|amd|x86)-\d+(?:\.\d+)?\b)(?!nis-2\b)(?:[a-z]{1,6}(?:-[a-z]{1,6})?[-._]\d+[a-z0-9._()-]*|\d+(?:-\d+)+[a-z]?|\d+\.\d+\.\d+|[a-z]+\d+\.\d*[a-z0-9]*|\d+(?:\.\d+)?[:/]\d+(?:\.\d+)?|\d+_[a-z0-9_]+)(?![a-z0-9])/i.test(
        strippedStandardNumerals,
      ) || /(?<![a-z0-9])v?\d+\.\d+\.\d+(?![a-z0-9])/i.test(strippedStandardNumerals);
    const hasComplianceNumericQuery = hasComplianceKeyword && /\d/.test(strippedStandardNumerals);
    const isoYearEditionMatch = strippedStandardNumerals.match(/\biso(?:[\s/-]+iec)?[\s-]*27001(?:(?:[:\s-]+|\s*[:/]\s*)["'(\[{]?|[:\s-]*["'(\[{])(\d{4})["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
    const nisEditionMatch = strippedStandardNumerals.match(/\bnis(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
    const socEditionMatch = strippedStandardNumerals.match(/\bsoc(?:[\s-]+|\s*[:/]\s*)?["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i);
    const vEditionMatch = hasComplianceKeyword
      ? strippedStandardNumerals.match(
          /\b(pci(?:[\s-]+dss)?|cis(?:[\s-]+(?:controls|benchmark))?|caf|national\s+information\s+assurance\s+(?:\(nia\)\s+)?standard|nias?|iso(?:[\s-]*27001)?)(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])v\.?\s*(\d+(?:\.\d+)?)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i,
        )
      : null;
    const euCitationMatch = strippedStandardNumerals.match(/\b(regulation|directive)\s*\(eu\)?\s*(\d{4})\/(\d+)\)?/i);
    const articleNumMatch = strippedStandardNumerals.match(
      /\b(?:art(?:icle)?\.?)[\s:/=-]*["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i,
    );
    const frameworkControlSubmatch = strippedStandardNumerals.match(
      /\b(?:pci(?:[\s-]+dss)?|cis|iso(?:27001)?|annex(?:\s+a)?|nist|disa\s+stig|stig|nerc(?:\s+cip)?|hipaa|dora|gdpr|cra|eu\s+ai\s+act|bsi|nca(?:\s+ecc)?|ecc|ncsc\s+caf|caf)\b[^\n]{0,30}(?:(?<![a-z0-9.])(\d+\.\d+(?:\.\d+)*)|(?<![a-z0-9.-])(\d+(?:-\d+)+))(?![a-z0-9(-]|\.[a-z0-9])/i,
    );
    const frameworkBareIntMatch = !articleNumMatch && !frameworkControlSubmatch
      ? strippedStandardNumerals.match(
          /\b(?:pci(?:[\s-]+dss)?|cis|iso(?:27001)?|annex(?:\s+a)?|nist|disa\s+stig|stig|nerc(?:\s+cip)?|cip)\b(?:[\s-]+(?:reqs?\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?|benchmark))?(?:(?:[\s-]+|\s*[:/]\s*)["'(\[{]?|[\s-]*["'(\[{])(\d{1,3})["')\]}]?(?![a-z0-9(-]|\.[a-z0-9])/i,
        )
      : null;
    const descriptorControlSubmatch = strippedStandardNumerals.match(
      /\b(?:reqs?\.?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\s+|[-:/.(\[{]\s*)(?:(?<![a-z0-9.])(\d+\.\d+(?:\.\d+)*)|(?<![a-z0-9.-])(\d+(?:-\d+)+)|(?<![a-z0-9-])(\d{4,}))(?![a-z0-9(]|\.[a-z0-9])/i,
    );
    const stigNumericMatch = strippedStandardNumerals.match(
      /\b(?:disa\s+)?stig\b[^\n]{0,20}(?<![a-z0-9-])(\d{4,})(?![a-z0-9]|\.[a-z0-9])/i,
    );
    const explicitControlId = cveIdMatch
      ? undefined
      : (strippedStandardNumerals.match(
          /(?<![a-z0-9.-])(?!(?:NIS-2|REV-\d+|ART-\d+|VER-\d+)\b)(?:CNTR-[A-Z]+-\d+|CIP-\d{3}(?:-\d+(?:\.\d+[a-z]?)?)?|SRG-[A-Z]+-\d+|SV-\d+(?:r\d+)?(?:_rule)?|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d+(?:\.\d+)*\.A\d+|[A-Z]{2,4}\.\d+(?:\.\d+)+|CC\d+(?:\.\d+)*|164\.\d+(?:\([a-z0-9]+\))*|[A-Z]{2,3}-\d+(?:\(\d+\))?|A\.\d+(?:\.\d+)?|\d+(?:-\d+)+|\d+\.\d+\.\d+)(?![a-z0-9(]|\.[a-z0-9])/i,
        )?.[0] ??
        rawTrimmed.match(/\bSOC\s*2\b[^\n]{0,20}(?<![a-z0-9])((?:CC|A|C|PI|P)\d+(?:\.\d+)*)(?![a-z0-9]|\.[a-z0-9])/i)?.[1] ??
        rawTrimmed.match(/\b(?:ncsc\s+)?caf\b[^\n]{0,20}(?<![a-z0-9])([A-Z]\d+\.[a-z])(?![a-z0-9]|\.[a-z0-9])/i)?.[1] ??
        stigNumericMatch?.[1] ??
        descriptorControlSubmatch?.slice(1).find(Boolean) ??
        frameworkControlSubmatch?.slice(1).find(Boolean) ??
        frameworkBareIntMatch?.[1] ??
        rawTrimmed.match(/§\s*(\d+(?:\.\d+)*)/)?.[1]);
    const revNumMatch =
      hasComplianceKeyword || Boolean(explicitControlId)
        ? strippedStandardNumerals.match(/\brev(?:ision)?\.?[\s:/=-]*["'(\[{]?(\d+)["')\]}]?(?![a-z0-9]|\.[a-z0-9])/i)
        : null;
    const isHipaaCfrId = Boolean(explicitControlId && /^164\.\d+/.test(explicitControlId));
    const isStigNumericId = Boolean(
      (stigNumericMatch?.[1] && explicitControlId === stigNumericMatch[1]) ||
        (descriptorControlSubmatch?.[3] && explicitControlId === descriptorControlSubmatch[3]),
    );
    const isFrameworkDottedControl = Boolean(
      frameworkControlSubmatch?.slice(1).find(Boolean) &&
        explicitControlId === frameworkControlSubmatch.slice(1).find(Boolean) &&
        !/^164\.\d+/.test(explicitControlId ?? ''),
    );
    const isFrameworkBareInt = Boolean(frameworkBareIntMatch?.[1] && explicitControlId === frameworkBareIntMatch[1]);
    const isExplicitControlIdQuery = Boolean(
      explicitControlId || articleNumMatch || hasStructuredIdToken || hasComplianceNumericQuery,
    );
    // Never strip a core platform name when it is part of a platform-specific benchmark title (e.g. "CIS <platform> 1.1", "DISA STIG for Red Hat <platform>"),
    // while still stripping it after enterprise CIS Controls v8 queries, non-title DISA STIG queries, or descriptor-prefixed queries.
    const isProtectedBenchmarkPlatformName = (normProd: string, before: string) =>
      Boolean(coreProductNames?.has(normProd)) &&
      ((/\bcis(?:(?!\bon\b).)*$/i.test(before) &&
        !/\bcis(?:(?!\bon\b).)*(?:\b(?:controls?|safeguards?|req(?:uirements?)?\.?|rules?|sections?|clauses?|benchmark|ocp|openshift|audit|compliance|standards?|frameworks?|regulations?|directives?|v?8(?:\.1)?)\b|\d)/i.test(
          before,
        ) &&
        !/\bcis-ocp\b/i.test(before) &&
        !(
          !explicitControlId &&
          !/\bfor\s+red\s+hat\s*$/i.test(before) &&
          /\b(?:audit|compliance|standards?|frameworks?|regulations?|directives?|benchmarks?|reqs?\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?)\b[\s-]+cis\b/i.test(
            before,
          )
        )) ||
        (/\b(?:disa\s+stig|stig)(?:(?!\bon\b).)*$/i.test(before) &&
          (/\bfor\s+red\s+hat\s*$/i.test(before) || Boolean(explicitControlId)) &&
          !/\bdisa-stig-ocp\b/i.test(before)));
    // Also detect unversioned product names (including mixed versioned + unversioned multi-product queries)
    // when paired with a compliance keyword, control ID, or regulation article.
    if ((hasComplianceKeyword || Boolean(explicitControlId) || Boolean(articleNumMatch)) && productNameRe) {
      for (const m of strippedProductVersions.matchAll(productNameRe)) {
        const pname = m[1];
        const normProd = pname.toLowerCase();
        const offset = m.index ?? 0;
        const before = strippedProductVersions.slice(Math.max(0, offset - 48), offset);
        if (isProtectedBenchmarkPlatformName(normProd, before)) {
          continue;
        }
        const pid = productAliasToId?.get(normProd);
        if (pid) {
          matchedProductIds.add(pid);
          matchedProductNames.push(pname);
        }
      }
    }
    const hasMatchedProduct = hasProductVersion || matchedProductIds.size > 0;
    const normalizeRevToken = (t: string) =>
      t
        .replace(/(^|["'([{:\/=-])revisions?\.?(?=$|["')\]}:\/?!.,;=-])/gi, '$1rev')
        .replace(/(^|["'([{:\/=-])rev(?:ision)?\.?[-:/=(\[{]*(\d+)(?=$|["')\]}:\/?!.,;=-])/gi, '$1rev $2')
        .replace(/(^|["'([{:\/-])(sp|nist)800-(53|190)(?=$|["'()[\]{}:\/?!.,;-])/gi, '$1$2 800-$3')
        .replace(/(^|["'([{:\/])(arm|aarch|amd|x86)-64(?=$|["')\]}:\/?!.,;])/gi, '$1$264');
    const allMatchedVers = new Set<string>();
    for (const vs of matchedProductVersions.values()) for (const v of vs) allMatchedVers.add(v);
    const normalizeProductVerToken = (t: string) =>
      t.replace(
        /(^|["'(\[{:/,;+~|&=–—>→.-])v\.?(\d+(?:\.\d+)?)(?=$|["')\]}?!.,:;/:+~|&=–—→.-])/gi,
        (full, sep: string, v: string) => (allMatchedVers.has(v.toLowerCase()) ? `${sep}${v}` : full),
      );
    const normalizeArticleToken = (t: string) => {
      if (!articleNumMatch) return t;
      return t
        .replace(/(^|["'([{:\/=-])articles?\.?(?=$|["')\]}:\/?!.,;=-])/gi, '$1art')
        .replace(/(^|["'([{:\/=-])(?:art(?:icle)?\.?)[-:/=(\[{]*(\d+)/gi, '$1art $2');
    };
    const normalizeSearchToken = (t: string) => normalizeProductVerToken(normalizeRevToken(normalizeArticleToken(t)));
    const mergeSpacedVTokens = (tokens: string[]) => {
      const merged: string[] = [];
      for (let i = 0; i < tokens.length; i++) {
        const cur = tokens[i];
        const next = tokens[i + 1];
        const vLead = cur.match(/^(["'(\[{]?)v\.?$/i);
        if (vLead && next && /^\d+(?:\.\d+)*["')\]}]?$/.test(next)) {
          merged.push(`${vLead[1]}v${next}`);
          i++;
        } else {
          merged.push(cur);
        }
      }
      return merged;
    };
    const normalizedSearchTokens = mergeSpacedVTokens(cleanedTokens).map(normalizeSearchToken);
    const isControlPrefixToken = (tokens: string[], idx: number) => {
      const norm = tokens[idx].toLowerCase().replace(/[^a-z0-9]/g, '');
      if (CONTROL_PREFIX_WORDS.has(norm)) return true;
      if (norm === 'controls') {
        return !(idx > 0 && /(?:^|[^a-z0-9])cis[^a-z0-9]*$/i.test(tokens[idx - 1]));
      }
      return false;
    };
    const attachedControlPrefixRe =
      /(^|["'(\[{:/-])(?:reqs?|requirements?|sections?|clauses?|safeguards?|rules?|controls?)(?:\.|[-:/"'(\[{])+(?=(?:CNTR-[A-Z]+-\d+|CIP-\d{3}|SRG-[A-Z]+-\d+|SV-\d+|CCI-\d+|V-\d{4,}|[A-Z]{2,4}\.\d|CC\d|164\.\d|[A-Z]{2,3}-\d+|A\.\d|\d))/i;
    const strippedControlPrefix =
      Boolean(explicitControlId) &&
      normalizedSearchTokens.some(
        (t, idx) => isControlPrefixToken(normalizedSearchTokens, idx) || attachedControlPrefixRe.test(t),
      );
    const searchTokens =
      explicitControlId || articleNumMatch
        ? normalizedSearchTokens
            .filter((t, idx) => {
              const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
              return !isControlPrefixToken(normalizedSearchTokens, idx) && norm !== 'audit';
            })
            .map((t) => t.replace(attachedControlPrefixRe, '$1'))
            .filter(Boolean)
        : normalizedSearchTokens;
    const effectiveQuery =
      searchTokens.length > 0 ? searchTokens.join(' ') : cleanedTokens.length > 0 ? cleanedTokens.join(' ') : rawTrimmed;
    const cleanedStrippedProductQuery = mergeSpacedVTokens(strippedProductVersions.trim().split(/\s+/).filter(Boolean))
      .map(normalizeSearchToken)
      .filter((t) => {
        const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
        return norm.length > 0 && !STOP_WORDS.has(norm) && norm !== 'help';
      })
      .join(' ');
    const allowOrFallback = !cveIdMatch && !isExplicitControlIdQuery && !hasRejectedCoreVersion;
    const sanitizeOrTokens = (tokens: string[]) =>
      tokens
        .map((t) =>
          t
            .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '')
            .replace(/^((?:layer|tier|day|phase|step|level|stage|gen|node|site|zone|rack|pod|host|app|env|dc|az|http|utf|rfc|rsa|ssh|ssl|smb|bgp))-\d+(?:\.\d+)?$/i, '$1')
            .replace(/^\d+-((?:layer|tier|day|phase|step|level|stage|factor|hour|week|month|year)s?)$/i, '$1'),
        )
        .filter((t) => {
          const norm = t.replace(/[^a-z0-9]/gi, '');
          return norm.length >= 3 && !/^\d+$/.test(norm);
        })
        .join(' ');
    const orFallbackQuery = sanitizeOrTokens(cleanedTokens);
    const cleanedStrippedOrQuery = sanitizeOrTokens(
      cleanedStrippedProductQuery.trim().split(/\s+/).filter(Boolean),
    );
    // Strip matched product names from strippedProductVersions BEFORE removing stop words / punctuation
    // so full product names with "for", "of", "—", or "(...)" strip cleanly before compliance-merge lookups.
    const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    let rawComplianceOnly = strippedProductVersions;
    for (const pname of [...new Set(matchedProductNames)].sort((a, b) => b.length - a.length)) {
      rawComplianceOnly = rawComplianceOnly.replace(
        new RegExp(`(?<![a-z0-9])${escapeRe(pname)}(?![a-z0-9])`, 'gi'),
        (full, offset: number) => {
          const before = rawComplianceOnly.slice(Math.max(0, offset - 48), offset);
          if (isProtectedBenchmarkPlatformName(pname.toLowerCase(), before)) {
            return full;
          }
          return ' ';
        },
      );
    }
    const complianceOnlyQuery = mergeSpacedVTokens(
      rawComplianceOnly
        .replace(/^[\s:/]+|[\s:/]+$/g, '')
        .split(/\s+/)
        .filter(Boolean),
    )
      .map(normalizeSearchToken)
      .filter((t) => {
        const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
        return norm.length > 0 && !STOP_WORDS.has(norm) && !COMPLIANCE_GLUE_WORDS.has(norm);
      })
      .join(' ');

    const isFuzzyAllowed = (term: string) =>
      /\d/.test(term) || term.length < 7 || Boolean(productAliasToId?.has(term)) ? false : 0.15;
    const andHits = index.search(effectiveQuery, {
      boost: { title: 4, aliases: 5, tags: 2, text: 1 },
      prefix: (term) => !cveIdMatch && !isExplicitControlIdQuery && !/\d/.test(term) && term.length >= 4,
      fuzzy: (term) => (cveIdMatch || isExplicitControlIdQuery ? false : isFuzzyAllowed(term)),
      combineWith: 'AND',
      boostDocument,
    }) as unknown as SearchDoc[];
    // For natural-language queries naming a tracked CVE (e.g. "how does CVE-XXXX-XXXXX affect us", "CVE-XXXX-XXXXX fix"),
    // always ensure the canonical cve: card is included even if a news doc matched AND or AND returned 0 hits.
    let cveRetryHits = andHits;
    if (cveIdMatch && !andHits.some((h) => h.type === 'cve')) {
      const directCveHits = index.search(cveIdMatch[0], {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: false,
        fuzzy: false,
        combineWith: 'AND',
        boostDocument,
      }) as unknown as SearchDoc[];
      if (andHits.length === 0) {
        cveRetryHits = directCveHits;
      } else {
        const seen = new Set(andHits.map((h) => h.id));
        const extraCves = directCveHits.filter((h) => h.type === 'cve' && !seen.has(h.id));
        cveRetryHits = [...extraCves, ...andHits];
      }
    }
    const isAllReleases = (list: SearchDoc[]) =>
      list.length > 0 && list.every((h) => String(h.id).startsWith('release:'));
    const hasFrameworkOrRegHit = (list: SearchDoc[]) =>
      list.some((h) => h.type === 'framework' || h.type === 'regulation');
    const missingMatchedProductHit =
      hasProductVersion &&
      matchedProductIds.size > 0 &&
      !cveRetryHits.some((h) => {
        const sid = String(h.id);
        if (h.type === 'product' && sid.startsWith('product:')) {
          return matchedProductIds.has(sid.slice('product:'.length));
        }
        if (sid.startsWith('release:')) {
          const [, relProd, relVer] = sid.split(':');
          const queriedVers = matchedProductVersions.get(relProd);
          if (!queriedVers || !relVer) return false;
          const relVerLower = relVer.toLowerCase();
          return [...queriedVers].some((v) => relVerLower === v || relVerLower.startsWith(`${v}.`));
        }
        return false;
      });
    // Drop incidental stray hits on malformed leading-number compliance queries without a product or control ID (e.g. "5.0 CIS", "What is 5.0 DORA").
    const leadingNonStopToken = strippedStandardNumerals
      .trim()
      .split(/\s+/)
      .find((t) => {
        const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
        return norm.length > 0 && !STOP_WORDS.has(norm) && !/^(?:whats|hows|wheres|whos|whens|whys|its|thats)$/.test(norm);
      });
    const leadingNonStopTokenClean = leadingNonStopToken?.replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, '') ?? '';
    const hasLeadingOrphanNumber =
      !hasProductVersion &&
      !cveIdMatch &&
      hasComplianceNumericQuery &&
      !explicitControlId &&
      !articleNumMatch &&
      Boolean(leadingNonStopTokenClean && /^v?\d+(?:\.\d+)?$/i.test(leadingNonStopTokenClean));
    const preRetryHits =
      hasLeadingOrphanNumber ||
      (!cveIdMatch && hasRejectedCoreVersion) ||
      (!cveIdMatch && hasComplianceNumericQuery && !explicitControlId && !articleNumMatch && isAllReleases(cveRetryHits))
        ? []
        : cveRetryHits;
    const cveExactRe = cveIdMatch
      ? new RegExp(`(?<![a-z0-9-])${escapeRe(cveIdMatch[0])}(?!\\d)`, 'i')
      : null;
    const articleExactRe =
      !cveExactRe && !explicitControlId && articleNumMatch
        ? new RegExp(`\\bart(?:icle)?\\.?\\s*${escapeRe(articleNumMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
        : null;
    const controlExactRe =
      !cveExactRe && explicitControlId
        ? new RegExp(
            `${isStigNumericId ? '(?<![0-9.])' : '(?<![a-z0-9.-])'}${escapeRe(explicitControlId)}(?![0-9(]|\\.[a-z0-9])`,
            'i',
          )
        : null;
    const bareIntPrimaryRe =
      isFrameworkBareInt && explicitControlId
        ? new RegExp(`^(?:CIP-)?${escapeRe(explicitControlId)}$`, 'i')
        : null;
    const matchesExplicitControl = (h: SearchDoc) => {
      if (h.type !== 'control') return false;
      if (bareIntPrimaryRe) {
        const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
        const primaryKey = /^CIP-\d{3}-/i.test(ctrlKey) ? ctrlKey.slice(0, 7) : ctrlKey;
        return bareIntPrimaryRe.test(primaryKey);
      }
      if (isFrameworkDottedControl && controlExactRe) {
        const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
        return controlExactRe.test(ctrlKey) || (/^A\./i.test(ctrlKey) && controlExactRe.test(ctrlKey.slice(2)));
      }
      if (controlExactRe) {
        return (
          controlExactRe.test(h.id) ||
          controlExactRe.test(h.title) ||
          controlExactRe.test(h.exact_aliases ?? '') ||
          controlExactRe.test(h.text ?? '')
        );
      }
      return true;
    };
    // When combining a product (versioned or unversioned) with a control ID, regulation article, or compliance framework,
    // retry without the product / product version if strict AND missed the canonical compliance entity or queried product.
    const shouldRetryControlWithoutProductVersion =
      hasMatchedProduct &&
      !cveIdMatch &&
      !hasRejectedCoreVersion &&
      Boolean(explicitControlId) &&
      !preRetryHits.some(matchesExplicitControl) &&
      Boolean(cleanedStrippedProductQuery);
    const controlRetryTokens = cleanedStrippedProductQuery.split(/\s+/);
    const controlRetryQuery = shouldRetryControlWithoutProductVersion
      ? controlRetryTokens
          .filter((t, idx) => {
            const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
            return !isControlPrefixToken(controlRetryTokens, idx) && norm !== 'audit';
          })
          .map((t) => t.replace(attachedControlPrefixRe, '$1'))
          .filter(Boolean)
          .join(' ')
      : '';
    const controlCompTokens = complianceOnlyQuery ? complianceOnlyQuery.split(/\s+/) : [];
    const controlComplianceOnlyQuery =
      shouldRetryControlWithoutProductVersion && complianceOnlyQuery
        ? controlCompTokens
            .filter((t, idx) => {
              const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
              return !isControlPrefixToken(controlCompTokens, idx) && norm !== 'audit';
            })
            .map((t) => t.replace(attachedControlPrefixRe, '$1'))
            .filter(Boolean)
            .join(' ')
        : '';
    const shouldRetryArticleWithoutProduct =
      hasMatchedProduct &&
      !cveIdMatch &&
      !hasRejectedCoreVersion &&
      Boolean(articleNumMatch) &&
      !preRetryHits.some((h) => h.type === 'regulation') &&
      Boolean(complianceOnlyQuery);
    const shouldRetryWithoutProductVersion =
      hasProductVersion &&
      !cveIdMatch &&
      !hasRejectedCoreVersion &&
      !isExplicitControlIdQuery &&
      Boolean(cleanedStrippedProductQuery) &&
      ((hasComplianceKeyword && (preRetryHits.length === 0 || !hasFrameworkOrRegHit(preRetryHits))) ||
        (!hasComplianceKeyword && (preRetryHits.length === 0 || missingMatchedProductHit)));
    const retryBoostDocument = cleanedStrippedProductQuery
      ? makeBoostDocument(cleanedStrippedProductQuery.toLowerCase())
      : boostDocument;
    let hits: SearchDoc[];
    if (shouldRetryControlWithoutProductVersion && controlRetryQuery) {
      const prodCtrlHits = index.search(controlRetryQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: false,
        fuzzy: false,
        combineWith: 'AND',
        boostDocument: retryBoostDocument,
      }) as unknown as SearchDoc[];
      if (prodCtrlHits.some(matchesExplicitControl) || !controlComplianceOnlyQuery) {
        hits = prodCtrlHits;
      } else {
        hits = index.search(controlComplianceOnlyQuery, {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: false,
          fuzzy: false,
          combineWith: 'AND',
          boostDocument: makeBoostDocument(controlComplianceOnlyQuery.toLowerCase()),
        }) as unknown as SearchDoc[];
      }
    } else if (shouldRetryArticleWithoutProduct && complianceOnlyQuery) {
      const artCompTokens = complianceOnlyQuery.split(/\s+/);
      const artQuery =
        artCompTokens
          .filter((t, idx) => {
            const norm = t.toLowerCase().replace(/[^a-z0-9]/g, '');
            return !isControlPrefixToken(artCompTokens, idx) && norm !== 'audit';
          })
          .join(' ') || complianceOnlyQuery;
      hits = index.search(artQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: false,
        fuzzy: false,
        combineWith: 'AND',
        boostDocument: makeBoostDocument(artQuery.toLowerCase()),
      }) as unknown as SearchDoc[];
    } else if (shouldRetryWithoutProductVersion) {
      hits = index.search(cleanedStrippedProductQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        combineWith: 'AND',
        boostDocument: retryBoostDocument,
      }) as unknown as SearchDoc[];
    } else {
      hits = preRetryHits;
    }
    if (
      hasProductVersion &&
      !hasRejectedCoreVersion &&
      !hasComplianceKeyword &&
      !explicitControlId &&
      matchedProductNames.length > 0 &&
      allMatchedVers.size > 0 &&
      (/\b(?:upgrade|upgrading|update|updating|migrate|migrating|install|installing)\b/i.test(qNorm) ||
        allMatchedVers.size >= 2 ||
        stripOuterDelimiters(cleanedStrippedProductQuery.toLowerCase()) === matchedProductNames[0].toLowerCase())
    ) {
      const targetVer = [...allMatchedVers][allMatchedVers.size - 1] ?? '';
      const hasTargetReleaseInTop3 = hits.slice(0, 3).some(
        (h) =>
          String(h.id).startsWith('release:') &&
          matchedProductIds.has(String(h.id).split(':')[1] ?? '') &&
          (String(h.id).split(':')[2] ?? '').toLowerCase() === targetVer,
      );
      if (targetVer && !hasTargetReleaseInTop3) {
        const prodVerQuery = `${matchedProductNames[0]} ${targetVer}`;
        const directProdVerHits = index.search(prodVerQuery, {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: (term) => !/\d/.test(term) && term.length >= 4,
          fuzzy: isFuzzyAllowed,
          combineWith: 'AND',
          boostDocument: makeBoostDocument(prodVerQuery.toLowerCase()),
        }) as unknown as SearchDoc[];
        const targetReleaseHits = directProdVerHits.filter((h) => {
          const sid = String(h.id);
          if (!sid.startsWith('release:')) return false;
          const [, relProd, relVer] = sid.split(':');
          const relVerLower = (relVer ?? '').toLowerCase();
          return (
            matchedProductIds.has(relProd ?? '') &&
            (relVerLower === targetVer || relVerLower.startsWith(`${targetVer}.`))
          );
        });
        if (targetReleaseHits.length > 0) {
          const directIds = new Set(targetReleaseHits.map((h) => h.id));
          const restHits = hits.filter((h) => !directIds.has(h.id));
          const hasExplicitReleaseCue =
            /\b(?:upgrade|upgrading|update|updating|migrate|migrating|install|installing|version|release|ver\.?|v\.?)\b|->|=>|→|\bto\b/i.test(
              qNorm,
            );
          const topIsMatchedProduct =
            restHits[0]?.type === 'product' &&
            String(restHits[0].id).startsWith('product:') &&
            matchedProductIds.has(String(restHits[0].id).slice('product:'.length));
          hits =
            topIsMatchedProduct && !hasExplicitReleaseCue
              ? [restHits[0], ...targetReleaseHits, ...restHits.slice(1)]
              : [...targetReleaseHits, ...restHits];
        }
      }
    }
    // Fallback to OR only for free-text multi-word queries (dropping bare numeric/short tokens) — never for explicit CVE IDs or control numbers.
    // For product + compliance queries (versioned OR unversioned) where AND still omitted canonical framework/regulation cards (because
    // regulation/framework docs don't contain every product name), merge exact compliance matches alongside the matched product.
    const compNorm = stripOuterDelimiters(complianceOnlyQuery.toLowerCase());
    const compNormCore = (() => {
      if (indexedComplianceAliases?.has(compNorm)) return compNorm;
      const descWord =
        '(?:compliance|audit|reqs?\\.?|requirements?|controls?|rules?|safeguards?|sections?|clauses?|frameworks?|standards?|regulations?|directives?|benchmarks?)';
      const leadRe = new RegExp(`^${descWord}\\s+`, 'i');
      const trailRe = new RegExp(`\\s+${descWord}$`, 'i');
      const reduce = (first: RegExp, second: RegExp) => {
        let cur = compNorm;
        while (cur) {
          if (indexedComplianceAliases?.has(cur)) return cur;
          const next = first.test(cur)
            ? cur.replace(first, '').trim()
            : second.test(cur)
              ? cur.replace(second, '').trim()
              : '';
          if (!next || next === cur) break;
          cur = next;
        }
        return cur;
      };
      const leadFirst = reduce(leadRe, trailRe);
      if (leadFirst && indexedComplianceAliases?.has(leadFirst)) return leadFirst;
      const trailFirst = reduce(trailRe, leadRe);
      if (trailFirst && indexedComplianceAliases?.has(trailFirst)) return trailFirst;
      return leadFirst || trailFirst || compNorm;
    })();
    const hasExactComplianceHit = (list: SearchDoc[]) =>
      list.some(
        (h) =>
          (h.type === 'framework' || h.type === 'regulation') &&
          String(h.exact_aliases ?? '')
            .split('|')
            .some((a) => {
              const al = a.trim().toLowerCase();
              const alNoStops = al
                .replace(/\b(?:for|of|the|and|in|on|to|with)\b/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
              return (
                al === compNorm ||
                alNoStops === compNorm ||
                (Boolean(compNormCore) && (al === compNormCore || alNoStops === compNormCore))
              );
            }),
      );
    const hasCompDescriptorReduced = Boolean(compNormCore && compNormCore !== compNorm);
    const isTrailingAuditControlQuery =
      !hasMatchedProduct && /\s+audit$/i.test(compNorm) && hits[0]?.type === 'control';
    const needsComplianceMerge =
      hasComplianceKeyword &&
      !hasRejectedCoreVersion &&
      !isExplicitControlIdQuery &&
      Boolean(complianceOnlyQuery) &&
      (hasMatchedProduct
        ? !hasFrameworkOrRegHit(hits) ||
          (Boolean(
            (compNorm && indexedComplianceAliases?.has(compNorm)) ||
              (compNormCore && indexedComplianceAliases?.has(compNormCore)),
          ) &&
            !hasExactComplianceHit(hits.slice(0, 1)))
        : hasCompDescriptorReduced &&
          (!hasFrameworkOrRegHit(hits) ||
            (Boolean(indexedComplianceAliases?.has(compNormCore)) && !hasExactComplianceHit(hits.slice(0, 1)))));
    let rawFinalHits: SearchDoc[];
    if (hits.length > 0 && !needsComplianceMerge) {
      rawFinalHits = hits;
    } else if (needsComplianceMerge && complianceOnlyQuery) {
      const compBoostDocument = makeBoostDocument(compNormCore || compNorm);
      let compAndHits = index.search(complianceOnlyQuery, {
        boost: { title: 4, aliases: 5, tags: 2, text: 1 },
        prefix: (term) => !/\d/.test(term) && term.length >= 4,
        fuzzy: isFuzzyAllowed,
        combineWith: 'AND',
        boostDocument: compBoostDocument,
      }) as unknown as SearchDoc[];
      if (
        hasCompDescriptorReduced &&
        ((indexedComplianceAliases?.has(compNormCore) && !hasExactComplianceHit(compAndHits)) ||
          !hasFrameworkOrRegHit(compAndHits))
      ) {
        compAndHits = index.search(compNormCore, {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: (term) => !/\d/.test(term) && term.length >= 4,
          fuzzy: isFuzzyAllowed,
          combineWith: 'AND',
          boostDocument: compBoostDocument,
        }) as unknown as SearchDoc[];
      }
      const compExactCtrlMatches = compAndHits.filter((h) => {
        if (h.type !== 'control') return false;
        const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
        return new RegExp(`(?<![a-z0-9.-])${escapeRe(ctrlKey)}(?![a-z0-9]|\\.[a-z0-9])`, 'i').test(complianceOnlyQuery);
      });
      const fwRegMatches = [
        ...compAndHits.filter((h) => h.type === 'regulation' || h.type === 'framework'),
        ...compExactCtrlMatches,
      ];
      const compNormWords = compNorm.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
      const titleMatchesComp = (h: SearchDoc) => {
        const hay = `${h.id ?? ''} ${h.title ?? ''} ${h.exact_aliases ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
        return compNormWords.length > 0 && compNormWords.every((w) => new RegExp(`\\b${escapeRe(w)}\\b`).test(hay));
      };
      const exactTermResMatches = compAndHits.filter(
        (h) => (h.type === 'term' || h.type === 'resource') && titleMatchesComp(h),
      );
      const baseIsEmpty = hits.length === 0 || isAllReleases(hits);
      const termResMatches =
        exactTermResMatches.length > 0
          ? exactTermResMatches
          : baseIsEmpty
            ? compAndHits.filter((h) => h.type === 'term' || h.type === 'resource')
            : [];
      const compMatches =
        fwRegMatches.length > 0
          ? fwRegMatches
          : termResMatches.length > 0
            ? termResMatches
            : baseIsEmpty
              ? compAndHits.filter((h) => h.type === 'feature')
              : [];
      if (compMatches.length > 0) {
        const baseHits = isAllReleases(hits) ? [] : hits;
        const compIds = new Set(compMatches.map((h) => h.id));
        const filteredBaseHits = baseHits.filter((h) => !compIds.has(h.id));
        const seen = new Set([...compIds, ...filteredBaseHits.map((h) => h.id)]);
        const extraProducts: SearchDoc[] = [];
        if (filteredBaseHits.length === 0 && matchedProductNames.length > 0) {
          const prodHits = index.search(matchedProductNames[0], {
            boost: { title: 4, aliases: 5, tags: 2, text: 1 },
            prefix: false,
            fuzzy: false,
            combineWith: 'AND',
            boostDocument: makeBoostDocument(matchedProductNames[0].toLowerCase()),
          }) as unknown as SearchDoc[];
          for (const ph of prodHits) {
            if (
              ph.type === 'product' &&
              String(ph.id).startsWith('product:') &&
              matchedProductIds.has(String(ph.id).slice('product:'.length)) &&
              !seen.has(ph.id)
            ) {
              extraProducts.push(ph);
              seen.add(ph.id);
            }
          }
        }
        rawFinalHits =
          isTrailingAuditControlQuery && filteredBaseHits.length > 0
            ? [filteredBaseHits[0], ...compMatches, ...extraProducts, ...filteredBaseHits.slice(1)]
            : [...compMatches, ...extraProducts, ...filteredBaseHits];
      } else if (allowOrFallback && cleanedStrippedOrQuery) {
        rawFinalHits = index.search(cleanedStrippedOrQuery, {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: (term) => !/\d/.test(term) && term.length >= 4,
          fuzzy: isFuzzyAllowed,
          boostDocument: retryBoostDocument,
        }) as unknown as SearchDoc[];
      } else {
        rawFinalHits = hits;
      }
    } else if (
      allowOrFallback &&
      (hasProductVersion && hasComplianceKeyword ? cleanedStrippedOrQuery : orFallbackQuery)
    ) {
      rawFinalHits = index.search(
        hasProductVersion && hasComplianceKeyword ? cleanedStrippedOrQuery : orFallbackQuery,
        {
          boost: { title: 4, aliases: 5, tags: 2, text: 1 },
          prefix: (term) => !/\d/.test(term) && term.length >= 4,
          fuzzy: isFuzzyAllowed,
          boostDocument: hasProductVersion && hasComplianceKeyword ? retryBoostDocument : boostDocument,
        },
      ) as unknown as SearchDoc[];
    } else {
      rawFinalHits = hits;
    }
    if (hasRejectedCoreVersion) {
      rawFinalHits = [];
    }
    const exactIdRe = cveExactRe ?? controlExactRe ?? articleExactRe;
    const idFilteredHits = exactIdRe
      ? rawFinalHits.filter((h) => {
          if (bareIntPrimaryRe) {
            if (h.type !== 'control') return false;
            const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
            const primaryKey = /^CIP-\d{3}-/i.test(ctrlKey) ? ctrlKey.slice(0, 7) : ctrlKey;
            return bareIntPrimaryRe.test(primaryKey);
          }
          if (isFrameworkDottedControl && controlExactRe) {
            if (h.type !== 'control') return false;
            const ctrlKey = String(h.id).slice(String(h.id).lastIndexOf(':') + 1);
            return controlExactRe.test(ctrlKey) || (/^A\./i.test(ctrlKey) && controlExactRe.test(ctrlKey.slice(2)));
          }
          return (
            exactIdRe.test(h.id) ||
            exactIdRe.test(h.title) ||
            exactIdRe.test(h.exact_aliases ?? '') ||
            exactIdRe.test(h.citations ?? '') ||
            exactIdRe.test(h.text ?? '')
          );
        })
      : rawFinalHits;
    const revExactRe =
      !cveExactRe && revNumMatch
        ? new RegExp(`\\brev(?:ision)?\\.?\\s*${escapeRe(revNumMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
        : null;
    const editionExactRe = !cveExactRe
      ? isoYearEditionMatch
        ? new RegExp(`27001[:\\s-]+${escapeRe(isoYearEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
        : nisEditionMatch
          ? new RegExp(`\\bnis[\\s-]*${escapeRe(nisEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
          : socEditionMatch
            ? new RegExp(`\\bsoc[\\s-]*${escapeRe(socEditionMatch[1])}(?![0-9]|\\.[a-z0-9])`, 'i')
            : vEditionMatch
              ? new RegExp(
                  `\\b${escapeRe(vEditionMatch[1]).replace(/[\s-]+/g, '[\\s-]+')}[\\s-]+\\(?v${escapeRe(vEditionMatch[2])}\\)?(?![0-9]|\\.[a-z0-9])`,
                  'i',
                )
              : euCitationMatch
                ? new RegExp(
                    `\\b${escapeRe(euCitationMatch[1])}\\s*\\(eu\\)?\\s*${escapeRe(euCitationMatch[2])}\\/${escapeRe(euCitationMatch[3])}(?![0-9])`,
                    'i',
                  )
                : null
      : null;
    const revFilteredHits = revExactRe
      ? idFilteredHits.filter(
          (h) =>
            revExactRe.test(h.id) ||
            revExactRe.test(h.title) ||
            revExactRe.test(h.exact_aliases ?? '') ||
            revExactRe.test(h.text ?? ''),
        )
      : idFilteredHits;
    const editionFilteredHits = editionExactRe
      ? revFilteredHits.filter(
          (h) =>
            editionExactRe.test(h.id) ||
            editionExactRe.test(h.title) ||
            editionExactRe.test(h.exact_aliases ?? '') ||
            editionExactRe.test(h.text ?? ''),
        )
      : revFilteredHits;
    const finalHits = strippedControlPrefix
      ? editionFilteredHits.filter((h) => h.type === 'control' || (isHipaaCfrId && h.type === 'regulation'))
      : editionFilteredHits;
    const stackAllowedHits =
      excludedProducts.size === 0
        ? finalHits
        : finalHits.filter((h) => {
            const sid = String(h.id);
            if (sid.startsWith('product:')) {
              return !excludedProducts.has(sid.slice('product:'.length));
            }
            if (sid.startsWith('release:')) {
              const prodId = sid.split(':')[1] ?? '';
              return !prodId || !excludedProducts.has(prodId);
            }
            if (sid.startsWith('feature:')) {
              const prodId = sid.slice('feature:'.length).split('/')[0] ?? '';
              return !prodId || !excludedProducts.has(prodId);
            }
            const docProds = String(h.products ?? '').split(',').filter(Boolean);
            if (h.type === 'capability' || h.type === 'question') {
              return docProds.length === 0 || docProds.some((pid) => !excludedProducts.has(pid));
            }
            if (h.type === 'demo') {
              const demoKey = sid.slice('demo:'.length);
              const capMap = docProds.length > 0 ? new Map([[demoKey, docProds]]) : new Map<string, string[]>();
              return isDemoAllowedForStack(
                {
                  title: h.title,
                  capabilities: docProds.length > 0 ? [demoKey] : [],
                  environment: { needs: h.env_needs ?? '' },
                },
                capMap,
                excludedProducts,
                stackProducts,
              );
            }
            if (h.type === 'lab') {
              const labKey = sid.slice('lab:'.length);
              const labMap = docProds.length > 0 ? new Map([[labKey, docProds]]) : new Map<string, string[]>();
              return isLabAllowedForStack(
                { key: labKey, title: h.title, url: h.official_url, summary: h.text },
                labMap,
                excludedProducts,
                stackProducts,
              );
            }
            if (h.type === 'resource') {
              return isResourceAllowedForStack(
                {
                  title: h.title,
                  url: h.official_url,
                  products: docProds,
                  addon_only: Boolean(h.addon_only),
                },
                excludedProducts,
                stackProducts,
                filters.stackMode,
                filters.excludedProducts,
              );
            }
            return true;
          });
    const typeFilteredBeforeStack = finalHits.filter((h) => selectedTypes.has(h.type));
    const typeFilteredResults = stackAllowedHits.filter((h) => selectedTypes.has(h.type));
    return {
      results: typeFilteredResults,
      unfilteredCount: stackAllowedHits.length,
      totalBeforeStackCount: finalHits.length,
      hiddenByStackCount: finalHits.length - stackAllowedHits.length,
      typeBeforeStackCount: typeFilteredBeforeStack.length,
      hiddenInSelectedTypesCount: typeFilteredBeforeStack.length - typeFilteredResults.length,
      hasExplicitControlIntent: hasControlIntent,
      hasProseHyphenOnly,
      qMatchNorm,
    };
  }, [index, productVersionRe, productVersionDecimalConjRe, productVersionConjRe, leadingProductVersionRe, productNameRe, indexedComplianceRe, indexedComplianceAliases, productAliasToId, coreProductNames, indexedProductVersions, queryParam, filters.segment, filters.stackMode, filters.excludedProducts, excludedProducts, stackProducts, selectedTypes]);

  const toggleType = (t: string) => {
    const next = new Set(selectedTypes);
    if (next.has(t)) next.delete(t);
    else next.add(t);
    const qs = new URLSearchParams(searchParams);
    if (next.size === 0 || next.size === ALL_TYPES.length) qs.delete('type');
    else qs.set('type', [...next].join(','));
    setSearchParams(qs, { replace: true });
  };

  const runSearch = (val: string) => {
    const qs = new URLSearchParams(searchParams);
    if (val.trim()) qs.set('q', val.trim());
    else qs.delete('q');
    setSearchParams(qs, { replace: true });
  };

  const productsGroup = results.filter((r) => r.type === 'product');
  const controlsGroup = results.filter((r) => r.type === 'framework' || r.type === 'regulation' || r.type === 'control');
  const questionsGroup = results.filter((r) => r.type === 'question');
  const capsGroup = results.filter((r) => r.type === 'capability' || r.type === 'feature');
  const demosGroup = results.filter((r) => r.type === 'demo' || r.type === 'lab');
  const newsGroup = results.filter((r) => r.type === 'news' || r.type === 'cve');
  const otherGroup = results.filter((r) => ['track', 'topic', 'term', 'resource'].includes(r.type));
  const cveQueryId = queryParam.trim().match(/\bCVE-\d{4}-\d{4,}\b/i)?.[0]?.toUpperCase();
  const untrackedCveId = totalBeforeStackCount === 0 ? cveQueryId : undefined;
  const hiddenByTypeFilter = unfilteredCount > 0 && results.length === 0;
  const hiddenAllByStack = unfilteredCount === 0 && hiddenByStackCount > 0;
  const resetTypeFilter = () => {
    const qs = new URLSearchParams(searchParams);
    qs.delete('type');
    setSearchParams(qs, { replace: true });
  };
  const hasExactProductMatch = productsGroup.some((p) =>
    isExactProductMatch(p.id, p.title, qMatchNorm, p.exact_aliases),
  );
  const topControl = controlsGroup[0];
  const bestControl =
    !hasExactProductMatch &&
    !hasProseHyphenOnly &&
    topControl &&
    topControl.id === results[0]?.id &&
    topControl.score >= 15 &&
    (topControl.type !== 'control' || hasExplicitControlIntent)
      ? topControl
      : undefined;
  const listControlsGroup = bestControl ? controlsGroup.filter((r) => r.id !== bestControl.id) : controlsGroup;

  const snippet = (txt: string, max = 220) => (txt.length > max ? `${txt.slice(0, max).trim()}…` : txt);

  const orderedSectionKeys = [
    { key: 'products', score: productsGroup[0]?.score ?? -1 },
    { key: 'controls', score: listControlsGroup[0]?.score ?? -1 },
    { key: 'news', score: newsGroup[0]?.score ?? -1 },
    { key: 'questions', score: questionsGroup[0]?.score ?? -1 },
    { key: 'caps', score: capsGroup[0]?.score ?? -1 },
    { key: 'demos', score: demosGroup[0]?.score ?? -1 },
    { key: 'other', score: otherGroup[0]?.score ?? -1 },
  ]
    .filter((s) => s.score >= 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.key);

  return (
    <>
      <PageSection className="spk-page-header">
        <div className="spk-container">
          <Stack hasGutter>
            <StackItem>
              <Title headingLevel="h1" size="2xl">
                {strings.search.title}
              </Title>
            </StackItem>
            <StackItem>
              <div className="spk-hero-search">
                <SearchInput
                  aria-label={strings.search.label}
                  placeholder={strings.search.placeholder}
                  value={inputVal}
                  onChange={(_e, val) => setInputVal(val)}
                  onClear={() => {
                    setInputVal('');
                    runSearch('');
                  }}
                  onSearch={(_e, val) => runSearch(val)}
                />
              </div>
            </StackItem>
          </Stack>
        </div>
      </PageSection>

      <PageSection className="spk-page-canvas">
        <div className="spk-container">
          <Stack hasGutter>

        {error && (
          <StackItem>
            <Alert component="div" isInline variant="danger" title={strings.errorTitle}>
              {error}
            </Alert>
          </StackItem>
        )}

        <StackItem>
          <Sidebar hasGutter>
            <SidebarPanel>
              <Stack hasGutter>
                <StackItem>
                  <Title headingLevel="h2" size="md">
                    {strings.search.typeFilterLabel}
                  </Title>
                  {ALL_TYPES.map((t) => (
                    <Checkbox
                      key={t}
                      id={`filter-type-${t}`}
                      label={strings.search.typeLabels[t]}
                      isChecked={selectedTypes.has(t)}
                      onChange={() => toggleType(t)}
                    />
                  ))}
                </StackItem>
                {catalog && (
                  <StackItem>
                    <Title headingLevel="h2" size="md">
                      {strings.search.segmentFilterLabel}
                    </Title>
                    <Radio
                      id="search-seg-all"
                      name="search-seg"
                      label={strings.search.allSegments}
                      isChecked={!isEffectiveSegment(filters.segment)}
                      onChange={() => setSegment('')}
                    />
                    {catalog.segments
                      .filter((s) => s.id !== 'cross-industry')
                      .map((s) => (
                        <Radio
                          key={s.id}
                          id={`search-seg-${s.id}`}
                          name="search-seg"
                          label={s.name}
                          isChecked={filters.segment === s.id}
                          onChange={() => setSegment(s.id)}
                        />
                      ))}
                  </StackItem>
                )}
              </Stack>
            </SidebarPanel>

            <SidebarContent>
              {error ? null : !index ? (
                <Spinner aria-label={strings.loading} />
              ) : !queryParam.trim() ? (
                <Content>
                  <p>{strings.search.placeholder}</p>
                </Content>
              ) : results.length === 0 ? (
                <EmptyState titleText={strings.search.emptyTitle} headingLevel="h2">
                  <EmptyStateBody>
                    {hiddenInSelectedTypesCount > 0 && hiddenAllByStack
                      ? strings.search.stackFilteredOutBody(hiddenInSelectedTypesCount)
                      : hiddenByTypeFilter
                        ? strings.search.filteredOutBody(unfilteredCount)
                        : hiddenAllByStack
                          ? strings.search.stackFilteredOutBody(hiddenByStackCount)
                          : untrackedCveId
                            ? strings.search.untrackedCveBody(untrackedCveId)
                            : strings.search.emptyBody}
                  </EmptyStateBody>
                  <EmptyStateFooter>
                    <EmptyStateActions>
                      {hiddenByTypeFilter && (
                        <Button variant="primary" onClick={resetTypeFilter}>
                          {strings.search.showAllTypes}
                        </Button>
                      )}
                      {(hiddenAllByStack || (hiddenByTypeFilter && hiddenInSelectedTypesCount > 0)) && (
                        <Button
                          variant={hiddenAllByStack ? 'primary' : 'secondary'}
                          onClick={() => setStackAll()}
                        >
                          {strings.common.showAllProducts}
                        </Button>
                      )}
                      {untrackedCveId && (
                        <Button
                          variant="primary"
                          component="a"
                          href={`https://access.redhat.com/security/cve/${untrackedCveId.toLowerCase()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {strings.search.checkCveDatabase} <ExternalLinkAltIcon />
                        </Button>
                      )}
                      <Button
                        variant={hiddenByTypeFilter || hiddenAllByStack || untrackedCveId ? 'secondary' : 'primary'}
                        component={(props) => <Link {...props} to={buildHref('/contribute')} />}
                      >
                        {strings.trackPage.contributeLink}
                      </Button>
                    </EmptyStateActions>
                  </EmptyStateFooter>
                </EmptyState>
              ) : (
                <Stack hasGutter>
                  {hiddenInSelectedTypesCount > 0 && (
                    <StackItem>
                      <Alert
                        component="div"
                        isInline
                        variant="info"
                        title={`${strings.trackPage.customerStack.showingPrefix} ${results.length} ${strings.trackPage.customerStack.ofLabel} ${typeBeforeStackCount}`}
                      >
                        <Button variant="link" isInline onClick={() => setStackAll()}>
                          {strings.common.showAllProducts}
                        </Button>
                      </Alert>
                    </StackItem>
                  )}
                  {bestControl && (
                    <StackItem>
                      <Card>
                        <CardTitle>
                          <Label color="blue" isCompact>
                            {strings.search.bestControlMatch}
                          </Label>{' '}
                          <Link to={buildHref(bestControl.route)}>{bestControl.title}</Link>
                        </CardTitle>
                        <CardBody>{snippet(bestControl.text, bestControl.type === 'framework' ? 420 : 220)}</CardBody>
                        {bestControl.official_url && (
                          <CardFooter>
                            <a href={bestControl.official_url} target="_blank" rel="noopener noreferrer">
                              {strings.search.officialDocs} <ExternalLinkAltIcon />
                            </a>
                          </CardFooter>
                        )}
                      </Card>
                    </StackItem>
                  )}

                  {orderedSectionKeys.map((secKey) => {
                    if (secKey === 'products') {
                      return (
                        <StackItem key="products">
                          <Title headingLevel="h2" size="lg">
                            {strings.nav.portfolio}
                          </Title>
                          <Gallery hasGutter minWidths={{ default: '100%', sm: '260px' }}>
                            {productsGroup.map((r) => (
                              <GalleryItem key={r.id}>
                                <Card isCompact isFullHeight className="spk-hero-card">
                                  <CardTitle>
                                    <Link to={buildHref(r.route)}>{r.title}</Link>
                                  </CardTitle>
                                  <CardBody>{snippet(r.text)}</CardBody>
                                  {r.official_url && (
                                    <CardFooter>
                                      <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                        {strings.search.officialDocs} <ExternalLinkAltIcon />
                                      </a>
                                    </CardFooter>
                                  )}
                                </Card>
                              </GalleryItem>
                            ))}
                          </Gallery>
                        </StackItem>
                      );
                    }
                    if (secKey === 'controls') {
                      return (
                        <StackItem key="controls">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.controls}
                          </Title>
                          <DataList aria-label={strings.search.groups.controls} isCompact>
                            {listControlsGroup.map((r) => (
                              <DataListItem key={r.id}>
                                <DataListItemRow>
                                  <DataListItemCells
                                    dataListCells={[
                                      <DataListCell key="main">
                                        <Link to={buildHref(r.route)}>
                                          <strong>{r.title}</strong>
                                        </Link>
                                        <div>{snippet(r.text, r.type === 'framework' ? 420 : 220)}</div>
                                      </DataListCell>,
                                      <DataListCell key="url" isFilled={false}>
                                        {r.official_url && (
                                          <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                            {strings.search.officialDocs} <ExternalLinkAltIcon />
                                          </a>
                                        )}
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    if (secKey === 'news') {
                      return (
                        <StackItem key="news">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.news}
                          </Title>
                          <DataList aria-label={strings.search.groups.news} isCompact>
                            {newsGroup.map((r) => (
                              <DataListItem key={r.id}>
                                <DataListItemRow>
                                  <DataListItemCells
                                    dataListCells={[
                                      <DataListCell key="main">
                                        <Link to={buildHref(r.route)}>
                                          <strong>{r.title}</strong>
                                        </Link>{' '}
                                        <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                          · {strings.search.typeLabels[r.type as keyof typeof strings.search.typeLabels] ?? r.type}
                                        </span>
                                        <div className="spk-prose">{snippet(r.text)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    if (secKey === 'questions') {
                      return (
                        <StackItem key="questions">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.questions}
                          </Title>
                          <DataList aria-label={strings.search.groups.questions} isCompact>
                            {questionsGroup.map((r) => (
                              <DataListItem key={r.id}>
                                <DataListItemRow>
                                  <DataListItemCells
                                    dataListCells={[
                                      <DataListCell key="main">
                                        <Link to={buildHref(r.route)}>
                                          <strong>{r.title}</strong>
                                        </Link>
                                        <div>{snippet(r.text, r.type === 'framework' ? 420 : 220)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    if (secKey === 'caps') {
                      return (
                        <StackItem key="caps">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.capabilities}
                          </Title>
                          <Gallery hasGutter minWidths={{ default: '100%', sm: '240px' }}>
                            {capsGroup.map((r) => (
                              <GalleryItem key={r.id}>
                                <Card isCompact isFullHeight>
                                  <CardTitle>
                                    <Link to={buildHref(r.route)}>{r.title}</Link>
                                  </CardTitle>
                                  <CardBody>{snippet(r.text)}</CardBody>
                                  {r.official_url && (
                                    <CardFooter>
                                      <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                        {strings.search.officialDocs} <ExternalLinkAltIcon />
                                      </a>
                                    </CardFooter>
                                  )}
                                </Card>
                              </GalleryItem>
                            ))}
                          </Gallery>
                        </StackItem>
                      );
                    }
                    if (secKey === 'demos') {
                      return (
                        <StackItem key="demos">
                          <Title headingLevel="h2" size="lg">
                            {strings.search.groups.demos}
                          </Title>
                          <DataList aria-label={strings.search.groups.demos} isCompact>
                            {demosGroup.map((r) => (
                              <DataListItem key={r.id}>
                                <DataListItemRow>
                                  <DataListItemCells
                                    dataListCells={[
                                      <DataListCell key="main">
                                        <Link to={buildHref(r.route)}>
                                          <strong>{r.title}</strong>
                                        </Link>
                                        <div>{snippet(r.text, r.type === 'framework' ? 420 : 220)}</div>
                                      </DataListCell>,
                                    ]}
                                  />
                                </DataListItemRow>
                              </DataListItem>
                            ))}
                          </DataList>
                        </StackItem>
                      );
                    }
                    return (
                      <StackItem key="other">
                        <Title headingLevel="h2" size="lg">
                          {strings.search.groups.other}
                        </Title>
                        <Flex direction={{ default: 'column' }} spaceItems={{ default: 'spaceItemsSm' }}>
                          {otherGroup.map((r) => (
                            <FlexItem key={r.id}>
                              <Link to={buildHref(r.route)}>
                                <strong>{r.title}</strong>
                              </Link>{' '}
                              <span style={{ fontSize: 'var(--pf-t--global--font--size--xs)', color: 'var(--pf-t--global--text--color--subtle)' }}>
                                · {strings.search.typeLabels[r.type as keyof typeof strings.search.typeLabels] ?? r.type}
                              </span>
                              {r.official_url && (
                                <>
                                  {' '}
                                  (
                                  <a href={r.official_url} target="_blank" rel="noopener noreferrer">
                                    {strings.search.officialDocs}
                                  </a>
                                  )
                                </>
                              )}
                            </FlexItem>
                          ))}
                        </Flex>
                      </StackItem>
                    );
                  })}
                </Stack>
              )}
            </SidebarContent>
          </Sidebar>
        </StackItem>
          </Stack>
        </div>
      </PageSection>
    </>
  );
}
