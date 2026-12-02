import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { EnTete } from '@/components/EnTete';
import { useSaisie } from '@/components/Saisie';
import { Bouton, Carte, Ecran, Rond, Section, T, Vide, vibrer } from '@/components/ui';
import { pl, tr } from '@/constants/i18n';
import { police, useTheme } from '@/constants/theme';
import { PHASE_INFO, useApp, type CyclePhase } from '@/context/AppContext';
import { cyclesRecents, dureeCycle, effetPhases, joursEntre, prochainesRegles } from '@/lib/calc';
import { jourRelatif, signe } from '@/lib/format';

const ORDRE: CyclePhase[] = ['period', 'follicular', 'ovulation', 'luteal'];

/** Bornes des phases (jours, inclus) pour une durée de cycle et de règles données. */
function bornes(duree: number, regles: number) {
  const r = Math.min(regles, duree - 16);
  const ov = duree - 14;
  return {
    period: [1, r],
    follicular: [r + 1, ov - 2],
    ovulation: [ov - 1, ov + 1],
    luteal: [ov + 2, duree],
  } as Record<CyclePhase, [number, number]>;
}

const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
  const p = (a: number) => [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  return `M${x0},${y0} A${r},${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1}`;
};

/** Anneau du cycle : les quatre phases en couleur et un repère sur le jour du jour. */
function Anneau({ jour, duree, regles, enRetard }: { jour: number; duree: number; regles: number; enRetard: boolean }) {
  const { c } = useTheme();
  const T_ = 220;
  const r = 92;
  const b = bornes(duree, regles);
  const angle = (j: number) => ((j - 1) / duree) * 2 * Math.PI;
  const ecart = 0.03;
  const pos = angle(Math.min(jour, duree) - 0.5);
  return (
    <Svg width={T_} height={T_}>
      <Circle cx={T_ / 2} cy={T_ / 2} r={r} stroke={c.surface2} strokeWidth={16} fill="none" />
      {ORDRE.map((ph) => {
        const [d, f] = b[ph];
        if (f < d) return null;
        return (
          <Path
            key={ph}
            d={arc(T_ / 2, T_ / 2, r, angle(d) + ecart, angle(f + 1) - ecart)}
            stroke={PHASE_INFO[ph].color}
            strokeOpacity={0.85}
            strokeWidth={16}
            strokeLinecap="round"
            fill="none"
          />
        );
      })}
      <Circle
        cx={T_ / 2 + r * Math.sin(pos)}
        cy={T_ / 2 - r * Math.cos(pos)}
        r={13}
        fill={enRetard ? c.mal : c.texte}
        stroke={c.surface}
        strokeWidth={4}
      />
    </Svg>
  );
}

