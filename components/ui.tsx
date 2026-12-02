import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '@/constants/i18n';
import { alpha, police, rayon, useTheme } from '@/constants/theme';
import { joursEntre } from '@/lib/calc';
import { jourRelatif } from '@/lib/format';

export type Icone = ComponentProps<typeof Ionicons>['name'];

export const vibrer = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

// ---------- texte ----------

type VarianteTexte = 'titre' | 'h2' | 'corps' | 'petit' | 'label' | 'chiffre';

export function T({ v = 'corps', style, children, numberOfLines, couleur }: {
  v?: VarianteTexte; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number; couleur?: string;
}) {
  const { c } = useTheme();
  const base: Record<VarianteTexte, TextStyle> = {
    titre: { fontFamily: police.gras, fontSize: 28, letterSpacing: -0.6, color: c.texte },
    h2: { fontFamily: police.demi, fontSize: 18, letterSpacing: -0.2, color: c.texte },
    corps: { fontFamily: police.normal, fontSize: 15, color: c.texte },
    petit: { fontFamily: police.normal, fontSize: 13, color: c.doux, lineHeight: 18 },
    label: { fontFamily: police.demi, fontSize: 12, color: c.doux, letterSpacing: 0.6, textTransform: 'uppercase' },
    chiffre: { fontFamily: police.gras, fontSize: 40, letterSpacing: -1.2, color: c.texte },
  };
  return (
    <Text numberOfLines={numberOfLines} style={[base[v], couleur ? { color: couleur } : null, style]}>
      {children}
    </Text>
  );
}

// ---------- écran ----------

/** Fond d'écran défilant, avec la place de la barre d'onglets en bas. */
export function Ecran({ children, entete }: { children: ReactNode; entete?: ReactNode }) {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.fond }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: ins.top + 8, paddingHorizontal: 18, paddingBottom: 120, gap: 14 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {entete}
        {children}
      </ScrollView>
    </View>
  );
}

export function Carte({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  const { c } = useTheme();
  const s: ViewStyle = { backgroundColor: c.surface, borderRadius: rayon.grand, padding: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: c.ligne };
  if (!onPress) return <View style={[s, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s, pressed && { opacity: 0.85 }, style]}>
      {children}
    </Pressable>
  );
}

export function Section({ titre, action, children }: { titre: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 10, marginTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <T v="label">{titre}</T>
        {action}
      </View>
      {children}
    </View>
  );
}

// ---------- boutons ----------

