import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { tr } from '@/constants/i18n';
import { useTheme } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { Avatar, useSaisie } from './Saisie';
import { T, vibrer } from './ui';

/** En-tête des onglets : le profil actif (touche pour changer), le titre, et des actions à droite. */
export function EnTete({ titre, sousTitre, droite }: { titre: string; sousTitre?: string; droite?: ReactNode }) {
  const { activeProfile, data } = useApp();
  const ouvrir = useSaisie();
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 6 }}>
      {activeProfile && (
        <Pressable
          onPress={() => { vibrer(); ouvrir({ type: 'profils' }); }}
          accessibilityRole="button"
          accessibilityLabel={tr(`Profil : ${activeProfile.name}. Changer de profil`, `Profile: ${activeProfile.name}. Switch profile`)}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center' }, pressed && { opacity: 0.7 }]}
        >
          <Avatar profil={activeProfile} taille={42} />
          {data.profiles.length > 1 && (
            <View style={{ position: 'absolute', right: -4, bottom: -2, backgroundColor: c.fond, borderRadius: 9 }}>
              <Ionicons name="chevron-down-circle" size={18} color={c.doux} />
            </View>
          )}
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        <T v="titre" numberOfLines={1}>{titre}</T>
        {sousTitre ? <T v="petit" numberOfLines={1}>{sousTitre}</T> : null}
      </View>
      {droite}
    </View>
  );
}
