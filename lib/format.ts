import { locale, tr } from '@/constants/i18n';
import { debutJour, joursEntre } from './calc';

/** Nombre avec une décimale, à la façon de la langue (« 70,5 » en français, « 70.5 » en anglais). */
export const nombre = (n: number, decimales = 1) =>
  n.toLocaleString(locale, { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

export const kg = (n: number) => `${nombre(n)} kg`;
export const cm = (n: number) => `${nombre(n)} cm`;

/** « +0,4 », « −1,2 » (vrai signe moins), « 0,0 ». */
export const signe = (n: number, decimales = 1) => {
  const v = Math.abs(n) < 0.05 && decimales === 1 ? 0 : n;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${nombre(Math.abs(v), decimales)}`;
};

/** Lit un nombre tapé au clavier, avec virgule ou point. NaN si ce n'en est pas un. */
export const lire = (s: string) => {
  const t = s.trim().replace(',', '.');
  return t === '' ? NaN : Number(t);
};

/** « Aujourd'hui », « Hier », sinon « mar. 2 déc. » (avec l'année si ce n'est pas l'année en cours). */
export function jourRelatif(d: Date | string) {
  const n = joursEntre(d, new Date());
  if (n === 0) return tr("Aujourd'hui", 'Today');
  if (n === 1) return tr('Hier', 'Yesterday');
  const date = new Date(d);
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}),
  });
}

export const dateCourte = (d: Date | string | number) => new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' });

export const dateLongue = (d: Date | string) =>
  new Date(d).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

export const moisAnnee = (d: Date | string) => new Date(d).toLocaleDateString(locale, { month: 'long', year: 'numeric' });

/**
 * Date enregistrée pour une saisie faite « ce jour-là » : l'heure actuelle si c'est aujourd'hui
 * (l'ordre des pesées du jour reste juste), midi sinon.
 */
export function dateSaisie(jour: Date) {
  if (joursEntre(jour, new Date()) === 0) return new Date().toISOString();
  const d = debutJour(jour);
  d.setHours(12);
  return d.toISOString();
}
