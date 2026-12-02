import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Courbe } from '@/components/Courbe';
import { EnTete } from '@/components/EnTete';
import { useSaisie } from '@/components/Saisie';
import { Bouton, Carte, Ecran, Puce, Segment, T, Vide } from '@/components/ui';
import { tr } from '@/constants/i18n';
import { MESURES_COULEURS, useTheme } from '@/constants/theme';
import { MEASUREMENT_KEYS, MEASUREMENT_LABELS, useApp, type MeasurementKey } from '@/context/AppContext';
import { jugement, sensObjectif, tendance } from '@/lib/calc';
import { nombre, signe } from '@/lib/format';

type Periode = '1m' | '3m' | '6m' | '1a' | 'tout';
const JOURS: Record<Periode, number> = { '1m': 30, '3m': 91, '6m': 182, '1a': 365, tout: Infinity };

export default function Progres() {
  const { activeProfile, weights, measurements } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();
  const [quoi, setQuoi] = useState<'poids' | 'mesures'>('poids');
  const [mesure, setMesure] = useState<MeasurementKey>('waist');
  const [periode, setPeriode] = useState<Periode>('3m');

  const disponibles = useMemo(() => MEASUREMENT_KEYS.filter((k) => measurements.some((m) => m[k])), [measurements]);
  const cle = disponibles.includes(mesure) ? mesure : disponibles[0];

  const points = useMemo(() => {
    const depuis = Date.now() - JOURS[periode] * 86400000;
    if (quoi === 'poids') {
      return weights.filter((w) => new Date(w.date).getTime() >= depuis).map((w) => ({ t: new Date(w.date).getTime(), v: w.weight }));
    }
    if (!cle) return [];
    return measurements.filter((m) => m[cle] && new Date(m.date).getTime() >= depuis).map((m) => ({ t: new Date(m.date).getTime(), v: m[cle]! }));
  }, [quoi, cle, periode, weights, measurements]);

  if (!activeProfile) return null;

  const unite = quoi === 'poids' ? 'kg' : 'cm';
  const couleur = quoi === 'poids' ? c.accent : cle ? MESURES_COULEURS[cle] : c.accent;
  const sens = sensObjectif(activeProfile, weights[weights.length - 1]?.weight);
  const vs = points.map((p) => p.v);
  const variation = vs.length > 1 ? vs[vs.length - 1] - vs[0] : null;
  const parSemaine = quoi === 'poids' && periode !== 'tout' ? tendance(weights, JOURS[periode]) : null;
  const semaines = Math.min(JOURS[periode], points.length > 1 ? (points[points.length - 1].t - points[0].t) / 86400000 : 0) / 7;

  const stats = vs.length
    ? [
        {
          libelle: tr('Variation', 'Change'),
          valeur: variation === null ? '—' : `${signe(variation)} ${unite}`,
          couleur: variation === null || quoi !== 'poids' ? undefined : { bien: c.bien, mal: c.mal, neutre: undefined }[jugement(variation, sens)],
        },
        {
          libelle: quoi === 'poids' ? tr('Rythme', 'Pace') : tr('Relevés', 'Entries'),
          valeur:
            quoi === 'poids'
              ? parSemaine !== null && semaines >= 1
                ? tr(`${signe(parSemaine / semaines)} kg/sem.`, `${signe(parSemaine / semaines)} kg/wk`)
                : '—'
              : String(vs.length),
        },
        { libelle: tr('Plus bas', 'Lowest'), valeur: `${nombre(Math.min(...vs))} ${unite}` },
        { libelle: tr('Plus haut', 'Highest'), valeur: `${nombre(Math.max(...vs))} ${unite}` },
      ]
    : [];

  const vide = quoi === 'poids' ? weights.length === 0 : disponibles.length === 0;

  return (
    <Ecran entete={<EnTete titre={tr('Progrès', 'Progress')} />}>
      <Segment
        options={[{ id: 'poids', libelle: tr('Poids', 'Weight') }, { id: 'mesures', libelle: tr('Mensurations', 'Measurements') }]}
        valeur={quoi}
        onChange={setQuoi}
      />

      {vide ? (
        <Vide
          icone="stats-chart-outline"
          titre={tr('Pas encore de courbe', 'No chart yet')}
          texte={quoi === 'poids' ? tr('Ajoutez quelques pesées pour voir votre évolution.', 'Add a few weigh-ins to see how you are doing.') : tr('Ajoutez des mensurations pour suivre leur évolution.', 'Add measurements to follow how they change.')}
          action={<Bouton texte={tr('Ajouter', 'Add')} icone="add" onPress={() => ouvrir({ type: quoi })} />}
        />
      ) : (
        <>
          {quoi === 'mesures' && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ marginHorizontal: -18 }}>
              <View style={{ width: 10 }} />
              {disponibles.map((k) => (
                <Puce key={k} texte={MEASUREMENT_LABELS[k]} actif={k === cle} couleur={MESURES_COULEURS[k]} onPress={() => setMesure(k)} />
              ))}
              <View style={{ width: 10 }} />
            </ScrollView>
          )}
          <Segment
            options={[
              { id: '1m', libelle: tr('1 m', '1M') },
              { id: '3m', libelle: tr('3 m', '3M') },
              { id: '6m', libelle: tr('6 m', '6M') },
              { id: '1a', libelle: tr('1 an', '1Y') },
              { id: 'tout', libelle: tr('Tout', 'All') },
            ]}
            valeur={periode}
            onChange={setPeriode}
          />
          <Carte style={{ paddingHorizontal: 10, paddingTop: 14 }}>
            {points.length >= 2 ? (
              <Courbe points={points} couleur={couleur} unite={unite} cible={quoi === 'poids' ? activeProfile.targetWeight : undefined} hauteur={240} />
            ) : (
              <View style={{ height: 160, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }}>
                <T v="petit" style={{ textAlign: 'center' }}>
                  {points.length === 0 ? tr('Rien sur cette période.', 'Nothing in this period.') : tr('Encore une saisie et la courbe apparaît.', 'One more entry and the chart appears.')}
                </T>
              </View>
            )}
            {points.length >= 2 && <T v="petit" style={{ textAlign: 'center', marginTop: 4 }}>{tr('Glissez le doigt sur la courbe pour lire les valeurs.', 'Slide your finger along the chart to read values.')}</T>}
          </Carte>
          {stats.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {stats.map((s) => (
                <Carte key={s.libelle} style={{ width: '48%', flexGrow: 1, padding: 14, gap: 4 }}>
                  <T v="petit">{s.libelle}</T>
                  <T v="h2" couleur={s.couleur}>{s.valeur}</T>
                </Carte>
              ))}
            </View>
          )}
        </>
      )}
    </Ecran>
  );
}
