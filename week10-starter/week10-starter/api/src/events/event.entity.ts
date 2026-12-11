

export const CATEGORIES = ['talk', 'workshop', 'social', 'sport'] as const;
export type Category = (typeof CATEGORIES)[number];
