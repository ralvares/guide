import {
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
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from '@patternfly/react-core';
import { useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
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
  if (itemPath === '/') {
    return currentPath === '/';
  }
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

function AppMasthead() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  return (
    <Masthead className="pf-v6-theme-dark">
      <MastheadMain>
        <MastheadBrand>
          <MastheadLogo component="a" href="#/">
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
                      to={`#${item.path}`}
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
                    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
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

export function App() {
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
      <Routes>
        {navItems.map((item) => (
          <Route key={item.path} path={item.path} element={<PlaceholderScreen title={item.label} />} />
        ))}
        <Route path="/search" element={<PlaceholderScreen title={strings.search.title} />} />
        <Route path="*" element={<PlaceholderScreen title={strings.notFound} />} />
      </Routes>
    </Page>
  );
}
