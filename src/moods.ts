import { readMaybeEncrypted, writeMaybeEncrypted } from './vaultStorage';

export const MOODS_KEY = 'haven_moods';

export interface MoodEntry { id: string; alterId: string; systemId: string; at: number; emotion: string; note?: string }

export type Quadrant = 'yellow' | 'red' | 'blue' | 'green' | 'blur';
/** yeux : d = points, c = fermés, w = écarquillés, a = sourcils fâchés, s = sourcils tristes */
export interface Emotion { id: string; q: Quadrant; fr: string; en: string; mouth: number; eyes: string }

// « fr|en|bouche (-5 à 5, o = ouverte)|yeux »
const RAW: Record<Quadrant, string> = {
  yellow: 'Joie|Joy|5|c;Enthousiasme|Enthusiasm|5|d;Excitation|Excitement|o|w;Amusement|Amusement|4|c;Fierté|Pride|3|c;Motivation|Motivation|3|a;Curiosité|Curiosity|o|d;Inspiration|Inspiration|2|w;Émerveillement|Wonder|o|w;Confiance|Confidence|3|d;Espoir|Hope|2|d;Optimisme|Optimism|4|d',
  red: 'Colère|Anger|-4|a;Rage|Rage|o|a;Frustration|Frustration|-2|a;Agacement|Annoyance|-1|a;Stress|Stress|-2|w;Anxiété|Anxiety|-3|s;Nervosité|Nervousness|-1|w;Peur|Fear|o|s;Panique|Panic|o|w;Jalousie|Jealousy|-3|a;Dégoût|Disgust|-4|c;Surcharge|Overwhelm|o|c',
  blue: 'Tristesse|Sadness|-5|s;Mélancolie|Melancholy|-2|s;Solitude|Loneliness|-3|d;Vide|Emptiness|0|d;Découragement|Discouragement|-4|s;Déception|Disappointment|-3|c;Honte|Shame|-2|c;Culpabilité|Guilt|-3|s;Ennui|Boredom|0|c;Fatigue|Tiredness|-1|c;Épuisement|Exhaustion|o|c;Apathie|Apathy|0|s',
  green: 'Calme|Calm|2|c;Sérénité|Serenity|3|c;Apaisement|Soothing|1|c;Détente|Relaxation|4|c;Soulagement|Relief|o|c;Sécurité|Safety|2|d;Confort|Comfort|3|d;Satisfaction|Satisfaction|4|d;Gratitude|Gratitude|5|c;Tendresse|Tenderness|3|s;Douceur|Gentleness|2|s;Plénitude|Fulfilment|5|d',
  blur: 'Flou / je ne sais pas|Blurry / not sure|0|d',
};

export const EMOTIONS: Emotion[] = (Object.keys(RAW) as Quadrant[]).flatMap(q =>
  RAW[q].split(';').map((line, i) => {
    const [fr, en, mouth, eyes] = line.split('|');
    return { id: `${q}-${i}`, q, fr, en, mouth: mouth === 'o' ? 9 : Number(mouth), eyes };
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