export default function Cycle() {
  const { activeProfile, weights, cycles, cycleSettings, updateCycleSettings, getCurrentPhase } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();

  const recents = useMemo(() => cyclesRecents(cycles), [cycles]);
  const effet = useMemo(() => effetPhases(weights, cycles, cycleSettings), [weights, cycles, cycleSettings]);

  if (!activeProfile || activeProfile.gender !== 'female') return null;

  const actuelle = getCurrentPhase();
  const duree = dureeCycle(cycles, cycleSettings);
  const prochaines = prochainesRegles(cycles, cycleSettings);
  const dans = prochaines ? joursEntre(new Date(), prochaines) : null;
  const b = bornes(duree, cycleSettings.periodDuration);
  const aDesEffets = ORDRE.some((p) => effet[p]);

  const regler = (champ: 'cycleDuration' | 'periodDuration', delta: number) => {
    const v = cycleSettings[champ] + delta;
    const [min, max] = champ === 'cycleDuration' ? [20, 45] : [2, 10];
    if (v < min || v > max) return;
    updateCycleSettings({ ...cycleSettings, [champ]: v });
  };

  return (
    <Ecran
      entete={
        <EnTete
          titre={tr('Cycle', 'Cycle')}
          sousTitre={recents.length ? tr(`Cycles de ${duree} jours en moyenne`, `${duree}-day cycles on average`) : undefined}
          droite={<Rond icone="add" plein taille={44} libelle={tr('Début des règles', 'Period started')} onPress={() => ouvrir({ type: 'regles' })} />}
        />
      }
    >
      {!actuelle ? (
        <Carte>
          <Vide
            icone="flower-outline"
            titre={recents.length ? tr('Cycle à mettre à jour', 'Cycle needs an update') : tr('Suivre votre cycle', 'Track your cycle')}
            texte={
              recents.length
                ? tr("Votre dernier début de règles date de plus de deux cycles. Notez le dernier pour retrouver les prévisions.", 'Your last period start is more than two cycles ago. Log the latest one to get predictions back.')
                : tr("Notez le premier jour de vos règles : l'app prévoit les suivantes et montre comment chaque phase joue sur votre poids.", 'Log the first day of your period: the app predicts the next ones and shows how each phase affects your weight.')
            }
            action={<Bouton texte={tr('Noter le début des règles', 'Log a period start')} icone="add" onPress={() => ouvrir({ type: 'regles' })} />}
          />
        </Carte>
      ) : (
        <Carte style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            <Anneau jour={actuelle.jour} duree={duree} regles={cycleSettings.periodDuration} enRetard={actuelle.retard > 0} />
            <View style={{ position: 'absolute', alignItems: 'center' }}>
              <T v="petit">{tr('Jour', 'Day')}</T>
              <T v="chiffre" style={{ fontSize: 46 }}>{actuelle.jour}</T>
              <Text style={{ fontFamily: police.demi, fontSize: 14, color: PHASE_INFO[actuelle.phase].color }}>{PHASE_INFO[actuelle.phase].label}</Text>
            </View>
          </View>
          <T v="corps" style={{ textAlign: 'center', fontFamily: police.moyen }}>
            {actuelle.retard > 0
              ? tr(`Règles attendues il y a ${actuelle.retard} ${pl(actuelle.retard, 'jour', 'jours')}`, `Period expected ${actuelle.retard} ${pl(actuelle.retard, 'day', 'days')} ago`)
              : dans === 0
                ? tr('Règles attendues aujourd’hui', 'Period expected today')
                : dans !== null
                  ? tr(`Prochaines règles dans ${dans} ${pl(dans, 'jour', 'jours')}`, `Next period in ${dans} ${pl(dans, 'day', 'days')}`)
                  : ''}
          </T>
          {prochaines && actuelle.retard === 0 && <T v="petit">{jourRelatif(prochaines).replace(/^./, (x) => x.toUpperCase())}</T>}
          <T v="petit" style={{ textAlign: 'center', marginTop: 4 }}>{PHASE_INFO[actuelle.phase].description}</T>
        </Carte>
      )}

      <Section titre={tr('Les phases', 'Phases')}>
        <Carte style={{ paddingVertical: 6 }}>
          {ORDRE.map((ph, i) => (
            <View
              key={ph}
              style={[
                { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
                i < ORDRE.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.ligne },
              ]}
            >
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: PHASE_INFO[ph].color }} />
              <View style={{ flex: 1 }}>
                <T v="corps" style={{ fontFamily: police.moyen }}>{PHASE_INFO[ph].label}</T>
                <T v="petit">{PHASE_INFO[ph].description}</T>
              </View>
              <T v="petit">{b[ph][1] >= b[ph][0] ? tr(`J${b[ph][0]} à J${b[ph][1]}`, `Day ${b[ph][0]}–${b[ph][1]}`) : '—'}</T>
            </View>
          ))}
        </Carte>
      </Section>

      {aDesEffets && (
        <Section titre={tr('Effet sur votre poids', 'Effect on your weight')}>
          <Carte style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {ORDRE.map((ph) => {
                const e = effet[ph];
                return (
                  <View key={ph} style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 14, backgroundColor: c.surface2 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: PHASE_INFO[ph].color }} />
                    <Text style={{ fontFamily: police.demi, fontSize: 16, color: e ? c.texte : c.pale }}>{e ? signe(e.ecart) : '—'}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: police.normal, fontSize: 11, color: c.doux }}>{PHASE_INFO[ph].label}</Text>
                  </View>
                );
              })}
            </View>
            <T v="petit">
              {tr(
                'En kg, par rapport à vos pesées des jours voisins. Il faut quelques pesées par semaine pour que ce soit parlant.',
                'In kg, compared with your weigh-ins on nearby days. It takes a few weigh-ins a week to be meaningful.',
              )}
            </T>
          </Carte>
        </Section>
      )}

      <Section titre={tr('Réglages du cycle', 'Cycle settings')}>
        <Carte style={{ paddingVertical: 6 }}>
          <Reglage
            titre={tr('Durée du cycle', 'Cycle length')}
            detail={recents.length >= 3 && duree !== cycleSettings.cycleDuration ? tr(`Vos cycles : ${duree} j en moyenne, utilisés pour les prévisions`, `Your cycles: ${duree} days on average, used for predictions`) : undefined}
            valeur={cycleSettings.cycleDuration}
            onMoins={() => regler('cycleDuration', -1)}
            onPlus={() => regler('cycleDuration', 1)}
          />
          <Reglage titre={tr('Durée des règles', 'Period length')} valeur={cycleSettings.periodDuration} onMoins={() => regler('periodDuration', -1)} onPlus={() => regler('periodDuration', 1)} derniere />
        </Carte>
      </Section>

      {recents.length > 0 && (
        <Section titre={tr('Historique', 'History')}>
          <Carte style={{ paddingVertical: 4 }}>
            {recents.map((cy, i) => {
              const suivant = recents[i - 1];
              const longueur = suivant ? joursEntre(cy.startDate, suivant.startDate) : null;
              return (
                <Pressable
                  key={cy.id}
                  onPress={() => ouvrir({ type: 'regles', id: cy.id })}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13 },
                    i < recents.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.ligne },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Ionicons name="water" size={16} color={PHASE_INFO.period.color} />
                  <View style={{ flex: 1 }}>
                    <T v="corps" style={{ fontFamily: police.moyen }}>{jourRelatif(cy.startDate).replace(/^./, (x) => x.toUpperCase())}</T>
                    <T v="petit">{longueur ? tr(`Cycle de ${longueur} jours`, `${longueur}-day cycle`) : tr('Cycle en cours', 'Current cycle')}</T>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={c.pale} />
                </Pressable>
              );
            })}
          </Carte>
        </Section>
      )}
    </Ecran>
  );
}

function Reglage({ titre, detail, valeur, onMoins, onPlus, derniere }: {
  titre: string; detail?: string; valeur: number; onMoins: () => void; onPlus: () => void; derniere?: boolean;
}) {
  const { c } = useTheme();
  const bouton = (icone: 'remove' | 'add', f: () => void, libelle: string) => (
    <Pressable
      onPress={() => { vibrer(); f(); }}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      hitSlop={6}
      style={({ pressed }) => [{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icone} size={18} color={c.texte} />
    </Pressable>
  );
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }, !derniere && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.ligne }]}>
      <View style={{ flex: 1 }}>
        <T v="corps" style={{ fontFamily: police.moyen }}>{titre}</T>
        {detail ? <T v="petit">{detail}</T> : null}
      </View>
      {bouton('remove', onMoins, tr(`${titre} : moins`, `${titre}: less`))}
      <Text style={{ fontFamily: police.demi, fontSize: 16, color: c.texte, minWidth: 48, textAlign: 'center' }}>{tr(`${valeur} j`, `${valeur} d`)}</Text>
      {bouton('add', onPlus, tr(`${titre} : plus`, `${titre}: more`))}
    </View>
  );
}
