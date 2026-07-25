import { tempoLocators } from '@domain/tempo';
import { AppLink } from '../routing.js';

export function HomePage() {
  return (
    <>
      <section className="hero page-section">
        <div className="hero-copy">
          <p className="eyebrow">A calmer way to work</p>
          <h1>Make time for meaningful work.</h1>
          <p className="hero-intro">
            Tempo brings planning, focus, and reflection into one simple rhythm—so your week feels intentional from
            Monday to Friday.
          </p>
          <div className="hero-actions">
            <AppLink className="primary-button" data-testid={tempoLocators.homeCta.testId} to="/products">
              Explore products <span aria-hidden="true">→</span>
            </AppLink>
            <AppLink className="text-link" to="/pricing">
              See pricing
            </AppLink>
          </div>
          <div className="social-proof" aria-label="Customer rating">
            <span aria-hidden="true">★★★★★</span>
            <p>Loved by more than 2,400 thoughtful teams.</p>
          </div>
        </div>
        <div className="hero-illustration" aria-label="A weekly Tempo plan">
          <div className="week-card">
            <div className="week-card-head">
              <span>This week</span>
              <strong>12–16 Aug</strong>
            </div>
            <div className="day-row">
              <span>Mon</span>
              <i className="task apricot">Plan launch</i>
            </div>
            <div className="day-row">
              <span>Tue</span>
              <i className="task cream">Focus block</i>
            </div>
            <div className="day-row">
              <span>Wed</span>
              <i className="task coral">Team review</i>
            </div>
            <div className="day-row">
              <span>Thu</span>
              <i className="task cream">Deep work</i>
            </div>
          </div>
          <div className="floating-note">
            <span aria-hidden="true">✓</span>
            84% of the week protected
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Teams using Tempo">
        <p>Creating better weeks at</p>
        <div>
          <strong>Northstar</strong>
          <strong>Fable</strong>
          <strong>Kindred</strong>
          <strong>Arc & Co.</strong>
        </div>
      </section>

      <section className="home-values page-section">
        <p className="eyebrow">One connected rhythm</p>
        <h2>Less busywork. More useful momentum.</h2>
        <div className="value-grid">
          <article>
            <span>01</span>
            <h3>Start with purpose</h3>
            <p>Choose the work that deserves your attention before the calendar fills itself.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Protect the time</h3>
            <p>Give meaningful tasks a real place in the week, with space for the unexpected.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Learn and adjust</h3>
            <p>End the week with a gentle review and carry only the useful lessons forward.</p>
          </article>
        </div>
      </section>
    </>
  );
}
