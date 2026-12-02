import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { tr } from '@/constants/i18n';
import { PHASES_COULEURS } from '@/constants/theme';
import { chronologique, phase, REGLAGES_CYCLE, type InfoPhase } from '@/lib/calc';

// Types (le format des sauvegardes JSON reste compatible avec les versions précédentes)
export type Gender = 'male' | 'female';

export type CyclePhase = 'period' | 'follicular' | 'ovulation' | 'luteal';

export interface CycleSettings {
  cycleDuration: number; // 28 par défaut
  periodDuration: number; // 5 par défaut
}

export interface Profile {
  id: string;
  name: string;
  gender: Gender;
  height: number;
  birthDate?: string;
  targetWeight?: number;
  /** Poids au moment où l'objectif a été fixé : point de départ de la progression. */
  goalStartWeight?: number;
  cycleSettings?: CycleSettings;
}

export interface WeightEntry {
  id: string;
  profileId: string;
  weight: number;
  date: string;
}

export const MEASUREMENT_KEYS = ['waist', 'hips', 'chest', 'thighs', 'calves', 'arms'] as const;
export type MeasurementKey = (typeof MEASUREMENT_KEYS)[number];

export interface MeasurementEntry {
  id: string;
  profileId: string;
  date: string;
  waist?: number;
  hips?: number;
  chest?: number;
  thighs?: number;
  calves?: number;
  arms?: number;
}

export interface CycleEntry {
  id: string;
  profileId: string;
  startDate: string; // premier jour des règles
}

interface AppData {
  profiles: Profile[];
  activeProfileId: string | null;
  weightEntries: WeightEntry[];
  measurementEntries: MeasurementEntry[];
  cycleEntries: CycleEntry[];
}

const defaultData: AppData = {
  profiles: [],
  activeProfileId: null,
  weightEntries: [],
  measurementEntries: [],
  cycleEntries: [],
};

export const PHASE_INFO: Record<CyclePhase, { label: string; color: string; description: string }> = {
  period: { label: tr('Règles', 'Period'), color: PHASES_COULEURS.period, description: tr("L'énergie est souvent plus basse", 'Energy is often lower') },
  follicular: { label: tr('Folliculaire', 'Follicular'), color: PHASES_COULEURS.follicular, description: tr("Après les règles, l'énergie remonte", 'After your period, energy rising') },
  ovulation: { label: tr('Ovulation', 'Ovulation'), color: PHASES_COULEURS.ovulation, description: tr('Pic de fertilité', 'Peak fertility') },
  luteal: { label: tr('Lutéale', 'Luteal'), color: PHASES_COULEURS.luteal, description: tr("Avant les règles, rétention d'eau possible", 'Before your period, water retention possible') },
};

export const MEASUREMENT_LABELS: Record<MeasurementKey, string> = {
  waist: tr('Tour de taille', 'Waist'),
  hips: tr('Hanches', 'Hips'),
  chest: tr('Poitrine', 'Chest'),
  thighs: tr('Cuisses', 'Thighs'),
  calves: tr('Mollets', 'Calves'),
  arms: tr('Bras', 'Arms'),
};

type Mesures = Partial<Record<MeasurementKey, number>>;

