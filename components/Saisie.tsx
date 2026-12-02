import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { tr } from '@/constants/i18n';
import { alpha, police, useTheme } from '@/constants/theme';
import { MEASUREMENT_KEYS, MEASUREMENT_LABELS, useApp, type Gender, type MeasurementKey, type Profile } from '@/context/AppContext';
import { dateSaisie, lire, nombre } from '@/lib/format';
import { Bouton, Champ, ChoixJour, Feuille, Ligne, Segment, T, vibrer } from './ui';

type Demande =
  | { type: 'poids' | 'mesures' | 'regles'; id?: string }
  | { type: 'profils' }
  | { type: 'profil'; id?: string }
  | null;

const Ctx = createContext<(d: Demande) => void>(() => {});

/** Ouvre une feuille de saisie depuis n'importe quel écran : `ouvrir({ type: 'poids' })`. */
export const useSaisie = () => useContext(Ctx);

const confirmer = (titre: string, texte: string, ok: () => void) =>
  Alert.alert(titre, texte, [
    { text: tr('Annuler', 'Cancel'), style: 'cancel' },
    { text: tr('Supprimer', 'Delete'), style: 'destructive', onPress: ok },
  ]);

export function SaisieProvider({ children }: { children: ReactNode }) {
  const [demande, setDemande] = useState<Demande>(null);
  const fermer = () => setDemande(null);
  return (
    <Ctx.Provider value={setDemande}>
      {children}
      <FeuillePoids visible={demande?.type === 'poids'} id={demande && 'id' in demande ? demande.id : undefined} onFermer={fermer} />
      <FeuilleMesures visible={demande?.type === 'mesures'} id={demande && 'id' in demande ? demande.id : undefined} onFermer={fermer} />
      <FeuilleRegles visible={demande?.type === 'regles'} id={demande && 'id' in demande ? demande.id : undefined} onFermer={fermer} />
      <FeuilleProfils visible={demande?.type === 'profils'} onFermer={fermer} onProfil={(id) => setDemande({ type: 'profil', id })} />
      <Feuille
        visible={demande?.type === 'profil'}
        onFermer={fermer}
        titre={demande?.type === 'profil' && demande.id ? tr('Modifier le profil', 'Edit profile') : tr('Nouveau profil', 'New profile')}
      >
        {demande?.type === 'profil' && <FormulaireProfil key={demande.id ?? 'nouveau'} id={demande.id} onFini={fermer} />}
      </Feuille>
    </Ctx.Provider>
  );
}

// ---------- pesée ----------

const AJUSTEMENTS = [-0.5, -0.1, +0.1, +0.5];

