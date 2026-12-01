// Default categories, seeded into the database on first launch.
// Each default category is `isCustom: false`; users can add custom ones.

export interface DefaultCategory {
  name: string;
  color: string;
  symbol: string | null;
}

export const DEFAULT_CATEGORIES: DefaultCategory[] = [
  { name: 'Transport', color: '#0A84FF', symbol: 'car.fill' },
  { name: 'Logement', color: '#FF9F0A', symbol: 'house.fill' },
  { name: 'Énergie', color: '#FFD60A', symbol: 'bolt.fill' },
  { name: 'Télécom & Internet', color: '#30D158', symbol: 'wifi' },
  { name: 'Assurance', color: '#64D2FF', symbol: 'shield.fill' },
  { name: 'Santé', color: '#FF375F', symbol: 'heart.fill' },
  { name: 'Streaming & médias', color: '#BF5AF2', symbol: 'play.tv.fill' },
  { name: 'Logiciels & apps', color: '#5E5CE6', symbol: 'app.badge.fill' },
  { name: 'Loisirs & sport', color: '#FF6482', symbol: 'figure.run' },
  { name: 'Éducation', color: '#A2845E', symbol: 'book.fill' },
  { name: 'Alimentation', color: '#FFB340', symbol: 'fork.knife' },
  { name: 'Impôts & finances', color: '#8E8E93', symbol: 'percent' },
  { name: 'Autre', color: '#98989D', symbol: 'square.grid.2x2.fill' },
];