export function Bouton({ texte, onPress, icone, variante = 'primaire', style, desactive }: {
  texte: string; onPress: () => void; icone?: Icone; variante?: 'primaire' | 'secondaire' | 'danger'; style?: StyleProp<ViewStyle>; desactive?: boolean;
}) {
  const { c } = useTheme();
  const fond = variante === 'primaire' ? c.accent : variante === 'danger' ? alpha(c.mal, 0.12) : c.surface2;
  const encre = variante === 'primaire' ? c.surAccent : variante === 'danger' ? c.mal : c.texte;
  return (
    <Pressable
      onPress={() => { vibrer(); onPress(); }}
      disabled={desactive}
      accessibilityRole="button"
      accessibilityLabel={texte}
      style={({ pressed }) => [
        { height: 54, borderRadius: 27, backgroundColor: fond, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 20 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        desactive && { opacity: 0.4 },
        style,
      ]}
    >
      {icone && <Ionicons name={icone} size={20} color={encre} />}
      <Text style={{ fontFamily: police.demi, fontSize: 16, color: encre }}>{texte}</Text>
    </Pressable>
  );
}

export function Rond({ icone, onPress, libelle, taille = 40, plein, couleur }: {
  icone: Icone; onPress: () => void; libelle: string; taille?: number; plein?: boolean; couleur?: string;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      onPress={() => { vibrer(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={libelle}
      hitSlop={6}
      style={({ pressed }) => [
        { width: taille, height: taille, borderRadius: taille / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: plein ? c.accent : c.surface2 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name={icone} size={taille * 0.5} color={couleur ?? (plein ? c.surAccent : c.texte)} />
    </Pressable>
  );
}

/** Choix exclusif en pastilles (périodes, types…). */
export function Segment<K extends string>({ options, valeur, onChange, style }: {
  options: { id: K; libelle: string }[]; valeur: K; onChange: (k: K) => void; style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  return (
    <View style={[{ flexDirection: 'row', backgroundColor: c.surface2, borderRadius: 14, padding: 4 }, style]} accessibilityRole="radiogroup">
      {options.map((o) => {
        const actif = o.id === valeur;
        return (
          <Pressable
            key={o.id}
            onPress={() => { vibrer(); onChange(o.id); }}
            accessibilityRole="radio"
            accessibilityState={{ selected: actif, checked: actif }}
            style={{ flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center', backgroundColor: actif ? c.surface : 'transparent' }}
          >
            <Text numberOfLines={1} style={{ fontFamily: actif ? police.demi : police.moyen, fontSize: 13.5, color: actif ? c.texte : c.doux }}>{o.libelle}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Pastille de sélection, avec sa couleur quand elle est choisie. */
export function Puce({ texte, actif, couleur, onPress }: { texte: string; actif: boolean; couleur?: string; onPress: () => void }) {
  const { c } = useTheme();
  const col = couleur ?? c.accent;
  return (
    <Pressable
      onPress={() => { vibrer(); onPress(); }}
      accessibilityRole="button"
      accessibilityState={{ selected: actif }}
      style={{ paddingHorizontal: 14, height: 34, borderRadius: 17, justifyContent: 'center', backgroundColor: actif ? alpha(col, 0.18) : c.surface2, borderWidth: 1, borderColor: actif ? col : 'transparent' }}
    >
      <Text style={{ fontFamily: police.moyen, fontSize: 13.5, color: actif ? col : c.doux }}>{texte}</Text>
    </Pressable>
  );
}

/** Ligne de liste : icône dans un carré teinté, titre, détail, et ce qu'on veut à droite. */
export function Ligne({ icone, avant, couleur, titre, detail, droite, onPress, chevron, derniere }: {
  icone?: Icone; avant?: ReactNode; couleur?: string; titre: string; detail?: string; droite?: ReactNode; onPress?: () => void; chevron?: boolean; derniere?: boolean;
}) {
  const { c } = useTheme();
  const col = couleur ?? c.accent;
  const contenu = (
    <>
      {avant}
      {icone && (
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: alpha(col, 0.14), alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icone} size={19} color={col} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: police.moyen, fontSize: 15.5, color: c.texte }}>{titre}</Text>
        {detail ? <Text style={{ fontFamily: police.normal, fontSize: 13, color: c.doux }}>{detail}</Text> : null}
      </View>
      {droite}
      {chevron && <Ionicons name="chevron-forward" size={18} color={c.pale} />}
    </>
  );
  const s: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: derniere ? 0 : StyleSheet.hairlineWidth, borderBottomColor: c.ligne };
  if (!onPress) return <View style={s}>{contenu}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s, pressed && { opacity: 0.6 }]}>
      {contenu}
    </Pressable>
  );
}

// ---------- saisie ----------

export function Champ({ label, valeur, onChange, placeholder, suffixe, clavier = 'default', autoFocus, grand }: {
  label?: string; valeur: string; onChange: (s: string) => void; placeholder?: string; suffixe?: string;
  clavier?: 'default' | 'decimal-pad' | 'number-pad'; autoFocus?: boolean; grand?: boolean;
}) {
  const { c } = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <T v="petit">{label}</T> : null}
      <View
        style={{
          flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface2, borderRadius: rayon.moyen,
          borderWidth: 1.5, borderColor: focus ? c.accent : 'transparent', paddingHorizontal: 16,
        }}
      >
        <TextInput
          value={valeur}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={c.pale}
          keyboardType={clavier}
          autoFocus={autoFocus}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          selectionColor={c.accent}
          accessibilityLabel={label}
          style={{
            flex: 1, minWidth: 0, color: c.texte, paddingVertical: grand ? 14 : 13,
            fontFamily: grand ? police.gras : police.moyen, fontSize: grand ? 40 : 16, textAlign: grand ? 'center' : 'left',
            paddingHorizontal: grand ? 44 : 0,
          }}
        />
        {suffixe ? (
          <Text style={[{ fontFamily: police.moyen, fontSize: grand ? 20 : 15, color: c.doux }, grand && { position: 'absolute', right: 20 }]}>{suffixe}</Text>
        ) : null}
      </View>
    </View>
  );
}

/** Choix du jour : flèches de part et d'autre, pas de date dans le futur. */
export function ChoixJour({ jour, onChange }: { jour: Date; onChange: (d: Date) => void }) {
  const { c } = useTheme();
  const decaler = (n: number) => {
    const d = new Date(jour);
    d.setDate(d.getDate() + n);
    onChange(d);
  };
  const aujourdhui = joursEntre(jour, new Date()) <= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface2, borderRadius: rayon.moyen, padding: 6 }}>
      <Rond icone="chevron-back" libelle={tr('Jour précédent', 'Previous day')} onPress={() => decaler(-1)} />
      <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
        <Ionicons name="calendar-outline" size={14} color={c.doux} />
        <Text style={{ fontFamily: police.demi, fontSize: 15, color: c.texte }}>{jourRelatif(jour)}</Text>
      </View>
      {aujourdhui ? <View style={{ width: 40 }} /> : <Rond icone="chevron-forward" libelle={tr('Jour suivant', 'Next day')} onPress={() => decaler(1)} />}
    </View>
  );
}

// ---------- feuille du bas ----------

export function Feuille({ visible, onFermer, titre, children, pied }: {
  visible: boolean; onFermer: () => void; titre?: string; children: ReactNode; pied?: ReactNode;
}) {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  const fond = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fond, { toValue: visible ? 1 : 0, duration: 220, useNativeDriver: true }).start();
  }, [visible, fond]);
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onFermer} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onFermer} accessibilityLabel={tr('Fermer', 'Close')}>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.voile, opacity: fond }]} />
        </Pressable>
        <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, maxHeight: '90%', paddingBottom: ins.bottom + 16 }}>
          <View style={{ alignItems: 'center', paddingTop: 10 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.ligne }} />
          </View>
          {titre ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 }}>
              <T v="h2">{titre}</T>
              <Rond icone="close" libelle={tr('Fermer', 'Close')} taille={34} onPress={onFermer} />
            </View>
          ) : null}
          <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {pied ? <View style={{ paddingHorizontal: 20, gap: 10 }}>{pied}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---------- divers ----------

export function Vide({ icone, titre, texte, action }: { icone: Icone; titre: string; texte?: string; action?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 12 }}>
      <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.accentDoux, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <Ionicons name={icone} size={28} color={c.accent} />
      </View>
      <T v="h2" style={{ textAlign: 'center' }}>{titre}</T>
      {texte ? <T v="petit" style={{ textAlign: 'center' }}>{texte}</T> : null}
      {action ? <View style={{ marginTop: 8, alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

/** Pastille colorée « +0,4 kg » : verte, rouge ou neutre selon l'objectif. */
export function Variation({ texte, jugement, petit }: { texte: string; jugement: 'bien' | 'mal' | 'neutre'; petit?: boolean }) {
  const { c } = useTheme();
  const col = jugement === 'bien' ? c.bien : jugement === 'mal' ? c.mal : c.doux;
  return (
    <View style={{ paddingHorizontal: petit ? 8 : 10, paddingVertical: petit ? 3 : 5, borderRadius: 10, backgroundColor: jugement === 'neutre' ? c.surface2 : alpha(col, 0.14) }}>
      <Text style={{ fontFamily: police.demi, fontSize: petit ? 12.5 : 13.5, color: col }}>{texte}</Text>
    </View>
  );
}

export function Barre({ p, couleur }: { p: number; couleur?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: c.surface2, overflow: 'hidden' }}>
      <View style={{ width: `${Math.round(Math.max(0, Math.min(1, p)) * 100)}%`, height: '100%', borderRadius: 5, backgroundColor: couleur ?? c.accent }} />
    </View>
  );
}