interface AppContextType {
  data: AppData;
  isLoading: boolean;
  activeProfile: Profile | null;
  /** Données du profil actif, déjà filtrées et triées de la plus ancienne à la plus récente. */
  weights: WeightEntry[];
  measurements: MeasurementEntry[];
  cycles: CycleEntry[];
  cycleSettings: CycleSettings;
  addProfile: (profile: Omit<Profile, 'id'>) => void;
  updateProfile: (id: string, updates: Partial<Omit<Profile, 'id'>>) => void;
  setActiveProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  addWeightEntry: (weight: number, date?: string) => void;
  updateWeightEntry: (id: string, weight: number, date: string) => void;
  deleteWeightEntry: (id: string) => void;
  addMeasurementEntry: (m: Mesures, date?: string) => void;
  updateMeasurementEntry: (id: string, m: Mesures, date: string) => void;
  deleteMeasurementEntry: (id: string) => void;
  addCycleEntry: (startDate: string) => void;
  updateCycleEntry: (id: string, startDate: string) => void;
  deleteCycleEntry: (id: string) => void;
  updateCycleSettings: (settings: CycleSettings) => void;
  getCurrentPhase: () => InfoPhase | null;
  getPhaseForDate: (date: Date) => InfoPhase | null;
  exportData: () => string;
  importData: (jsonString: string) => boolean;
  resetAll: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const CLE = '@weighttrack';

/** Remet d'aplomb des données lues (ancienne version, fichier importé) ; null si inutilisables. */
function normaliser(brut: unknown): AppData | null {
  if (!brut || typeof brut !== 'object') return null;
  const d = brut as Partial<AppData>;
  if (!Array.isArray(d.profiles)) return null;
  const profiles = d.profiles.filter((p) => p && typeof p.id === 'string');
  const ids = new Set(profiles.map((p) => p.id));
  return {
    profiles,
    activeProfileId: d.activeProfileId && ids.has(d.activeProfileId) ? d.activeProfileId : profiles[0]?.id ?? null,
    weightEntries: Array.isArray(d.weightEntries) ? d.weightEntries.filter((e) => e && typeof e.weight === 'number') : [],
    measurementEntries: Array.isArray(d.measurementEntries) ? d.measurementEntries : [],
    cycleEntries: Array.isArray(d.cycleEntries) ? d.cycleEntries : [],
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(defaultData);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(CLE)
      .then((json) => {
        if (!json) return;
        try {
          const lu = normaliser(JSON.parse(json));
          if (lu) setData(lu);
        } catch {
          // données illisibles : on démarre à vide plutôt que de planter
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!isLoading) AsyncStorage.setItem(CLE, JSON.stringify(data)).catch(() => {});
  }, [data, isLoading]);

  const activeProfile = data.profiles.find((p) => p.id === data.activeProfileId) || null;
  const pid = activeProfile?.id;

  const weights = useMemo(() => chronologique(data.weightEntries.filter((e) => e.profileId === pid)), [data.weightEntries, pid]);
  const measurements = useMemo(() => chronologique(data.measurementEntries.filter((e) => e.profileId === pid)), [data.measurementEntries, pid]);
  const cycles = useMemo(() => data.cycleEntries.filter((c) => c.profileId === pid), [data.cycleEntries, pid]);
  const cycleSettings = activeProfile?.cycleSettings || REGLAGES_CYCLE;

  const addProfile = useCallback((profile: Omit<Profile, 'id'>) => {
    const p = { ...profile, id: generateId() };
    setData((prev) => ({ ...prev, profiles: [...prev.profiles, p], activeProfileId: p.id }));
  }, []);

  const updateProfile = useCallback((id: string, updates: Partial<Omit<Profile, 'id'>>) => {
    setData((prev) => ({ ...prev, profiles: prev.profiles.map((p) => (p.id === id ? { ...p, ...updates } : p)) }));
  }, []);

  const setActiveProfile = useCallback((id: string) => setData((prev) => ({ ...prev, activeProfileId: id })), []);

  const deleteProfile = useCallback((id: string) => {
    setData((prev) => {
      const profiles = prev.profiles.filter((p) => p.id !== id);
      return {
        ...prev,
        profiles,
        activeProfileId: prev.activeProfileId === id ? profiles[0]?.id ?? null : prev.activeProfileId,
        weightEntries: prev.weightEntries.filter((e) => e.profileId !== id),
        measurementEntries: prev.measurementEntries.filter((e) => e.profileId !== id),
        cycleEntries: prev.cycleEntries.filter((e) => e.profileId !== id),
      };
    });
  }, []);

  const addWeightEntry = useCallback((weight: number, date?: string) => {
    setData((prev) => {
      if (!prev.activeProfileId) return prev;
      const e: WeightEntry = { id: generateId(), profileId: prev.activeProfileId, weight, date: date || new Date().toISOString() };
      return { ...prev, weightEntries: [...prev.weightEntries, e] };
    });
  }, []);

  const updateWeightEntry = useCallback((id: string, weight: number, date: string) => {
    setData((prev) => ({ ...prev, weightEntries: prev.weightEntries.map((e) => (e.id === id ? { ...e, weight, date } : e)) }));
  }, []);

  const deleteWeightEntry = useCallback((id: string) => {
    setData((prev) => ({ ...prev, weightEntries: prev.weightEntries.filter((e) => e.id !== id) }));
  }, []);

  const addMeasurementEntry = useCallback((m: Mesures, date?: string) => {
    setData((prev) => {
      if (!prev.activeProfileId) return prev;
      const e: MeasurementEntry = { ...m, id: generateId(), profileId: prev.activeProfileId, date: date || new Date().toISOString() };
      return { ...prev, measurementEntries: [...prev.measurementEntries, e] };
    });
  }, []);

  const updateMeasurementEntry = useCallback((id: string, m: Mesures, date: string) => {
    setData((prev) => ({
      ...prev,
      measurementEntries: prev.measurementEntries.map((e) => (e.id === id ? { id: e.id, profileId: e.profileId, date, ...m } : e)),
    }));
  }, []);

  const deleteMeasurementEntry = useCallback((id: string) => {
    setData((prev) => ({ ...prev, measurementEntries: prev.measurementEntries.filter((e) => e.id !== id) }));
  }, []);

  const addCycleEntry = useCallback((startDate: string) => {
    setData((prev) => {
      if (!prev.activeProfileId) return prev;
      return { ...prev, cycleEntries: [...prev.cycleEntries, { id: generateId(), profileId: prev.activeProfileId, startDate }] };
    });
  }, []);

  const updateCycleEntry = useCallback((id: string, startDate: string) => {
    setData((prev) => ({ ...prev, cycleEntries: prev.cycleEntries.map((e) => (e.id === id ? { ...e, startDate } : e)) }));
  }, []);

  const deleteCycleEntry = useCallback((id: string) => {
    setData((prev) => ({ ...prev, cycleEntries: prev.cycleEntries.filter((e) => e.id !== id) }));
  }, []);

  const updateCycleSettings = useCallback((settings: CycleSettings) => {
    setData((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) => (p.id === prev.activeProfileId ? { ...p, cycleSettings: settings } : p)),
    }));
  }, []);

  const female = activeProfile?.gender === 'female';
  const getPhaseForDate = useCallback(
    (date: Date) => (female ? phase(date, cycles, cycleSettings) : null),
    [female, cycles, cycleSettings],
  );
  const getCurrentPhase = useCallback(() => getPhaseForDate(new Date()), [getPhaseForDate]);

  const exportData = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importData = useCallback((jsonString: string): boolean => {
    try {
      const d = normaliser(JSON.parse(jsonString));
      if (!d) return false;
      setData(d);
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetAll = useCallback(() => setData(defaultData), []);

  return (
    <AppContext.Provider
      value={{
        data, isLoading, activeProfile, weights, measurements, cycles, cycleSettings,
        addProfile, updateProfile, setActiveProfile, deleteProfile,
        addWeightEntry, updateWeightEntry, deleteWeightEntry,
        addMeasurementEntry, updateMeasurementEntry, deleteMeasurementEntry,
        addCycleEntry, updateCycleEntry, deleteCycleEntry, updateCycleSettings,
        getCurrentPhase, getPhaseForDate, exportData, importData, resetAll,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
