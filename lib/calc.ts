import type { CycleEntry, CyclePhase, CycleSettings, Profile, WeightEntry } from '@/context/AppContext';

const JOUR = 24 * 60 * 60 * 1000;

/** Minuit du jour donné (heure locale). */
export const debutJour = (d: Date | string) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/** Nombre de jours entiers entre deux dates (b - a). */
export const joursEntre = (a: Date | string, b: Date | string) =>
  Math.round((debutJour(b).getTime() - debutJour(a).getTime()) / JOUR);

// ---------- IMC ----------

export const imc = (poids: number, tailleCm: number) => poids / (tailleCm / 100) ** 2;

export type ClasseImc = 'maigreur' | 'normal' | 'surpoids' | 'obesite1' | 'obesite2' | 'obesite3';

export const classeImc = (v: number): ClasseImc =>
  v < 18.5 ? 'maigreur' : v < 25 ? 'normal' : v < 30 ? 'surpoids' : v < 35 ? 'obesite1' : v < 40 ? 'obesite2' : 'obesite3';

// ---------- poids ----------

/** Pesées triées de la plus ancienne à la plus récente. */
export const chronologique = <T extends { date: string }>(l: T[]) =>
  [...l].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

/**
 * Évolution sur une période : pente de la droite qui passe au mieux par les pesées des
 * `jours` derniers jours, ramenée à la période. Moins sensible qu'un simple « dernière moins
 * première » à une pesée isolée (repas salé, eau…). null s'il y a moins de 2 pesées.
 */
export function tendance(pesees: WeightEntry[], jours: number): number | null {
  const fin = Date.now();
  const l = pesees.filter((p) => fin - new Date(p.date).getTime() <= jours * JOUR);
  if (l.length < 2) return null;
  const xs = l.map((p) => (new Date(p.date).getTime() - fin) / JOUR);
  const ys = l.map((p) => p.weight);
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    den += (xs[i] - mx) ** 2;
  }
  if (den === 0) return 0;
  // la période couverte par les pesées, pas plus : 2 pesées sur 3 jours ne font pas « 30 jours »
  const etendue = Math.max(...xs) - Math.min(...xs);
  return (num / den) * Math.min(jours, Math.max(etendue, 1));
}

/** Sens de l'objectif : perdre, prendre, ou garder son poids. */
export type Sens = 'perdre' | 'prendre' | 'garder' | null;

export function sensObjectif(profil: Profile, poidsActuel?: number): Sens {
  if (!profil.targetWeight) return null;
  const depart = profil.goalStartWeight ?? poidsActuel;
  if (depart === undefined) return null;
  if (Math.abs(depart - profil.targetWeight) < 0.5) return 'garder';
  return profil.targetWeight < depart ? 'perdre' : 'prendre';
}

/**
 * Une variation est-elle bonne, mauvaise ou neutre pour cet objectif ?
 * Sans objectif, aucune couleur : maigrir n'est pas « bien » pour tout le monde.
 */
export function jugement(variation: number, sens: Sens): 'bien' | 'mal' | 'neutre' {
  if (!sens || Math.abs(variation) < 0.05) return 'neutre';
  if (sens === 'garder') return Math.abs(variation) <= 0.5 ? 'bien' : 'mal';
  const vers = sens === 'perdre' ? variation < 0 : variation > 0;
  return vers ? 'bien' : 'mal';
}

/** Progression vers l'objectif, de 0 à 1, depuis le poids au moment où il a été fixé. */
export function progression(profil: Profile, actuel: number, premier: number) {
  const cible = profil.targetWeight!;
  const depart = profil.goalStartWeight ?? premier;
  const total = cible - depart;
  const fait = actuel - depart;
  const atteint = total === 0 ? Math.abs(actuel - cible) < 0.5 : total < 0 ? actuel <= cible : actuel >= cible;
  const p = total === 0 ? (atteint ? 1 : 0) : Math.max(0, Math.min(1, fait / total));
  return { p: atteint ? 1 : p, atteint, reste: Math.abs(cible - actuel), depart };
}

// ---------- cycle ----------

export const REGLAGES_CYCLE: CycleSettings = { cycleDuration: 28, periodDuration: 5 };

