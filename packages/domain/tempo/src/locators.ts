import type { TempoLocatorIds } from './types.js';

export const tempoLocators: TempoLocatorIds = {
  navigation: { testId: 'site-navigation', linkTestIdPrefix: 'nav-link' },
  homeCta: { testId: 'home-explore-products' },
  productTabs: { testId: 'product-tabs', tabTestIdPrefix: 'product-tab' },
  productPanel: { testId: 'product-panel' },
  billingControls: { testId: 'billing-controls', optionTestIdPrefix: 'billing-option' },
  pricingCard: { testIdPrefix: 'pricing-card' },
  planPrice: { testIdPrefix: 'plan-price' },
  annualSavings: { testId: 'annual-savings' },
  contactName: { testId: 'contact-name' },
  contactEmail: { testId: 'contact-email' },
  contactCompanySize: { testId: 'contact-company-size' },
  contactSubmit: { testId: 'contact-submit' },
  contactConfirmation: { testId: 'contact-confirmation' },
  notFound: { testId: 'not-found' }
};
