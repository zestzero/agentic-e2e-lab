import type { TempoProduct } from './types.js';

export const tempoProducts: TempoProduct[] = [
  {
    id: 'plan',
    label: 'Plan',
    eyebrow: 'Make space for what matters',
    heading: 'Plan your week with clarity',
    copy: 'Bring priorities, tasks, and meetings into one calm weekly view before the work begins.',
    highlight: 'A shared plan that stays easy to change.'
  },
  {
    id: 'focus',
    label: 'Focus',
    eyebrow: 'Protect your best attention',
    heading: 'Protect time for meaningful work',
    copy: 'Turn priorities into focused calendar blocks and keep distractions outside the time you reserved.',
    highlight: 'A realistic schedule with room to think.'
  },
  {
    id: 'review',
    label: 'Review',
    eyebrow: 'Learn from every week',
    heading: 'Turn progress into momentum',
    copy: 'Review completed work, notice where time went, and carry useful lessons into the next plan.',
    highlight: 'Simple reflection without another dashboard.'
  }
];