/** Débuts de règles du profil, du plus récent au plus ancien. */
export const cyclesRecents = (l: CycleEntry[]) =>
  [...l].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());

/** Durées des cycles complets (entre deux débuts de règles), du plus récent au plus ancien. */
export function durees(l: CycleEntry[]) {
  const c = cyclesRecents(l);
  const r: number[] = [];
  for (let i = 0; i < c.length - 1; i++) r.push(joursEntre(c[i + 1].startDate, c[i].startDate));
  return r;
}

/**
 * Durée de cycle à utiliser pour les prévisions : la moyenne des 6 derniers cycles plausibles
 * (20 à 45 jours) quand il y en a au moins 2, sinon la durée réglée par l'utilisatrice.
 */
export function dureeCycle(l: CycleEntry[], reglages: CycleSettings) {
  const d = durees(l).filter((x) => x >= 20 && x <= 45).slice(0, 6);
  if (d.length < 2) return reglages.cycleDuration;
  return Math.round(d.reduce((a, b) => a + b, 0) / d.length);
}

export type InfoPhase = { phase: CyclePhase; jour: number; duree: number; retard: number };

/**
 * Phase du cycle pour une date. L'ovulation tombe environ 14 jours avant les règles suivantes
 * (la phase lutéale varie peu d'une femme à l'autre, la folliculaire beaucoup).
 * Au-delà de la durée prévue, on reste en phase lutéale et on compte le retard.
 * null si aucun début de règles n'est connu avant cette date, ou si le dernier est trop ancien
 * (plus de deux cycles sans saisie : on ne devine pas).
 */
export function phase(date: Date, l: CycleEntry[], reglages: CycleSettings): InfoPhase | null {
  const debut = cyclesRecents(l).find((c) => debutJour(c.startDate) <= debutJour(date));
  if (!debut) return null;
  const duree = dureeCycle(l, reglages);
  const jour = joursEntre(debut.startDate, date) + 1;
  if (jour > duree * 2) return null;
  const regles = Math.min(reglages.periodDuration, duree - 16);
  const ovulation = duree - 14;
  let p: CyclePhase;
  if (jour <= regles) p = 'period';
  else if (jour < ovulation - 1) p = 'follicular';
  else if (jour <= ovulation + 1) p = 'ovulation';
  else p = 'luteal';
  return { phase: p, jour, duree, retard: Math.max(0, jour - duree) };
}

/** Date prévue des prochaines règles (peut être passée : c'est alors un retard). */
export function prochainesRegles(l: CycleEntry[], reglages: CycleSettings): Date | null {
  const c = cyclesRecents(l);
  if (!c.length) return null;
  const d = debutJour(c[0].startDate);
  d.setDate(d.getDate() + dureeCycle(l, reglages));
  return d;
}

/**
 * Effet de chaque phase sur le poids : pour chaque pesée, l'écart avec la moyenne des pesées
 * des 7 jours autour d'elle, puis la moyenne de ces écarts par phase. Comparer à la moyenne
 * générale mélangerait l'effet du cycle avec une perte ou une prise de poids sur des mois.
 */
export function effetPhases(pesees: WeightEntry[], l: CycleEntry[], reglages: CycleSettings) {
  const r: Record<CyclePhase, number[]> = { period: [], follicular: [], ovulation: [], luteal: [] };
  for (const p of pesees) {
    const t = new Date(p.date).getTime();
    const voisines = pesees.filter((q) => Math.abs(new Date(q.date).getTime() - t) <= 3.5 * JOUR);
    if (voisines.length < 3) continue;
    const ph = phase(new Date(p.date), l, reglages);
    if (!ph) continue;
    const moy = voisines.reduce((a, b) => a + b.weight, 0) / voisines.length;
    r[ph.phase].push(p.weight - moy);
  }
  const out = {} as Record<CyclePhase, { ecart: number; n: number } | null>;
  (Object.keys(r) as CyclePhase[]).forEach((k) => {
    out[k] = r[k].length ? { ecart: r[k].reduce((a, b) => a + b, 0) / r[k].length, n: r[k].length } : null;
  });
  return out;
}
