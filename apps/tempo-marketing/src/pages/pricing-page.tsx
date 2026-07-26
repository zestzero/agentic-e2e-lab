import { tempoAnnualSavingsCopy, tempoLocators, tempoPlans } from '@domain/tempo';
import { useState } from 'react';
import { AppLink } from '../routing.js';

type BillingPeriod = 'monthly' | 'annual';

export function PricingPage() {
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('monthly');
  const annual = billingPeriod === 'annual';

  return (
    <section className="pricing-page page-section">
      <div className="page-intro centered">
        <p className="eyebrow">Simple pricing</p>
        <h1>Choose the pace that fits your team.</h1>
        <p>Every plan includes the complete Tempo rhythm. Start small and make space as your team grows.</p>
      </div>

      <div
        aria-label="Billing period"
        className="billing-controls"
        data-testid={tempoLocators.billingControls.testId}
        role="radiogroup"
      >
        {(['monthly', 'annual'] as const).map((period) => (
          <button
            aria-checked={billingPeriod === period}
            data-testid={`${tempoLocators.billingControls.optionTestIdPrefix}-${period}`}
            key={period}
            onClick={() => setBillingPeriod(period)}
            role="radio"
            type="button"
          >
            {period === 'monthly' ? 'Monthly' : 'Annual'}
          </button>
        ))}
      </div>

      <div className="savings-slot" aria-live="polite">
        {annual ? (
          <p className="savings-message" data-testid={tempoLocators.annualSavings.testId}>
            {tempoAnnualSavingsCopy}
          </p>
        ) : null}
      </div>

      <div className="pricing-grid">
        {tempoPlans.map((plan) => {
          const price = annual ? plan.annualPrice : plan.monthlyPrice;

          return (
            <article
              className={plan.id === 'team' ? 'pricing-card featured' : 'pricing-card'}
              data-testid={`${tempoLocators.pricingCard.testIdPrefix}-${plan.id}`}
              key={plan.id}
            >
              {plan.id === 'team' ? <span className="popular-tag">Most popular</span> : null}
              <h2>{plan.name}</h2>
              <p>{plan.description}</p>
              <div className="price" data-testid={`${tempoLocators.planPrice.testIdPrefix}-${plan.id}`}>
                <strong>${price}</strong>
                <span>/ month</span>
              </div>
              <small>{annual ? 'per month, billed annually' : 'billed monthly'}</small>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <span aria-hidden="true">✓</span> {feature}
                  </li>
                ))}
              </ul>
              <AppLink className={plan.id === 'team' ? 'primary-button' : 'secondary-button'} to="/contact">
                Talk to our team
              </AppLink>
            </article>
          );
        })}
      </div>
    </section>
  );
}
