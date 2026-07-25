import { tempoLocators } from '@domain/tempo';
import { AppLink } from '../routing.js';

export function NotFoundPage() {
  return (
    <section className="not-found page-section" data-testid={tempoLocators.notFound.testId}>
      <div className="not-found-mark" aria-hidden="true">
        404
      </div>
      <p className="eyebrow">A small detour</p>
      <h1>Page not found</h1>
      <p>The page you’re looking for isn’t part of this week’s plan.</p>
      <AppLink className="primary-button" to="/">
        Back to home
      </AppLink>
    </section>
  );
}
