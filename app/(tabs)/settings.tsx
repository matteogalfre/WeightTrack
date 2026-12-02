import Ionicons from '@expo/vector-icons/Ionicons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Linking, Platform, View } from 'react-native';
import { EnTete } from '@/components/EnTete';
import { Avatar, useSaisie } from '@/components/Saisie';
import { Carte, Ecran, Feuille, Ligne, Section, T } from '@/components/ui';
import { enFrancais, locale, pl, tr } from '@/constants/i18n';
import { useTheme } from '@/constants/theme';
import { PHASE_INFO, useApp } from '@/context/AppContext';
import { phase as phaseDe, REGLAGES_CYCLE } from '@/lib/calc';
import { nombre } from '@/lib/format';
import appJson from '../../app.json';

const REPO = 'https://github.com/matteogalfre/WeightTrack';

type Format = 'json' | 'csv_weight' | 'csv_measurements' | 'csv_cycles';

export default function Reglages() {
  const { data, activeProfile, exportData, importData, resetAll } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();
  const [exporter, setExporter] = useState(false);

  const partager = async (contenu: string, nom: string, mime: string) => {
    if (Platform.OS === 'web') {
      const url = URL.createObjectURL(new Blob([contenu], { type: mime }));
      const a = document.createElement('a');
      a.href = url;
      a.download = nom;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const uri = FileSystem.cacheDirectory + nom;
    await FileSystem.writeAsStringAsync(uri, contenu, { encoding: FileSystem.EncodingType.UTF8 });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: mime === 'application/json' ? 'application/octet-stream' : mime,
        dialogTitle: tr('Exporter', 'Export'),
        UTI: mime === 'application/json' ? 'public.json' : 'public.comma-separated-values-text',
      });
    } else {
      Alert.alert(tr('Fichier enregistré', 'File saved'), nom);
    }
  };

  const nomProfil = (id: string) => data.profiles.find((p) => p.id === id)?.name || tr('Inconnu', 'Unknown');

  // la phase d'une pesée se calcule avec les cycles et réglages de son propre profil
  const phasePour = (profileId: string, date: string) => {
    const p = data.profiles.find((x) => x.id === profileId);
    if (p?.gender !== 'female') return '';
    const ph = phaseDe(new Date(date), data.cycleEntries.filter((e) => e.profileId === profileId), p.cycleSettings || REGLAGES_CYCLE);
    return ph ? PHASE_INFO[ph.phase].label : '';
  };

  const csvPoids = () => {
    const tete = enFrancais ? ['Date', 'Heure', 'Profil', 'Poids (kg)', 'Phase du cycle'] : ['Date', 'Time', 'Profile', 'Weight (kg)', 'Cycle phase'];
    const lignes = [...data.weightEntries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((e) => {
        const d = new Date(e.date);
        return [
          d.toLocaleDateString(locale),
          d.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
          nomProfil(e.profileId),
          e.weight.toFixed(1),
          phasePour(e.profileId, e.date),
        ].join(';');
      });
    return [tete.join(';'), ...lignes].join('\n');
  };

  const csvMesures = () => {
    const tete = enFrancais
      ? ['Date', 'Profil', 'Tour de taille (cm)', 'Hanches (cm)', 'Poitrine (cm)', 'Cuisses (cm)', 'Mollets (cm)', 'Bras (cm)']
      : ['Date', 'Profile', 'Waist (cm)', 'Hips (cm)', 'Chest (cm)', 'Thighs (cm)', 'Calves (cm)', 'Arms (cm)'];
    const lignes = [...data.measurementEntries]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((e) => [new Date(e.date).toLocaleDateString(locale), nomProfil(e.profileId), e.waist ?? '', e.hips ?? '', e.chest ?? '', e.thighs ?? '', e.calves ?? '', e.arms ?? ''].join(';'));
    return [tete.join(';'), ...lignes].join('\n');
  };

  const csvCycles = () => {
    const tete = enFrancais ? ['Début des règles', 'Profil', 'Durée du cycle (jours)'] : ['Period start', 'Profile', 'Cycle length (days)'];
    const tries = [...data.cycleEntries].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    const lignes = tries.map((e, i) => {
      // le cycle suivant du même profil, pas celui d'un autre profil
      const suivant = tries.slice(0, i).reverse().find((x) => x.profileId === e.profileId);
      const duree = suivant ? Math.round((new Date(suivant.startDate).getTime() - new Date(e.startDate).getTime()) / 86400000) : '';
      return [new Date(e.startDate).toLocaleDateString(locale), nomProfil(e.profileId), duree].join(';');
    });
    return [tete.join(';'), ...lignes].join('\n');
  };

  const lancerExport = (f: Format) => {
    setExporter(false);
    const jour = new Date().toISOString().split('T')[0];
    let contenu: string;
    try {
      contenu = f === 'json' ? exportData() : f === 'csv_weight' ? csvPoids() : f === 'csv_measurements' ? csvMesures() : csvCycles();
    } catch {
      Alert.alert(tr('Erreur', 'Error'), tr('Impossible de préparer les données.', 'Could not prepare the data.'));
      return;
    }
    const nom =
      f === 'json' ? `weighttrack_backup_${jour}.json`
        : f === 'csv_weight' ? tr(`weighttrack_poids_${jour}.csv`, `weighttrack_weight_${jour}.csv`)
          : f === 'csv_measurements' ? tr(`weighttrack_mensurations_${jour}.csv`, `weighttrack_measurements_${jour}.csv`)
            : `weighttrack_cycles_${jour}.csv`;
    // laisse la feuille se fermer avant d'ouvrir le partage d'Android
    setTimeout(() => {
      partager(contenu, nom, f === 'json' ? 'application/json' : 'text/csv').catch(() =>
        Alert.alert(tr('Erreur', 'Error'), tr('Impossible de partager le fichier.', 'Could not share the file.')),
      );
    }, 350);
  };

  const importer = async () => {
    try {
      const r = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (r.canceled) return;
      const f = r.assets[0];
      const texte = Platform.OS === 'web' ? await (await fetch(f.uri)).text() : await FileSystem.readAsStringAsync(f.uri, { encoding: FileSystem.EncodingType.UTF8 });
      Alert.alert(tr('Restaurer cette sauvegarde ?', 'Restore this backup?'), tr('Elle remplacera toutes les données actuelles de l’app.', 'It will replace all the data currently in the app.'), [
        { text: tr('Annuler', 'Cancel'), style: 'cancel' },
        {
          text: tr('Restaurer', 'Restore'),
          style: 'destructive',
          onPress: () => {
            if (importData(texte)) Alert.alert(tr('Sauvegarde restaurée', 'Backup restored'));
            else Alert.alert(tr('Fichier illisible', 'Unreadable file'), tr("Ce n'est pas une sauvegarde WeightTrack valide.", 'This is not a valid WeightTrack backup.'));
          },
        },
      ]);
    } catch {
      Alert.alert(tr('Erreur', 'Error'), tr("Impossible d'ouvrir le fichier.", 'Could not open the file.'));
    }
  };

  const toutSupprimer = () =>
    Alert.alert(tr('Tout supprimer ?', 'Delete everything?'), tr('Tous les profils et toutes les données seront effacés. Impossible de revenir en arrière.', 'All profiles and all data will be erased. This cannot be undone.'), [
      { text: tr('Annuler', 'Cancel'), style: 'cancel' },
      { text: tr('Tout supprimer', 'Delete everything'), style: 'destructive', onPress: resetAll },
    ]);

  const lien = (url: string) => Linking.openURL(url).catch(() => {});
  const nbCycles = data.cycleEntries.length;
  const nbP = data.weightEntries.length;
  const nbM = data.measurementEntries.length;

  return (
    <Ecran entete={<EnTete titre={tr('Réglages', 'Settings')} />}>
      {activeProfile && (
        <Section titre={tr('Profil', 'Profile')}>
          <Carte style={{ paddingVertical: 4 }}>
            <Ligne
              titre={activeProfile.name}
              detail={`${activeProfile.height} cm${activeProfile.targetWeight ? ` · ${tr('objectif', 'goal')} ${nombre(activeProfile.targetWeight)} kg` : ''}`}
              avant={<Avatar profil={activeProfile} taille={38} />}
              onPress={() => ouvrir({ type: 'profil', id: activeProfile.id })}
              chevron
            />
            <Ligne icone="people-outline" titre={tr('Changer de profil', 'Switch profile')} detail={tr(`${data.profiles.length} ${pl(data.profiles.length, 'profil', 'profils')} sur ce téléphone`, `${data.profiles.length} ${pl(data.profiles.length, 'profile', 'profiles')} on this phone`)} onPress={() => ouvrir({ type: 'profils' })} chevron derniere />
          </Carte>
        </Section>
      )}

      <Section titre={tr('Vos données', 'Your data')}>
        <Carte style={{ paddingVertical: 4 }}>
          <Ligne icone="share-outline" titre={tr('Exporter', 'Export')} detail={tr('Sauvegarde complète ou tableaux CSV', 'Full backup or CSV spreadsheets')} onPress={() => setExporter(true)} chevron />
          <Ligne icone="download-outline" titre={tr('Restaurer une sauvegarde', 'Restore a backup')} detail={tr('Fichier JSON exporté depuis WeightTrack', 'A JSON file exported from WeightTrack')} onPress={importer} chevron derniere />
        </Carte>
        <T v="petit" style={{ paddingHorizontal: 4 }}>
          {tr(
            `${nbP} ${pl(nbP, 'pesée', 'pesées')}, ${nbM} ${pl(nbM, 'relevé', 'relevés')} de mensurations${nbCycles ? `, ${nbCycles} ${pl(nbCycles, 'cycle', 'cycles')}` : ''}. Tout reste sur ce téléphone : aucune donnée n'est envoyée.`,
            `${nbP} ${pl(nbP, 'weigh-in', 'weigh-ins')}, ${nbM} measurement ${pl(nbM, 'entry', 'entries')}${nbCycles ? `, ${nbCycles} ${pl(nbCycles, 'cycle', 'cycles')}` : ''}. Everything stays on this phone: nothing is sent anywhere.`,
          )}
        </T>
      </Section>

      <Section titre={tr('Langue', 'Language')}>
        <Carte style={{ paddingVertical: 4 }}>
          <Ligne
            icone="language-outline"
            titre={tr("Langue de l'app", 'App language')}
            detail={`${enFrancais ? 'Français' : 'English'} · ${tr('à changer dans les réglages Android', 'change it in Android settings')}`}
            onPress={() => Linking.openSettings().catch(() => {})}
            chevron
            derniere
          />
        </Carte>
      </Section>

      <Section titre={tr('À propos', 'About')}>
        <Carte style={{ paddingVertical: 4 }}>
          <Ligne icone="star-outline" couleur="#F2A33A" titre={tr('Mettre une étoile sur GitHub', 'Star it on GitHub')} detail={tr("Ça aide d'autres personnes à trouver l'app", 'It helps other people find the app')} onPress={() => lien(REPO)} chevron />
          <Ligne icone="bug-outline" titre={tr('Signaler un bug ou proposer une idée', 'Report a bug or suggest an idea')} onPress={() => lien(`${REPO}/issues/new/choose`)} chevron />
          <Ligne icone="globe-outline" titre={tr('Aider à traduire', 'Help translate')} detail={tr("En français et en anglais pour l'instant", 'In English and French for now')} onPress={() => lien(`${REPO}/issues/new/choose`)} chevron />
          <Ligne icone="document-text-outline" titre={tr('Licence', 'License')} detail={tr('GPL-3.0, logiciel libre', 'GPL-3.0, free software')} onPress={() => lien(`${REPO}/blob/main/LICENSE`)} chevron derniere />
        </Carte>
      </Section>

      <Section titre={tr('Zone sensible', 'Danger zone')}>
        <Carte style={{ paddingVertical: 4 }}>
          <Ligne icone="trash-outline" couleur={c.mal} titre={tr('Tout supprimer', 'Delete everything')} detail={tr('Profils, pesées, mensurations et cycles', 'Profiles, weigh-ins, measurements and cycles')} onPress={toutSupprimer} derniere />
        </Carte>
      </Section>

      <View style={{ alignItems: 'center', gap: 6, marginTop: 10 }}>
        <Ionicons name="shield-checkmark-outline" size={18} color={c.bien} />
        <T v="petit" style={{ textAlign: 'center' }}>{`WeightTrack ${appJson.expo.version}`}</T>
      </View>

      <Feuille visible={exporter} onFermer={() => setExporter(false)} titre={tr('Exporter', 'Export')}>
        <View>
          <Ligne icone="save-outline" titre={tr('Sauvegarde complète (JSON)', 'Full backup (JSON)')} detail={tr('Pour restaurer plus tard ou sur un autre téléphone', 'To restore later or on another phone')} onPress={() => lancerExport('json')} chevron />
          <Ligne icone="scale-outline" titre={tr('Pesées (CSV)', 'Weigh-ins (CSV)')} detail={tr('Pour Excel ou Google Sheets', 'For Excel or Google Sheets')} onPress={() => lancerExport('csv_weight')} chevron />
          <Ligne icone="resize-outline" titre={tr('Mensurations (CSV)', 'Measurements (CSV)')} detail={tr('Pour Excel ou Google Sheets', 'For Excel or Google Sheets')} onPress={() => lancerExport('csv_measurements')} chevron derniere={nbCycles === 0} />
          {nbCycles > 0 && (
            <Ligne icone="water-outline" couleur={PHASE_INFO.period.color} titre={tr('Cycles (CSV)', 'Cycles (CSV)')} detail={tr('Pour un suivi médical', 'For a medical follow-up')} onPress={() => lancerExport('csv_cycles')} chevron derniere />
          )}
        </View>
      </Feuille>
    </Ecran>
  );
}
