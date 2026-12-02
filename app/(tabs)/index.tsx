import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Courbe } from '@/components/Courbe';
import { EnTete } from '@/components/EnTete';
import { FormulaireProfil, useSaisie } from '@/components/Saisie';
import { Barre, Carte, Ecran, Rond, Section, T, Variation, Vide, vibrer, type Icone } from '@/components/ui';
import { pl, tr } from '@/constants/i18n';
import { alpha, police, useTheme } from '@/constants/theme';
import { PHASE_INFO, useApp } from '@/context/AppContext';
import { classeImc, imc, joursEntre, jugement, progression, prochainesRegles, sensObjectif, tendance, type ClasseImc } from '@/lib/calc';
import { dateLongue, jourRelatif, kg, nombre, signe } from '@/lib/format';

const CLASSES: Record<ClasseImc, { libelle: string; couleur: string }> = {
  maigreur: { libelle: tr('Insuffisance pondérale', 'Underweight'), couleur: '#27B4D6' },
  normal: { libelle: tr('Corpulence normale', 'Healthy weight'), couleur: '#2FBF86' },
  surpoids: { libelle: tr('Surpoids', 'Overweight'), couleur: '#F2A33A' },
  obesite1: { libelle: tr('Obésité modérée', 'Obesity (class 1)'), couleur: '#F25C78' },
  obesite2: { libelle: tr('Obésité sévère', 'Obesity (class 2)'), couleur: '#E5485F' },
  obesite3: { libelle: tr('Obésité morbide', 'Obesity (class 3)'), couleur: '#C2334A' },
};

