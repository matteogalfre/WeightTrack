import { useColorScheme } from 'react-native';

/** Couleurs de l'app, en clair et en sombre (suit le réglage du téléphone). */
export type Palette = {
  fond: string;
  surface: string;
  surface2: string;
  ligne: string;
  texte: string;
  doux: string;
  pale: string;
  accent: string;
  accentDoux: string;
  surAccent: string;
  bien: string;
  mal: string;
  alerte: string;
  voile: string;
};

const sombre: Palette = {
  fond: '#0D0E13',
  surface: '#16181F',
  surface2: '#1F222C',
  ligne: '#292D39',
  texte: '#F1F2F6',
  doux: '#9AA0B1',
  pale: '#636A7C',
  accent: '#8C93FF',
  accentDoux: 'rgba(140,147,255,0.16)',
  surAccent: '#0D0E13',
  bien: '#3DD68C',
  mal: '#FF6B81',
  alerte: '#F7B955',
  voile: 'rgba(0,0,0,0.6)',
};

const clair: Palette = {
  fond: '#F5F6FA',
  surface: '#FFFFFF',
  surface2: '#EDEFF5',
  ligne: '#E2E5EE',
  texte: '#14161D',
  doux: '#5F6679',
  pale: '#9AA0B1',
  accent: '#5B63E6',
  accentDoux: 'rgba(91,99,230,0.12)',
  surAccent: '#FFFFFF',
  bien: '#15A36B',
  mal: '#E5485F',
  alerte: '#D98A12',
  voile: 'rgba(15,17,25,0.45)',
};

/** Couleurs des phases du cycle, lisibles sur les deux fonds. */
export const PHASES_COULEURS = {
  period: '#F25C78',
  follicular: '#F2A33A',
  ovulation: '#2FBF86',
  luteal: '#8A7CF6',
} as const;

/** Une couleur par mensuration, pour les graphiques. */
export const MESURES_COULEURS: Record<string, string> = {
  waist: '#F2A33A',
  hips: '#EC5FA4',
  chest: '#8A7CF6',
  thighs: '#27B4D6',
  calves: '#2FBF86',
  arms: '#F25C78',
};

export const police = {
  normal: 'Inter_400Regular',
  moyen: 'Inter_500Medium',
  demi: 'Inter_600SemiBold',
  gras: 'Inter_700Bold',
};

export const rayon = { petit: 10, moyen: 16, grand: 24 };

export function useTheme() {
  const dark = useColorScheme() !== 'light';
  return { c: dark ? sombre : clair, dark };
}

/** Ajoute une transparence à une couleur #RRGGBB (0 à 1). */
export const alpha = (hex: string, a: number) =>
  hex + Math.round(a * 255).toString(16).padStart(2, '0');
