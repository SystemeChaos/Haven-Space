import { readMaybeEncrypted, writeMaybeEncrypted } from './vaultStorage';

export const MOODS_KEY = 'haven_moods';

export interface MoodEntry { id: string; alterId: string; systemId: string; at: number; emotion: string; note?: string }

export type Quadrant = 'yellow' | 'red' | 'blue' | 'green' | 'blur';
/** face = « yeux sourcils bouche détail » (voir MoodFace.tsx) */
export interface Emotion { id: string; q: Quadrant; fr: string; en: string; face: string }

// « fr|en|visage » — l'ordre fixe les identifiants enregistrés : ajouter à la fin seulement.
const RAW: Record<Quadrant, string> = {
  yellow: 'Joie|Joy|arc - grin blush;Enthousiasme|Enthusiasm|star - grin -;Excitation|Excitement|wide up open spark;Amusement|Amusement|wink - tongue -;Fierté|Pride|arc up smirk -;Motivation|Motivation|dot angry grin -;Curiosité|Curiosity|side oneup o -;Inspiration|Inspiration|up - smile bulb;Émerveillement|Wonder|star up o spark;Confiance|Confidence|dot flat smirk -;Espoir|Hope|up up smile spark;Optimisme|Optimism|wink up grin -',
  red: 'Colère|Anger|dot angry frown -;Rage|Rage|x angry yell steam;Frustration|Frustration|dot angry grit -;Agacement|Annoyance|side flat flat -;Stress|Stress|wide sad grit sweat;Anxiété|Anxiety|dot sad wavy sweat;Nervosité|Nervousness|side up grit -;Peur|Fear|wide sad o -;Panique|Panic|wide up yell sweat;Jalousie|Jealousy|side angry wavy -;Dégoût|Disgust|x flat tongue -;Surcharge|Overwhelm|spiral sad wavy steam',
  blue: 'Tristesse|Sadness|dot sad frown tear;Mélancolie|Melancholy|down sad smile -;Solitude|Loneliness|side sad small -;Vide|Emptiness|hollow - flat -;Découragement|Discouragement|down sad frown -;Déception|Disappointment|dot flat frown -;Honte|Shame|down flat small blush;Culpabilité|Guilt|side sad grit blush;Ennui|Boredom|half - flat -;Fatigue|Tiredness|half flat o zzz;Épuisement|Exhaustion|shut sad open zzz;Apathie|Apathy|shut flat flat -',
  green: 'Calme|Calm|shut - smile -;Sérénité|Serenity|arc - small -;Apaisement|Soothing|shut up smile leaf;Détente|Relaxation|shut - tongue -;Soulagement|Relief|arc up o puff;Sécurité|Safety|dot - smile shield;Confort|Comfort|shut - grin blush;Satisfaction|Satisfaction|arc - grin -;Gratitude|Gratitude|arc up smile heart;Tendresse|Tenderness|heart - smile blush;Douceur|Gentleness|dot up small heart;Plénitude|Fulfilment|star - smile blush',
  blur: 'Flou / je ne sais pas|Blurry / not sure|spiral - wavy question',
};

export const EMOTIONS: Emotion[] = (Object.keys(RAW) as Quadrant[]).flatMap(q =>
  RAW[q].split(';').map((line, i) => {
    const [fr, en, face] = line.split('|');
    return { id: `${q}-${i}`, q, fr, en, face };
  }));

export const QUADRANTS: { q: Quadrant; color: string; fr: string; en: string }[] = [
  { q: 'yellow', color: '#f2c14e', fr: 'Énergie haute, agréable', en: 'High energy, pleasant' },
  { q: 'red', color: '#e5736b', fr: 'Énergie haute, désagréable', en: 'High energy, unpleasant' },
  { q: 'blue', color: '#7fa7d9', fr: 'Énergie basse, désagréable', en: 'Low energy, unpleasant' },
  { q: 'green', color: '#8cc3a0', fr: 'Énergie basse, agréable', en: 'Low energy, pleasant' },
  { q: 'blur', color: '#b4b2b8', fr: 'Flou', en: 'Blurry' },
];

export const loadMoods = async (dek: CryptoKey | null): Promise<MoodEntry[]> => {
  const list = await readMaybeEncrypted<MoodEntry[]>(MOODS_KEY, dek, []);
  return Array.isArray(list) ? list : [];
};
export const saveMoods = (list: MoodEntry[], dek: CryptoKey | null, vault: boolean) =>
  writeMaybeEncrypted(MOODS_KEY, list, dek, vault);
