import {
  Alert,
  EmptyState,
  EmptyStateBody,
  Masthead,
  MastheadBrand,
  MastheadContent,
  MastheadLogo,
  MastheadMain,
  Nav,
  NavItem,
  NavList,
  Page,
  PageSection,
  SearchInput,
  SkipToContent,
  Spinner,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from '@patternfly/react-core';
import { useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { AppProvider, useApp } from './lib/context';
import { TrackPage } from './pages/TrackPage';
import { TracksPage } from './pages/TracksPage';
import { strings } from './strings';

const mainId = 'main-content';

const navItems = [
  { path: '/', label: strings.nav.today },
  { path: '/tracks', label: strings.nav.tracks },
  { path: '/frameworks', label: strings.nav.frameworks },
  { path: '/glossary', label: strings.nav.glossary },
  { path: '/contribute', label: strings.nav.contribute },
] as const;

function isNavItemActive(itemPath: string, currentPath: string): boolean {
  if (itemPath === '/') return currentPath === '/';
  if (itemPath === '/tracks') return currentPath === '/tracks' || currentPath.startsWith('/track/') || currentPath.startsWith('/prep/');
  if (itemPath === '/frameworks') return currentPath === '/frameworks' || currentPath.startsWith('/framework/') || currentPath.startsWith('/control/') || currentPath.startsWith('/regulation/');
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

function AppMasthead() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { buildHref } = useApp();
  const [query, setQuery] = useState('');

  return (
    <Masthead className="pf-v6-theme-dark">
      <MastheadMain>
        <MastheadBrand>
          <MastheadLogo component="a" href={`#${buildHref('/')}`}>
            {strings.appName}
          </MastheadLogo>
        </MastheadBrand>
      </MastheadMain>
      <MastheadContent>
        <Toolbar isFullHeight isStatic>
          <ToolbarContent>
            <ToolbarItem>
              <Nav variant="horizontal" aria-label={strings.nav.label}>
                <NavList>
                  {navItems.map((item) => (
                    <NavItem
                      key={item.path}
                      itemId={item.path}
                      to={`#${buildHref(item.path)}`}
                      isActive={isNavItemActive(item.path, pathname)}
                    >
                      {item.label}
                    </NavItem>
                  ))}
                </NavList>
              </Nav>
            </ToolbarItem>
            <ToolbarItem align={{ default: 'alignEnd' }}>
              <SearchInput
                aria-label={strings.search.label}
                placeholder={strings.search.placeholder}
                value={query}
                onChange={(_event, value) => setQuery(value)}
                onClear={() => setQuery('')}
                onSearch={(_event, value) => {
                  const trimmed = value.trim();
                  if (trimmed) {
                    navigate(buildHref('/search', { q: trimmed }));
                  }
                }}
              />
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
      </MastheadContent>
    </Masthead>
  );
}

function PlaceholderScreen({ title }: { title: string }) {
  return (
    <PageSection>
      <Title headingLevel="h1">{title}</Title>
    </PageSection>
  );
}

function AppShell() {
  const { loading, error, schemaMismatch } = useApp();

  return (
    <Page
      masthead={<AppMasthead />}
      mainContainerId={mainId}
      skipToContent={
        <SkipToContent
          href={`#${mainId}`}
          onClick={(event) => {
            event.preventDefault();
            document.getElementById(mainId)?.focus();
          }}
        >
          {strings.skipToContent}
        </SkipToContent>
      }
    >
      {loading ? (
        <PageSection>
          <Spinner aria-label={strings.loading} />
        </PageSection>
      ) : schemaMismatch ? (
        <PageSection>
          <EmptyState titleText={strings.schemaMismatchTitle} headingLevel="h1">
            <EmptyStateBody>{strings.schemaMismatchBody}</EmptyStateBody>
          </EmptyState>
        </PageSection>
      ) : error ? (
        <PageSection>
          <Alert isInline variant="danger" title={strings.errorTitle}>
            {error}
          </Alert>
        </PageSection>
      ) : (
        <Routes>
          <Route path="/" element={<PlaceholderScreen title={strings.nav.today} />} />
          <Route path="/tracks" element={<TracksPage />} />
          <Route path="/track/:trackId" element={<TrackPage />} />
          <Route path="/prep/:trackId" element={<PlaceholderScreen title={strings.prepSheet.heading} />} />
          <Route path="/search" element={<PlaceholderScreen title={strings.search.title} />} />
          <Route path="/frameworks" element={<PlaceholderScreen title={strings.nav.frameworks} />} />
          <Route path="/glossary" element={<PlaceholderScreen title={strings.nav.glossary} />} />
          <Route path="/contribute" element={<PlaceholderScreen title={strings.nav.contribute} />} />
          <Route path="*" element={<PlaceholderScreen title={strings.notFound} />} />
        </Routes>
      )}
    </Page>
  );
}

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
