import type { TempoPlan } from './types.js';

export const tempoPlans: TempoPlan[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'A thoughtful weekly rhythm for individuals.',
    monthlyPrice: 12,
    annualPrice: 9,
    features: ['Weekly planning', 'Focus blocks', 'Personal review']
  },
  {
    id: 'team',
    name: 'Team',
    description: 'Shared visibility for growing, focused teams.',
    monthlyPrice: 24,
    annualPrice: 19,
    features: ['Everything in Starter', 'Team planning', 'Shared rituals']
  },
  {
    id: 'studio',
    name: 'Studio',
    description: 'Flexible planning for several creative groups.',
    monthlyPrice: 48,
    annualPrice: 39,
    features: ['Everything in Team', 'Multiple workspaces', 'Priority support']
  }
];

export const tempoAnnualSavingsCopy = 'Save up to 25% with annual billing.';
