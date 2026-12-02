import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { EnTete } from '@/components/EnTete';
import { useSaisie } from '@/components/Saisie';
import { Bouton, Carte, Ecran, Rond, Section, Segment, T, Variation, Vide } from '@/components/ui';
import { pl, tr } from '@/constants/i18n';
import { MESURES_COULEURS, police, useTheme } from '@/constants/theme';
import { MEASUREMENT_KEYS, MEASUREMENT_LABELS, PHASE_INFO, useApp } from '@/context/AppContext';
import { jugement, sensObjectif } from '@/lib/calc';
import { jourRelatif, moisAnnee, nombre, signe } from '@/lib/format';

type Vue = 'poids' | 'mesures';

/** Regroupe des saisies (déjà de la plus récente à la plus ancienne) par mois. */
function parMois<T extends { date: string }>(l: T[]) {
  const groupes: { mois: string; items: T[] }[] = [];
  for (const e of l) {
    const m = moisAnnee(e.date);
    const g = groupes[groupes.length - 1];
    if (g && g.mois === m) g.items.push(e);
    else groupes.push({ mois: m, items: [e] });
  }
  return groupes;
}

export default function Journal() {
  const { activeProfile, weights, measurements, getPhaseForDate } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();
  const [vue, setVue] = useState<Vue>('poids');

  const pesees = useMemo(() => [...weights].reverse(), [weights]);
  const mesures = useMemo(() => [...measurements].reverse(), [measurements]);
  if (!activeProfile) return null;
  const sens = sensObjectif(activeProfile, weights[weights.length - 1]?.weight);

  return (
    <Ecran
      entete={
        <EnTete
          titre={tr('Journal', 'Log')}
          sousTitre={vue === 'poids'
            ? tr(`${pesees.length} ${pl(pesees.length, 'pesée', 'pesées')}`, `${pesees.length} ${pl(pesees.length, 'weigh-in', 'weigh-ins')}`)
            : tr(`${mesures.length} ${pl(mesures.length, 'relevé', 'relevés')}`, `${mesures.length} ${pl(mesures.length, 'entry', 'entries')}`)}
          droite={<Rond icone="add" plein taille={44} libelle={tr('Ajouter', 'Add')} onPress={() => ouvrir({ type: vue })} />}
        />
      }
    >
      <Segment
        options={[{ id: 'poids', libelle: tr('Pesées', 'Weigh-ins') }, { id: 'mesures', libelle: tr('Mensurations', 'Measurements') }]}
        valeur={vue}
        onChange={setVue}
      />

      {vue === 'poids' ? (
        pesees.length === 0 ? (
          <Vide
            icone="scale-outline"
            titre={tr('Aucune pesée', 'No weigh-ins yet')}
            texte={tr("Vos pesées s'afficheront ici, mois par mois.", 'Your weigh-ins will show up here, month by month.')}
            action={<Bouton texte={tr('Ajouter une pesée', 'Add a weigh-in')} icone="add" onPress={() => ouvrir({ type: 'poids' })} />}
          />
        ) : (
          parMois(pesees).map((g) => (
            <Section key={g.mois} titre={g.mois}>
              <Carte style={{ paddingVertical: 4 }}>
                {g.items.map((e, i) => {
                  const idx = pesees.indexOf(e);
                  const prec = pesees[idx + 1];
                  const ph = getPhaseForDate(new Date(e.date));
                  return (
                    <Pressable
                      key={e.id}
                      onPress={() => ouvrir({ type: 'poids', id: e.id })}
                      accessibilityRole="button"
                      accessibilityHint={tr('Modifier ou supprimer', 'Edit or delete')}
                      style={({ pressed }) => [
                        { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, gap: 12 },
                        i < g.items.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.ligne },
                        pressed && { opacity: 0.6 },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={{ fontFamily: police.demi, fontSize: 17, color: c.texte }}>{`${nombre(e.weight)} kg`}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          {ph && <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: PHASE_INFO[ph.phase].color }} />}
                          <Text style={{ fontFamily: police.normal, fontSize: 13, color: c.doux }}>
                            {jourRelatif(e.date)}{ph ? ` · ${PHASE_INFO[ph.phase].label}` : ''}
                          </Text>
                        </View>
                      </View>
                      {prec && <Variation petit texte={signe(e.weight - prec.weight)} jugement={jugement(e.weight - prec.weight, sens)} />}
                      <Ionicons name="chevron-forward" size={16} color={c.pale} />
                    </Pressable>
                  );
                })}
              </Carte>
            </Section>
          ))
        )
      ) : mesures.length === 0 ? (
        <Vide
          icone="resize-outline"
          titre={tr('Aucune mensuration', 'No measurements yet')}
          texte={tr('Tour de taille, hanches, bras… Notez-les de temps en temps pour voir ce que la balance ne montre pas.', "Waist, hips, arms… Log them now and then to see what the scale doesn't show.")}
          action={<Bouton texte={tr('Ajouter des mensurations', 'Add measurements')} icone="add" onPress={() => ouvrir({ type: 'mesures' })} />}
        />
      ) : (
        parMois(mesures).map((g) => (
          <Section key={g.mois} titre={g.mois}>
            {g.items.map((e) => {
              const idx = mesures.indexOf(e);
              const prec = mesures.slice(idx + 1);
              return (
                <Carte key={e.id} onPress={() => ouvrir({ type: 'mesures', id: e.id })} style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <T v="corps" style={{ fontFamily: police.demi }}>{jourRelatif(e.date)}</T>
                    <Ionicons name="chevron-forward" size={16} color={c.pale} />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
                    {MEASUREMENT_KEYS.filter((k) => e[k]).map((k) => {
                      const avant = prec.find((p) => p[k])?.[k];
                      return (
                        <View key={k} style={{ width: '50%', gap: 2 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: MESURES_COULEURS[k] }} />
                            <Text style={{ fontFamily: police.normal, fontSize: 12.5, color: c.doux }}>{MEASUREMENT_LABELS[k]}</Text>
                          </View>
                          <Text style={{ fontFamily: police.demi, fontSize: 16, color: c.texte }}>
                            {`${nombre(e[k]!)} cm`}
                            {avant !== undefined && Math.abs(e[k]! - avant) >= 0.05 ? (
                              <Text style={{ fontFamily: police.moyen, fontSize: 12.5, color: c.doux }}>{`  ${signe(e[k]! - avant)}`}</Text>
                            ) : null}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </Carte>
              );
            })}
          </Section>
        ))
      )}
    </Ecran>
  );
}
