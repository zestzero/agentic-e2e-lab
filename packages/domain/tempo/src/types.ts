export type TempoRoutePath = '/' | '/products' | '/pricing' | '/contact';

export interface TempoRoute {
  id: 'home' | 'products' | 'pricing' | 'contact';
  label: string;
  path: TempoRoutePath;
}

export type TempoProductId = 'plan' | 'focus' | 'review';

export interface TempoProduct {
  id: TempoProductId;
  label: string;
  eyebrow: string;
  heading: string;
  copy: string;
  highlight: string;
}

export type TempoPlanId = 'starter' | 'team' | 'studio';

export interface TempoPlan {
  id: TempoPlanId;
  name: string;
  description: string;
  monthlyPrice: number;
  annualPrice: number;
  features: string[];
}

export interface TempoFormOption {
  value: string;
  label: string;
}

export interface TempoLocatorIds {
  navigation: { testId: string; linkTestIdPrefix: string };
  homeCta: { testId: string };
  productTabs: { testId: string; tabTestIdPrefix: string };
  productPanel: { testId: string };
  billingControls: { testId: string; optionTestIdPrefix: string };
  pricingCard: { testIdPrefix: string };
  planPrice: { testIdPrefix: string };
  annualSavings: { testId: string };
  contactName: { testId: string };
  contactEmail: { testId: string };
  contactCompanySize: { testId: string };
  contactSubmit: { testId: string };
  contactConfirmation: { testId: string };
  notFound: { testId: string };
}
