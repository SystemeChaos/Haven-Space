import { readMaybeEncrypted, writeMaybeEncrypted } from './vaultStorage';

export const MOODS_KEY = 'haven_moods';

export const MOOD_SYSTEM_ID = '__system__';
/** « Flou » enregistré sans savoir qui parle */
export const MOOD_UNKNOWN_ID = '__unknown__';

export interface MoodEntry { id: string; alterId?: string; systemId: string; at: number; emotion: string; note?: string }

export type Quadrant = 'yellow' | 'red' | 'blue' | 'green' | 'blur';
export interface Emotion { id: string; q: Quadrant; fr: string; en: string }

// « fr|en » — l'ordre fixe les identifiants enregistrés : ajouter à la fin seulement.
const RAW: Record<Quadrant, string> = {
  yellow: 'Joie|Joy;Enthousiasme|Enthusiasm;Excitation|Excitement;Amusement|Amusement;Fierté|Pride;Motivation|Motivation;Curiosité|Curiosity;Inspiration|Inspiration;Émerveillement|Wonder;Confiance|Confidence;Espoir|Hope;Optimisme|Optimism',
  red: 'Colère|Anger;Rage|Rage;Frustration|Frustration;Agacement|Annoyance;Stress|Stress;Anxiété|Anxiety;Nervosité|Nervousness;Peur|Fear;Panique|Panic;Jalousie|Jealousy;Dégoût|Disgust;Surcharge|Overwhelm',
  blue: 'Tristesse|Sadness;Mélancolie|Melancholy;Solitude|Loneliness;Vide|Emptiness;Découragement|Discouragement;Déception|Disappointment;Honte|Shame;Culpabilité|Guilt;Ennui|Boredom;Fatigue|Tiredness;Épuisement|Exhaustion;Apathie|Apathy',
  green: 'Calme|Calm;Amour|Love;Apaisement|Soothing;Détente|Relaxation;Soulagement|Relief;Sécurité|Safety;Confort|Comfort;Satisfaction|Satisfaction;Gratitude|Gratitude;Tendresse|Tenderness;Douceur|Gentleness;Plénitude|Fulfilment',
  blur: 'Flou|Blurry;Je ne sais pas|I don’t know;Perdu|Lost;Confus|Confused;Indécis|Undecided;Hésitant|Hesitant;Songeur|Pensive;Distrait|Distracted;Neutre|Neutral;Déboussolé|Disoriented;Bloqué|Stuck;Vague|Hazy',
};

export const EMOTIONS: Emotion[] = (Object.keys(RAW) as Quadrant[]).flatMap(q =>
  RAW[q].split(';').map((line, i) => {
    const [fr, en] = line.split('|');
    return { id: `${q}-${i}`, q, fr, en };
  }));

export const QUADRANTS: { q: Quadrant; color: string; fr: string; en: string }[] = [
  { q: 'yellow', color: '#f2c14e', fr: '☀️ Vitalité & Joie', en: '☀️ Vitality & Joy' },
  { q: 'red', color: '#e5736b', fr: '⚡ Tension & Colère', en: '⚡ Tension & Anger' },
  { q: 'blue', color: '#7fa7d9', fr: '🌧️ Tristesse & Fatigue', en: '🌧️ Sadness & Tiredness' },
  { q: 'green', color: '#8cc3a0', fr: '🌱 Calme & Sérénité', en: '🌱 Calm & Serenity' },
  { q: 'blur', color: '#b4b2b8', fr: '☁️ Flou & Incertain', en: '☁️ Blurry & Unsure' },
];

export const loadMoods = async (dek: CryptoKey | null): Promise<MoodEntry[]> => {
  const list = await readMaybeEncrypted<MoodEntry[]>(MOODS_KEY, dek, []);
  return Array.isArray(list) ? list : [];
};
export const saveMoods = (list: MoodEntry[], dek: CryptoKey | null, vault: boolean) =>
  writeMaybeEncrypted(MOODS_KEY, list, dek, vault);
