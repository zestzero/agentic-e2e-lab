import { tempoLocators, tempoRoutes } from '@domain/tempo';
import { AppLink } from '../routing.js';

interface SiteHeaderProps {
  currentPath: string;
}

export function SiteHeader({ currentPath }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <AppLink className="brand" to="/" aria-label="Tempo home">
        <span aria-hidden="true">T</span>
        Tempo
      </AppLink>
      <nav aria-label="Main navigation" data-testid={tempoLocators.navigation.testId}>
        {tempoRoutes.map((route) => (
          <AppLink
            aria-current={currentPath === route.path ? 'page' : undefined}
            data-testid={`${tempoLocators.navigation.linkTestIdPrefix}-${route.id}`}
            key={route.id}
            to={route.path}
          >
            {route.label}
          </AppLink>
        ))}
      </nav>
      <AppLink className="header-cta" to="/contact">
        Book a demo
      </AppLink>
    </header>
  );
}