function FeuillePoids({ visible, id, onFermer }: { visible: boolean; id?: string; onFermer: () => void }) {
  const { weights, addWeightEntry, updateWeightEntry, deleteWeightEntry } = useApp();
  const existante = id ? weights.find((w) => w.id === id) : undefined;
  const derniere = weights[weights.length - 1]?.weight;
  const [valeur, setValeur] = useState('');
  const [jour, setJour] = useState(new Date());

  useEffect(() => {
    if (!visible) return;
    const v = existante?.weight ?? derniere;
    setValeur(v !== undefined ? nombre(v) : '');
    setJour(existante ? new Date(existante.date) : new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, id]);

  const ajuster = (d: number) => {
    const n = lire(valeur);
    setValeur(nombre((isNaN(n) ? derniere ?? 70 : n) + d));
  };

  const enregistrer = () => {
    const w = lire(valeur);
    if (isNaN(w) || w < 20 || w > 400) {
      Alert.alert(tr('Poids invalide', 'Invalid weight'), tr('Entrez un poids entre 20 et 400 kg.', 'Enter a weight between 20 and 400 kg.'));
      return;
    }
    const date = existante && new Date(existante.date).toDateString() === jour.toDateString() ? existante.date : dateSaisie(jour);
    if (existante) updateWeightEntry(existante.id, Math.round(w * 10) / 10, date);
    else addWeightEntry(Math.round(w * 10) / 10, date);
    onFermer();
  };

  return (
    <Feuille
      visible={visible}
      onFermer={onFermer}
      titre={existante ? tr('Modifier la pesée', 'Edit weigh-in') : tr('Nouvelle pesée', 'New weigh-in')}
      pied={
        <>
          <Bouton texte={tr('Enregistrer', 'Save')} icone="checkmark" onPress={enregistrer} />
          {existante && (
            <Bouton
              texte={tr('Supprimer la pesée', 'Delete weigh-in')}
              icone="trash-outline"
              variante="danger"
              onPress={() => confirmer(tr('Supprimer la pesée ?', 'Delete this weigh-in?'), tr('Elle disparaîtra de vos courbes.', 'It will be removed from your charts.'), () => { deleteWeightEntry(existante.id); onFermer(); })}
            />
          )}
        </>
      }
    >
      <ChoixJour jour={jour} onChange={setJour} />
      <Champ valeur={valeur} onChange={setValeur} placeholder={nombre(70)} suffixe="kg" clavier="decimal-pad" grand autoFocus={!existante} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {AJUSTEMENTS.map((d) => (
          <Ajustement key={d} texte={`${d > 0 ? '+' : '−'}${nombre(Math.abs(d))}`} onPress={() => ajuster(d)} />
        ))}
      </View>
    </Feuille>
  );
}

function Ajustement({ texte, onPress }: { texte: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => { vibrer(); onPress(); }}
      accessibilityRole="button"
      style={({ pressed }) => [{ flex: 1, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}
    >
      <Text style={{ fontFamily: police.demi, fontSize: 15, color: c.accent }}>{texte}</Text>
    </Pressable>
  );
}

// ---------- mensurations ----------

function FeuilleMesures({ visible, id, onFermer }: { visible: boolean; id?: string; onFermer: () => void }) {
  const { measurements, addMeasurementEntry, updateMeasurementEntry, deleteMeasurementEntry } = useApp();
  const existante = id ? measurements.find((m) => m.id === id) : undefined;
  const [valeurs, setValeurs] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [jour, setJour] = useState(new Date());

  useEffect(() => {
    if (!visible) return;
    const v: Partial<Record<MeasurementKey, string>> = {};
    if (existante) MEASUREMENT_KEYS.forEach((k) => { if (existante[k]) v[k] = nombre(existante[k]!); });
    setValeurs(v);
    setJour(existante ? new Date(existante.date) : new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, id]);

  // la dernière valeur connue sert d'indication dans chaque champ
  const precedente = (k: MeasurementKey) => [...measurements].reverse().find((m) => m[k])?.[k];

  const enregistrer = () => {
    const m: Partial<Record<MeasurementKey, number>> = {};
    for (const k of MEASUREMENT_KEYS) {
      const s = valeurs[k];
      if (!s) continue;
      const n = lire(s);
      if (isNaN(n) || n <= 0 || n >= 300) {
        Alert.alert(tr('Mesure invalide', 'Invalid measurement'), `${MEASUREMENT_LABELS[k]} : ${tr('entre 1 et 300 cm.', 'between 1 and 300 cm.')}`);
        return;
      }
      m[k] = Math.round(n * 10) / 10;
    }
    if (!Object.keys(m).length) {
      Alert.alert(tr('Rien à enregistrer', 'Nothing to save'), tr('Entrez au moins une mesure.', 'Enter at least one measurement.'));
      return;
    }
    const date = existante && new Date(existante.date).toDateString() === jour.toDateString() ? existante.date : dateSaisie(jour);
    if (existante) updateMeasurementEntry(existante.id, m, date);
    else addMeasurementEntry(m, date);
    onFermer();
  };

  return (
    <Feuille
      visible={visible}
      onFermer={onFermer}
      titre={existante ? tr('Modifier les mensurations', 'Edit measurements') : tr('Nouvelles mensurations', 'New measurements')}
      pied={
        <>
          <Bouton texte={tr('Enregistrer', 'Save')} icone="checkmark" onPress={enregistrer} />
          {existante && (
            <Bouton
              texte={tr('Supprimer', 'Delete')}
              icone="trash-outline"
              variante="danger"
              onPress={() => confirmer(tr('Supprimer ces mensurations ?', 'Delete these measurements?'), tr('Toutes les mesures de ce jour seront supprimées.', 'All measurements from that day will be deleted.'), () => { deleteMeasurementEntry(existante.id); onFermer(); })}
            />
          )}
        </>
      }
    >
      <ChoixJour jour={jour} onChange={setJour} />
      <T v="petit">{tr('Remplissez seulement celles que vous avez prises.', 'Only fill in the ones you took.')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {MEASUREMENT_KEYS.map((k) => {
          const p = precedente(k);
          return (
            <View key={k} style={{ width: '47%', flexGrow: 1 }}>
              <Champ
                label={MEASUREMENT_LABELS[k]}
                valeur={valeurs[k] ?? ''}
                onChange={(s) => setValeurs((v) => ({ ...v, [k]: s }))}
                placeholder={p ? nombre(p) : '—'}
                suffixe="cm"
                clavier="decimal-pad"
              />
            </View>
          );
        })}
      </View>
    </Feuille>
  );
}

// ---------- règles ----------

function FeuilleRegles({ visible, id, onFermer }: { visible: boolean; id?: string; onFermer: () => void }) {
  const { cycles, addCycleEntry, updateCycleEntry, deleteCycleEntry } = useApp();
  const existante = id ? cycles.find((c) => c.id === id) : undefined;
  const [jour, setJour] = useState(new Date());

  useEffect(() => {
    if (visible) setJour(existante ? new Date(existante.startDate) : new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, id]);

  const enregistrer = () => {
    const date = dateSaisie(jour);
    const doublon = cycles.find((c) => c.id !== existante?.id && new Date(c.startDate).toDateString() === jour.toDateString());
    if (doublon) {
      Alert.alert(tr('Déjà noté', 'Already logged'), tr('Un début de règles est déjà noté ce jour-là.', 'A period start is already logged on that day.'));
      return;
    }
    if (existante) updateCycleEntry(existante.id, date);
    else addCycleEntry(date);
    onFermer();
  };

  return (
    <Feuille
      visible={visible}
      onFermer={onFermer}
      titre={existante ? tr('Modifier le début des règles', 'Edit period start') : tr('Début des règles', 'Period started')}
      pied={
        <>
          <Bouton texte={tr('Enregistrer', 'Save')} icone="checkmark" onPress={enregistrer} />
          {existante && (
            <Bouton
              texte={tr('Supprimer', 'Delete')}
              icone="trash-outline"
              variante="danger"
              onPress={() => confirmer(tr('Supprimer ce début de règles ?', 'Delete this period start?'), tr('Les prévisions seront recalculées.', 'Predictions will be updated.'), () => { deleteCycleEntry(existante.id); onFermer(); })}
            />
          )}
        </>
      }
    >
      <T v="petit">{tr('Le premier jour des règles. Les flèches permettent de remonter dans le temps.', 'The first day of your period. Use the arrows to go back in time.')}</T>
      <ChoixJour jour={jour} onChange={setJour} />
    </Feuille>
  );
}

// ---------- profils ----------

export const initiale = (nom: string) => nom.trim().charAt(0).toUpperCase() || '?';

export function Avatar({ profil, taille = 40 }: { profil: Profile; taille?: number }) {
  const { c } = useTheme();
  const col = profil.gender === 'female' ? '#EC5FA4' : c.accent;
  return (
    <View style={{ width: taille, height: taille, borderRadius: taille / 2, backgroundColor: alpha(col, 0.18), alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: police.gras, fontSize: taille * 0.42, color: col }}>{initiale(profil.name)}</Text>
    </View>
  );
}

function FeuilleProfils({ visible, onFermer, onProfil }: { visible: boolean; onFermer: () => void; onProfil: (id?: string) => void }) {
  const { data, activeProfile, setActiveProfile } = useApp();
  const { c } = useTheme();
  return (
    <Feuille
      visible={visible}
      onFermer={onFermer}
      titre={tr('Profils', 'Profiles')}
      pied={<Bouton texte={tr('Nouveau profil', 'New profile')} icone="person-add-outline" variante="secondaire" onPress={() => onProfil()} />}
    >
      <View>
        {data.profiles.map((p) => {
          const actif = p.id === activeProfile?.id;
          return (
            <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Pressable
                onPress={() => { vibrer(); setActiveProfile(p.id); onFermer(); }}
                accessibilityRole="button"
                accessibilityState={{ selected: actif }}
                style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }, pressed && { opacity: 0.6 }]}
              >
                <Avatar profil={p} taille={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: police.demi, fontSize: 16, color: c.texte }}>{p.name}</Text>
                  <Text style={{ fontFamily: police.normal, fontSize: 13, color: c.doux }}>
                    {`${p.height} cm`}{p.targetWeight ? ` · ${tr('objectif', 'goal')} ${nombre(p.targetWeight)} kg` : ''}
                  </Text>
                </View>
                {actif && <Ionicons name="checkmark-circle" size={22} color={c.accent} />}
              </Pressable>
              <Pressable onPress={() => onProfil(p.id)} hitSlop={8} accessibilityRole="button" accessibilityLabel={tr(`Modifier ${p.name}`, `Edit ${p.name}`)} style={{ padding: 8 }}>
                <Ionicons name="create-outline" size={20} color={c.doux} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </Feuille>
  );
}

/** Formulaire de profil : création (premier lancement, nouveau profil) ou modification. */
export function FormulaireProfil({ id, onFini }: { id?: string; onFini?: () => void }) {
  const { data, addProfile, updateProfile, deleteProfile } = useApp();
  const existant = id ? data.profiles.find((p) => p.id === id) : undefined;
  const [nom, setNom] = useState(existant?.name ?? '');
  const [sexe, setSexe] = useState<Gender>(existant?.gender ?? 'female');
  const [taille, setTaille] = useState(existant ? String(existant.height) : '');
  const [objectif, setObjectif] = useState(existant?.targetWeight ? nombre(existant.targetWeight) : '');

  const enregistrer = () => {
    if (!nom.trim()) {
      Alert.alert(tr('Prénom manquant', 'Missing name'), tr('Entrez un prénom.', 'Enter a name.'));
      return;
    }
    const t = lire(taille);
    if (isNaN(t) || t < 50 || t > 250) {
      Alert.alert(tr('Taille invalide', 'Invalid height'), tr('Entrez une taille entre 50 et 250 cm.', 'Enter a height between 50 and 250 cm.'));
      return;
    }
    const o = objectif.trim() ? lire(objectif) : undefined;
    if (o !== undefined && (isNaN(o) || o < 20 || o > 400)) {
      Alert.alert(tr('Objectif invalide', 'Invalid goal'), tr('Entrez un poids entre 20 et 400 kg, ou laissez vide.', 'Enter a weight between 20 and 400 kg, or leave it empty.'));
      return;
    }
    const cible = o !== undefined ? Math.round(o * 10) / 10 : undefined;
    // nouvel objectif : la progression part du poids du moment
    const pesees = id ? data.weightEntries.filter((w) => w.profileId === id) : [];
    const actuel = pesees.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0]?.weight;
    const depart = cible === undefined ? undefined : cible === existant?.targetWeight ? existant?.goalStartWeight ?? actuel : actuel;
    const champs = { name: nom.trim(), gender: sexe, height: Math.round(t), targetWeight: cible, goalStartWeight: depart };
    if (existant) updateProfile(existant.id, champs);
    else addProfile(champs);
    onFini?.();
  };

  return (
    <View style={{ gap: 16 }}>
      <Champ label={tr('Prénom', 'Name')} valeur={nom} onChange={setNom} placeholder={tr('Prénom', 'Name')} autoFocus={!existant} />
      <View style={{ gap: 6 }}>
        <T v="petit">{tr('Sexe (pour le suivi du cycle)', 'Sex (for cycle tracking)')}</T>
        <Segment
          options={[{ id: 'female', libelle: tr('Femme', 'Female') }, { id: 'male', libelle: tr('Homme', 'Male') }]}
          valeur={sexe}
          onChange={setSexe}
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Champ label={tr('Taille', 'Height')} valeur={taille} onChange={setTaille} placeholder="170" suffixe="cm" clavier="number-pad" />
        </View>
        <View style={{ flex: 1 }}>
          <Champ label={tr('Objectif (facultatif)', 'Goal (optional)')} valeur={objectif} onChange={setObjectif} placeholder="—" suffixe="kg" clavier="decimal-pad" />
        </View>
      </View>
      <Bouton texte={existant ? tr('Enregistrer', 'Save') : tr('Créer le profil', 'Create profile')} icone="checkmark" onPress={enregistrer} />
      {existant && (
        <Bouton
          texte={tr('Supprimer ce profil', 'Delete this profile')}
          icone="trash-outline"
          variante="danger"
          onPress={() =>
            confirmer(
              tr(`Supprimer ${existant.name} ?`, `Delete ${existant.name}?`),
              tr('Le profil et toutes ses pesées, mensurations et cycles seront supprimés.', 'The profile and all its weigh-ins, measurements and cycles will be deleted.'),
              () => { deleteProfile(existant.id); onFini?.(); },
            )
          }
        />
      )}
    </View>
  );
}

/** Ligne « profil actif » réutilisable (réglages). */
export function LigneProfil({ onPress }: { onPress: () => void }) {
  const { activeProfile } = useApp();
  if (!activeProfile) return null;
  return <Ligne icone="person-outline" titre={activeProfile.name} detail={`${activeProfile.height} cm`} onPress={onPress} chevron derniere />;
}