export default function Aujourdhui() {
  const { activeProfile, isLoading, weights, cycles, cycleSettings, getCurrentPhase } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();
  const ins = useSafeAreaInsets();

  const derniere = weights[weights.length - 1];
  const avant = weights[weights.length - 2];
  const sens = activeProfile ? sensObjectif(activeProfile, derniere?.weight) : null;

  const recentes = useMemo(() => {
    const depuis = Date.now() - 30 * 86400000;
    return weights.filter((w) => new Date(w.date).getTime() >= depuis).map((w) => ({ t: new Date(w.date).getTime(), v: w.weight }));
  }, [weights]);

  const tendances = useMemo(
    () => [
      { libelle: tr('7 jours', '7 days'), v: tendance(weights, 7) },
      { libelle: tr('30 jours', '30 days'), v: tendance(weights, 30) },
      { libelle: tr('3 mois', '3 months'), v: tendance(weights, 90) },
    ],
    [weights],
  );

  if (isLoading) return <View style={{ flex: 1, backgroundColor: c.fond }} />;

  if (!activeProfile) {
    return (
      <View style={{ flex: 1, backgroundColor: c.fond, paddingTop: ins.top + 24, paddingHorizontal: 20 }}>
        <View style={{ alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: c.accentDoux, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="pulse" size={36} color={c.accent} />
          </View>
          <T v="titre" style={{ textAlign: 'center' }}>{tr('Bienvenue dans WeightTrack', 'Welcome to WeightTrack')}</T>
          <T v="petit" style={{ textAlign: 'center', fontSize: 15, lineHeight: 21 }}>
            {tr("Votre poids, vos mensurations et votre cycle, sans compte : tout reste sur ce téléphone.", 'Your weight, measurements and cycle, with no account: everything stays on this phone.')}
          </T>
        </View>
        <Carte>
          <FormulaireProfil />
        </Carte>
      </View>
    );
  }

  const phaseActuelle = getCurrentPhase();
  const prochaines = activeProfile.gender === 'female' ? prochainesRegles(cycles, cycleSettings) : null;
  const dans = prochaines ? joursEntre(new Date(), prochaines) : null;
  const valeurImc = derniere ? imc(derniere.weight, activeProfile.height) : null;
  const classe = valeurImc ? CLASSES[classeImc(valeurImc)] : null;
  const prog = derniere && activeProfile.targetWeight ? progression(activeProfile, derniere.weight, weights[0].weight) : null;

  return (
    <Ecran
      entete={
        <EnTete
          titre={tr(`Bonjour ${activeProfile.name}`, `Hi ${activeProfile.name}`)}
          sousTitre={dateLongue(new Date())}
          droite={<Rond icone="add" plein taille={44} libelle={tr('Nouvelle pesée', 'New weigh-in')} onPress={() => ouvrir({ type: 'poids' })} />}
        />
      }
    >
      {/* poids actuel */}
      {derniere ? (
        <Carte onPress={() => router.push('/progress')}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <T v="label">{tr('Poids', 'Weight')}</T>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <T v="chiffre">{nombre(derniere.weight)}</T>
                <T v="h2" couleur={c.doux}>kg</T>
              </View>
              <T v="petit">{jourRelatif(derniere.date)}</T>
            </View>
            {avant && (
              <Variation texte={`${signe(derniere.weight - avant.weight)} kg`} jugement={jugement(derniere.weight - avant.weight, sens)} />
            )}
          </View>
          {recentes.length > 1 && (
            <View style={{ marginTop: 10, marginHorizontal: -4 }}>
              <Courbe points={recentes} unite="kg" hauteur={70} mini />
            </View>
          )}
        </Carte>
      ) : (
        <Carte>
          <Vide
            icone="scale-outline"
            titre={tr('Première pesée', 'First weigh-in')}
            texte={tr('Notez votre poids pour voir votre courbe se dessiner.', 'Log your weight to start your chart.')}
          />
        </Carte>
      )}

      {/* saisies rapides */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Raccourci icone="scale-outline" texte={tr('Pesée', 'Weigh-in')} onPress={() => ouvrir({ type: 'poids' })} />
        <Raccourci icone="resize-outline" texte={tr('Mensurations', 'Measurements')} onPress={() => ouvrir({ type: 'mesures' })} />
        {activeProfile.gender === 'female' && (
          <Raccourci icone="water-outline" couleur={PHASE_INFO.period.color} texte={tr('Règles', 'Period')} onPress={() => ouvrir({ type: 'regles' })} />
        )}
      </View>

      {/* objectif */}
      {prog && activeProfile.targetWeight ? (
        <Carte>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <T v="label">{tr('Objectif', 'Goal')}</T>
            <T v="h2">{kg(activeProfile.targetWeight)}</T>
          </View>
          <Barre p={prog.p} couleur={prog.atteint ? c.bien : c.accent} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <T v="petit" couleur={prog.atteint ? c.bien : undefined}>
              {prog.atteint ? tr('Objectif atteint, bravo !', 'Goal reached, well done!') : tr(`Encore ${kg(prog.reste)}`, `${kg(prog.reste)} to go`)}
            </T>
            <T v="petit">{`${Math.round(prog.p * 100)} %`}</T>
          </View>
          <T v="petit" style={{ marginTop: 2 }}>{tr(`Départ : ${kg(prog.depart)}`, `Start: ${kg(prog.depart)}`)}</T>
        </Carte>
      ) : derniere && !activeProfile.targetWeight ? (
        <Carte onPress={() => ouvrir({ type: 'profil', id: activeProfile.id })}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="flag-outline" size={22} color={c.accent} />
            <View style={{ flex: 1 }}>
              <T v="corps" style={{ fontFamily: police.demi }}>{tr('Fixer un objectif', 'Set a goal')}</T>
              <T v="petit">{tr('Pour suivre votre progression et colorer vos variations.', 'To follow your progress and colour your changes.')}</T>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.pale} />
          </View>
        </Carte>
      ) : null}

      {/* cycle */}
      {phaseActuelle && (
        <Carte onPress={() => router.push('/cycle')} style={{ borderLeftWidth: 4, borderLeftColor: PHASE_INFO[phaseActuelle.phase].color }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: alpha(PHASE_INFO[phaseActuelle.phase].color, 0.16), alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="flower-outline" size={21} color={PHASE_INFO[phaseActuelle.phase].color} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="corps" style={{ fontFamily: police.demi }}>{tr(`Phase ${PHASE_INFO[phaseActuelle.phase].label.toLowerCase()}`, `${PHASE_INFO[phaseActuelle.phase].label} phase`)}</T>
              <T v="petit">
                {tr(`Jour ${phaseActuelle.jour} du cycle`, `Day ${phaseActuelle.jour} of your cycle`)}
                {dans !== null && dans > 0 ? tr(` · règles dans ${dans} ${pl(dans, 'jour', 'jours')}`, ` · period in ${dans} ${pl(dans, 'day', 'days')}`) : ''}
                {phaseActuelle.retard > 0 ? tr(` · ${phaseActuelle.retard} ${pl(phaseActuelle.retard, 'jour', 'jours')} de retard`, ` · ${phaseActuelle.retard} ${pl(phaseActuelle.retard, 'day', 'days')} late`) : ''}
              </T>
            </View>
          </View>
          {phaseActuelle.phase === 'luteal' && (
            <T v="petit" style={{ marginTop: 10 }}>{tr("Un peu de rétention d'eau est normale en ce moment : quelques centaines de grammes en plus ne veulent rien dire.", 'Some water retention is normal right now: a few hundred grams more mean nothing.')}</T>
          )}
        </Carte>
      )}

      {/* tendances */}
      {tendances.some((t) => t.v !== null) && (
        <Section titre={tr('Tendances', 'Trends')}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {tendances.map((t) => (
              <Carte key={t.libelle} style={{ flex: 1, padding: 14, gap: 6 }}>
                <T v="petit">{t.libelle}</T>
                {t.v === null ? (
                  <T v="h2" couleur={c.pale}>—</T>
                ) : (
                  <T v="h2" couleur={{ bien: c.bien, mal: c.mal, neutre: c.texte }[jugement(t.v, sens)]}>{signe(t.v)}</T>
                )}
                <T v="petit">kg</T>
              </Carte>
            ))}
          </View>
        </Section>
      )}

      {/* IMC */}
      {valeurImc && classe && (
        <Section titre={tr('IMC', 'BMI')}>
          <Carte>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T v="h2" style={{ fontSize: 26 }}>{nombre(valeurImc)}</T>
              <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, backgroundColor: alpha(classe.couleur, 0.15) }}>
                <Text style={{ fontFamily: police.demi, fontSize: 13, color: classe.couleur }}>{classe.libelle}</Text>
              </View>
            </View>
            <EchelleImc valeur={valeurImc} />
            <T v="petit" style={{ marginTop: 10 }}>
              {tr("Un repère général : l'IMC ne distingue pas les muscles de la graisse.", "A rough guide: BMI can't tell muscle from fat.")}
            </T>
          </Carte>
        </Section>
      )}
    </Ecran>
  );
}

function Raccourci({ icone, texte, onPress, couleur }: { icone: Icone; texte: string; onPress: () => void; couleur?: string }) {
  const { c } = useTheme();
  const col = couleur ?? c.accent;
  return (
    <Pressable
      onPress={() => { vibrer(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={texte}
      style={({ pressed }) => [
        { flex: 1, backgroundColor: c.surface, borderRadius: 18, paddingVertical: 14, alignItems: 'center', gap: 8, borderWidth: 0.5, borderColor: c.ligne },
        pressed && { opacity: 0.8 },
      ]}
    >
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: alpha(col, 0.14), alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icone} size={19} color={col} />
      </View>
      <Text numberOfLines={1} style={{ fontFamily: police.moyen, fontSize: 13, color: c.texte }}>{texte}</Text>
    </Pressable>
  );
}

/** Échelle de l'IMC de 15 à 40, avec les zones et un repère sur la valeur. */
function EchelleImc({ valeur }: { valeur: number }) {
  const { c } = useTheme();
  const min = 15;
  const max = 40;
  const pos = (v: number) => (Math.min(max, Math.max(min, v)) - min) / (max - min);
  const zones = [
    { de: 15, a: 18.5, col: CLASSES.maigreur.couleur },
    { de: 18.5, a: 25, col: CLASSES.normal.couleur },
    { de: 25, a: 30, col: CLASSES.surpoids.couleur },
    { de: 30, a: 40, col: CLASSES.obesite1.couleur },
  ];
  return (
    <View style={{ marginTop: 16 }}>
      <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2 }}>
        {zones.map((z) => (
          <View key={z.de} style={{ flex: z.a - z.de, backgroundColor: alpha(z.col, 0.55) }} />
        ))}
      </View>
      <View style={{ position: 'absolute', top: -4, left: `${pos(valeur) * 100}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: c.texte, borderWidth: 3, borderColor: c.surface }} />
      <View style={{ height: 14, marginTop: 6 }}>
        {[18.5, 25, 30].map((v) => (
          <Text key={v} style={{ position: 'absolute', left: `${pos(v) * 100}%`, marginLeft: -12, width: 24, textAlign: 'center', fontFamily: police.moyen, fontSize: 10.5, color: c.pale }}>
            {nombre(v, v % 1 ? 1 : 0)}
          </Text>
        ))}
      </View>
    </View>
  );
}
