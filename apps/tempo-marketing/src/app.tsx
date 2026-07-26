import type { TempoRoutePath } from '@domain/tempo';
import { SiteHeader } from './components/site-header.js';
import { ContactPage } from './pages/contact-page.js';
import { HomePage } from './pages/home-page.js';
import { NotFoundPage } from './pages/not-found-page.js';
import { PricingPage } from './pages/pricing-page.js';
import { ProductsPage } from './pages/products-page.js';
import { AppLink, RouterProvider, useCurrentPath } from './routing.js';
import type { JSX } from 'react';

const pages: Record<TempoRoutePath, () => JSX.Element> = {
  '/': HomePage,
  '/products': ProductsPage,
  '/pricing': PricingPage,
  '/contact': ContactPage
};

function TempoSite() {
  const path = useCurrentPath();
  const Page = pages[path as TempoRoutePath];

  return (
    <div className="site-shell">
      <SiteHeader currentPath={path} />
      <main>{Page ? <Page /> : <NotFoundPage />}</main>
      <footer className="site-footer">
        <AppLink className="footer-brand" to="/" aria-label="Tempo home">
          Tempo
        </AppLink>
        <p>Make room for the work that matters.</p>
        <small>© 2026 Tempo Labs</small>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <RouterProvider>
      <TempoSite />
    </RouterProvider>
  );
}
