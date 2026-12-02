import { router } from 'expo-router';
import { View } from 'react-native';
import { Bouton, Vide } from '@/components/ui';
import { tr } from '@/constants/i18n';
import { useTheme } from '@/constants/theme';

export default function Introuvable() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.fond, justifyContent: 'center', padding: 24 }}>
      <Vide
        icone="help-circle-outline"
        titre={tr("Cet écran n'existe pas", "This screen doesn't exist")}
        action={<Bouton texte={tr("Retour à l'accueil", 'Back to home')} icone="home-outline" onPress={() => router.replace('/')} />}
      />
    </View>
  );
}
