/**
 * CommunicationCards.tsx — Haven Space
 *
 * « Cartes » : des phrases prêtes à l'emploi à MONTRER ou à ENVOYER aux autres quand la parole,
 * l'énergie ou la régulation émotionnelle ne suivent plus (switch, surcharge, mutisme, crise).
 * Là où Ancrage sert à se recentrer soi-même, ici c'est une interface vers l'entourage.
 *
 *  - Cartes de base par besoin : communication, émotions, crise, sensoriel, système.
 *  - Cartes perso : créer, modifier, supprimer ; les cartes de base se modifient (texte) ou se masquent,
 *    et se restaurent à tout moment.
 *  - Favoris : étoile sur une carte → onglet « Favoris » en premier.
 *  - Mode « montrer » : plein écran, gros texte, rien d'autre de l'app à l'écran ; lecture à voix haute,
 *    copier / partager, écran maintenu allumé.
 *
 * Données : un seul objet (cartes perso, favoris, textes modifiés, cartes masquées) rangé sous la clé
 * `hs-comm-cards`, chiffré par le coffre comme le reste. Les cartes de base ne sont JAMAIS stockées :
 * elles vivent dans le code, donc les futures corrections de texte arrivent toutes seules.
 *
 * Intégration : voir les helpers exportés en bas (load / save / sanitize / merge) pour App.tsx.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, Check, ChevronLeft, ChevronRight, Copy, Ear, HeartPulse, Maximize2, MessageCircle,
  Pencil, Plus, RotateCcw, Search, Share2, Square, Star, Trash2, Users, Volume2, X,
} from 'lucide-react';
import { readMaybeEncrypted, writeMaybeEncrypted } from './vaultStorage';
import { tr, trf, localeOf, type Lang } from './i18n';
import type { SavedAlter } from './types';
import { isAlterLocked } from './journalFolders';

// ─── Types et données ───────────────────────────────────────────────────────────────────────────

export const COMM_CARDS_KEY = 'hs-comm-cards';

export type CardCategory = 'comm' | 'emotion' | 'crisis' | 'sensory' | 'system';
type Tab = 'fav' | CardCategory;

export interface CustomCommCard {
  id: string;
  category: CardCategory;
  text: string;
  /** Alters concernés ; absent ou vide = carte commune. */
  alterIds?: string[];
}

export interface CommCardsData {
  custom: CustomCommCard[];
  /** Ids (cartes de base ou perso) épinglées, dans l'ordre d'ajout. */
  pinned: string[];
  /** Texte modifié d'une carte de base : id → texte. */
  overrides: Record<string, string>;
  /** Ids des cartes de base masquées. */
  hidden: string[];
}

const EMPTY: CommCardsData = { custom: [], pinned: [], overrides: {}, hidden: [] };
const MAX_TEXT = 300;

const CATEGORIES: Array<{ id: CardCategory; fr: string; en: string; icon: React.ComponentType<any>; color: string }> = [
  { id: 'comm',    fr: 'Communication', en: 'Communication', icon: MessageCircle, color: '#3B82F6' },
  { id: 'emotion', fr: 'Émotions',      en: 'Emotions',      icon: HeartPulse,    color: '#EC4899' },
  { id: 'crisis',  fr: 'Crise',         en: 'Crisis',        icon: AlertTriangle, color: '#EF4444' },
  { id: 'sensory', fr: 'Sensoriel',     en: 'Sensory',       icon: Ear,           color: '#F59E0B' },
  { id: 'system',  fr: 'Système',       en: 'System',        icon: Users,         color: '#8B5CF6' },
];
const CAT_IDS = CATEGORIES.map(c => c.id) as string[];
const catMeta = (id: CardCategory) => CATEGORIES.find(c => c.id === id) || CATEGORIES[0];

interface BuiltinCard { id: string; cat: CardCategory; fr: string; en: string }

// Cartes de base. Formulations neutres en genre (« submergé·e ») ; la personne peut tout réécrire.
// Clé de traduction es/de/it = le texte anglais (voir locales/<langue>.ts).
const BUILTIN: BuiltinCard[] = [
  // Communication
  { id: 'comm-yes',   cat: 'comm', fr: 'Oui.',          en: 'Yes.' },
  { id: 'comm-no',    cat: 'comm', fr: 'Non.',          en: 'No.' },
  { id: 'comm-idk',   cat: 'comm', fr: 'Je ne sais pas.', en: "I don't know." },
  { id: 'comm-mute',  cat: 'comm', fr: "Je n'arrive pas à parler pour l'instant. Laisse-moi un moment.", en: "I can't speak right now. Please give me a moment." },
  { id: 'comm-time',  cat: 'comm', fr: "J'ai besoin de plus de temps pour répondre.", en: 'I need more time to answer.' },
  { id: 'comm-hear',  cat: 'comm', fr: 'Je t’entends, mais je ne peux pas répondre tout de suite.', en: "I can hear you, but I can't reply right now." },
  { id: 'comm-slow',  cat: 'comm', fr: 'Parle plus doucement et plus lentement, s’il te plaît.', en: 'Please speak more slowly and quietly.' },
  { id: 'comm-short', cat: 'comm', fr: 'Peux-tu répéter avec des phrases courtes ?', en: 'Could you repeat that in short sentences?' },
  { id: 'comm-text',  cat: 'comm', fr: 'Écris-moi plutôt que de m’appeler.', en: 'Please text me instead of calling.' },
  // Émotions
  { id: 'emo-intense', cat: 'emotion', fr: 'C’est intense en ce moment. Ce n’est pas contre toi.', en: "It's intense right now. It's not about you." },
  { id: 'emo-calm',    cat: 'emotion', fr: 'J’ai besoin de calme, pas de solutions pour l’instant.', en: "I need calm, not solutions, for now." },
  { id: 'emo-stay',    cat: 'emotion', fr: 'Reste simplement avec moi, sans me poser de questions.', en: 'Just stay with me, without asking questions.' },
  { id: 'emo-reassure',cat: 'emotion', fr: 'J’ai besoin d’être rassuré·e.', en: 'I need some reassurance.' },
  { id: 'emo-ok',      cat: 'emotion', fr: 'Je vais bien, ne t’inquiète pas.', en: "I'm okay, don't worry." },
  { id: 'emo-notok',   cat: 'emotion', fr: 'Je ne vais pas bien en ce moment.', en: "I'm not okay right now." },
  { id: 'emo-over',    cat: 'emotion', fr: 'Je suis submergé·e par mes émotions.', en: "I'm overwhelmed by my emotions." },
  // Crise
  { id: 'cri-crisis',  cat: 'crisis', fr: 'Je suis en crise. J’ai besoin que tu restes calme.', en: "I'm in crisis. I need you to stay calm." },
  { id: 'cri-space',   cat: 'crisis', fr: 'Garde un peu de distance, s’il te plaît.', en: 'Please keep a little distance.' },
  { id: 'cri-quiet',   cat: 'crisis', fr: 'J’ai besoin d’un endroit calme.', en: 'I need a quiet place.' },
  { id: 'cri-breathe', cat: 'crisis', fr: 'Aide-moi à respirer lentement.', en: 'Help me breathe slowly.' },
  { id: 'cri-trusted', cat: 'crisis', fr: 'Appelle une personne de confiance pour moi.', en: 'Please call someone I trust for me.' },
  { id: 'cri-emerg',   cat: 'crisis', fr: 'Si je ne réponds plus du tout ou si je suis en danger, appelle le 15 ou le 112.', en: "If I stop responding completely or I'm in danger, call emergency services." },
  // Sensoriel
  { id: 'sen-noise',   cat: 'sensory', fr: 'Il y a trop de bruit pour moi.', en: "It's too noisy for me." },
  { id: 'sen-light',   cat: 'sensory', fr: 'La lumière est trop forte pour moi.', en: 'The light is too bright for me.' },
  { id: 'sen-crowd',   cat: 'sensory', fr: 'Il y a trop de monde, j’ai besoin de sortir.', en: "There are too many people, I need to get out." },
  { id: 'sen-touch',   cat: 'sensory', fr: 'Ne me touche pas, s’il te plaît.', en: "Please don't touch me." },
  { id: 'sen-silence', cat: 'sensory', fr: 'J’ai besoin de silence.', en: 'I need silence.' },
  { id: 'sen-water',   cat: 'sensory', fr: 'J’ai besoin d’eau ou de manger quelque chose.', en: 'I need water or something to eat.' },
  // Système
  { id: 'sys-plural',  cat: 'system', fr: 'Je suis un système pluriel : plusieurs personnes partagent mon corps. Je peux changer de façon d’être ou avoir des trous de mémoire.', en: 'I am a plural system: several people share my body. I may change how I act or have memory gaps.' },
  { id: 'sys-switch',  cat: 'system', fr: 'Je suis en plein changement. Donne-moi quelques minutes.', en: "I'm in the middle of a switch. Please give me a few minutes." },
  { id: 'sys-other',   cat: 'system', fr: 'La personne que tu connais n’est pas là pour le moment. Je te réponds de mon mieux.', en: "The person you know isn't here right now. I'll answer as best I can." },
  { id: 'sys-memory',  cat: 'system', fr: 'Je ne me souviens pas de ce qui vient de se passer. Peux-tu me le résumer calmement ?', en: "I don't remember what just happened. Could you calmly sum it up for me?" },
  { id: 'sys-where',   cat: 'system', fr: 'Je ne sais plus très bien où je suis. Peux-tu me dire où nous sommes et quelle heure il est ?', en: "I'm not sure where I am. Could you tell me where we are and what time it is?" },
];

// ─── Stockage ────────────────────────────────────────────────────────────────────────────────────

const strList = (v: unknown): string[] => (Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === 'string'))) : []);

/** Remet n'importe quelle valeur (stockage ou fichier importé) dans une forme sûre. */
export function sanitizeCommCards(raw: unknown): CommCardsData {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const custom: CustomCommCard[] = [];
  const seen = new Set<string>();
  for (const c of Array.isArray(o.custom) ? o.custom : []) {
    if (!c || typeof c !== 'object') continue;
    const { id, text, category } = c as Record<string, unknown>;
    if (typeof id !== 'string' || !id || seen.has(id) || typeof text !== 'string' || !text.trim()) continue;
    seen.add(id);
    const alterIds = strList((c as Record<string, unknown>).alterIds);
    custom.push({ id, text: text.slice(0, MAX_TEXT), category: CAT_IDS.includes(category as string) ? (category as CardCategory) : 'comm', ...(alterIds.length ? { alterIds } : {}) });
  }
  const overrides: Record<string, string> = {};
  if (o.overrides && typeof o.overrides === 'object') {
    for (const [k, v] of Object.entries(o.overrides as Record<string, unknown>)) {
      if (typeof v === 'string' && v.trim()) overrides[k] = v.slice(0, MAX_TEXT);
    }
  }
  return { custom, pinned: strList(o.pinned), overrides, hidden: strList(o.hidden) };
}

/** Fusion (import « Fusionner ») : on ajoute ce qui manque, on n'écrase jamais les textes déjà modifiés ici. */
export function mergeCommCards(current: CommCardsData, incoming: CommCardsData): CommCardsData {
  const ids = new Set(current.custom.map(c => c.id));
  return {
    custom: [...current.custom, ...incoming.custom.filter(c => !ids.has(c.id))],
    pinned: Array.from(new Set([...current.pinned, ...incoming.pinned])),
    overrides: { ...incoming.overrides, ...current.overrides },
    hidden: Array.from(new Set([...current.hidden, ...incoming.hidden])),
  };
}

export async function loadCommCards(dek: CryptoKey | null): Promise<CommCardsData> {
  return sanitizeCommCards(await readMaybeEncrypted<unknown>(COMM_CARDS_KEY, dek, null));
}

export async function saveCommCards(data: CommCardsData, dek: CryptoKey | null, hasVaultActive: boolean): Promise<void> {
  await writeMaybeEncrypted(COMM_CARDS_KEY, data, dek, hasVaultActive);
}

// ─── Utilitaires navigateur ────────────────────────────────────────────────────────────────────────

const ttsSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

// ─── Voix de lecture : féminine, masculine ou neutre ───────────────────────────────────────────────
// Le navigateur n'indique pas le genre d'une voix : on le devine d'après son nom, sinon on ajuste la hauteur
// (pitch). Une voix précise de l'appareil peut toujours être choisie à la main.

type VoiceGender = 'female' | 'male' | 'neutral';
interface VoicePref { gender: VoiceGender; voiceURI?: string; neutralPitch?: number; neutralPitchByAlter?: Record<string, number> }
const VOICE_KEY = 'hs-comm-voice';
const MIN_NEUTRAL_PITCH = 0.01;
const MAX_NEUTRAL_PITCH = 0.3;
const normalizeNeutralPitch = (pitch: unknown): number | undefined =>
  typeof pitch === 'number' && Number.isFinite(pitch)
    ? Math.max(MIN_NEUTRAL_PITCH, Math.min(MAX_NEUTRAL_PITCH, pitch))
    : undefined;

const FEMALE_RE = /am[ée]lie|marie|audrey|aur[ée]lie|julie|hortense|denise|[ée]lo[iï]se|c[ée]line|l[ée]a\b|virginie|brigitte|zira|samantha|karen|susan|aria|jenny|hazel|helena|m[óo]nica|paulina|laura|elvira|hedda|katja|anna\b|petra|amala|elsa|alice|luciana|isabella|female|femme|woman|mujer|frau|donna/i;
const MALE_RE = /thomas|paul\b|henri|daniel|mathieu|antoine|claude|nicolas|david|mark\b|alex\b|george|james|guy\b|ryan|jorge|pablo|diego|enrique|alvaro|stefan|markus|conrad|killian|hans|luca\b|cosimo|giorgio|male|homme|\bman\b|hombre|mann|uomo/i;
const NEUTRAL_RE = /neutral|androgyn|non[- ]?binary|nonbinary|enby|neutre/i;
const EXCLUDED_VOICE_RE = /google|microsoft/i;
const isExcludedVoice = (voice: SpeechSynthesisVoice) => EXCLUDED_VOICE_RE.test(`${voice.name} ${voice.voiceURI}`);

const loadVoicePref = (): VoicePref => {
  try {
    const v = JSON.parse(localStorage.getItem(VOICE_KEY) || '{}');
    if (v.gender === 'female' || v.gender === 'male' || v.gender === 'neutral') {
      const neutralPitchByAlter: Record<string, number> = {};
      if (v.neutralPitchByAlter && typeof v.neutralPitchByAlter === 'object' && !Array.isArray(v.neutralPitchByAlter)) {
        for (const [id, pitch] of Object.entries(v.neutralPitchByAlter)) {
          const normalized = normalizeNeutralPitch(pitch);
          if (normalized !== undefined) neutralPitchByAlter[id] = normalized;
        }
      }
      const neutralPitch = normalizeNeutralPitch(v.neutralPitch);
      return {
        gender: v.gender,
        ...(typeof v.voiceURI === 'string' ? { voiceURI: v.voiceURI } : {}),
        ...(neutralPitch !== undefined
          ? { neutralPitch }
          : {}),
        ...(Object.keys(neutralPitchByAlter).length ? { neutralPitchByAlter } : {}),
      };
    }
  } catch { /* préférence d'affichage : valeur par défaut */ }
  return { gender: 'female' };
};
const saveVoicePref = (p: VoicePref) => { try { localStorage.setItem(VOICE_KEY, JSON.stringify(p)); } catch { /* ignoré */ } };

const voiceMatchesLang = (v: SpeechSynthesisVoice, lang: string) => v.lang.toLowerCase().replace('_', '-').startsWith(lang);

function pickVoice(voices: SpeechSynthesisVoice[], lang: string, pref: VoicePref): { voice?: SpeechSynthesisVoice; pitch: number } {
  const pool = voices.filter(v => voiceMatchesLang(v, lang) && !isExcludedVoice(v));
  if (pref.voiceURI) {
    const exact = pool.find(v => v.voiceURI === pref.voiceURI);
    if (exact) return { voice: exact, pitch: pref.gender === 'neutral' ? 0.3 : 1 };
  }
  const fem = pool.find(v => FEMALE_RE.test(v.name));
  const mal = pool.find(v => !FEMALE_RE.test(v.name) && MALE_RE.test(v.name));
  const any = pool[0];
  if (pref.gender === 'male') return mal ? { voice: mal, pitch: 1 } : { voice: fem ?? any, pitch: 0.7 };
  if (pref.gender === 'neutral') {
    const neutral = pool.find(v => NEUTRAL_RE.test(v.name));
    if (neutral) return { voice: neutral, pitch: 0.3 };
    if (fem) return { voice: fem, pitch: 0.3 };
    const unclassified = pool.find(v => !FEMALE_RE.test(v.name) && !MALE_RE.test(v.name));
    if (unclassified) return { voice: unclassified, pitch: 0.3 };
    if (mal) return { voice: mal, pitch: 0.3 };
    return { voice: any, pitch: 0.3 };
  }
  return fem ? { voice: fem, pitch: 1 } : { voice: mal ?? any, pitch: mal ? 1.25 : 1.05 };
}

/** Liste des voix de l'appareil (elles se chargent parfois après l'ouverture de la page). */
function useVoices(): SpeechSynthesisVoice[] {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => (ttsSupported() ? window.speechSynthesis.getVoices() : []));
  useEffect(() => {
    if (!ttsSupported()) return;
    const synth = window.speechSynthesis;
    const update = () => setVoices(synth.getVoices());
    update();
    synth.addEventListener('voiceschanged', update);
    return () => synth.removeEventListener('voiceschanged', update);
  }, []);
  return voices;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

const newId = () => `cc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ─── Carte résolue (affichage) ──────────────────────────────────────────────────────────────────────

interface ResolvedCard {
  id: string;
  category: CardCategory;
  text: string;
  builtin: boolean;
  edited: boolean;
  alterIds: string[];
}

// ─── Mode « montrer » ──────────────────────────────────────────────────────────────────────────────

function ShowMode({ cards, index, setIndex, lang, activeAlterId, onClose }: {
  cards: ResolvedCard[]; index: number; setIndex: (i: number) => void; lang: Lang; activeAlterId: string | null; onClose: () => void;
}) {
  const card = cards[index];
  const [speaking, setSpeaking] = useState(false);
  const voices = useVoices();
  const [voicePref, setVoicePref] = useState<VoicePref>(loadVoicePref);
  const [feedback, setFeedback] = useState<string | null>(null);
  const canShare = typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';

  useEffect(() => {
    if (!voicePref.voiceURI) return;
    const selected = voices.find(v => v.voiceURI === voicePref.voiceURI);
    if (!selected || !isExcludedVoice(selected)) return;
    const next = { ...voicePref, voiceURI: undefined };
    setVoicePref(next);
    saveVoicePref(next);
  }, [voices, voicePref]);

  // Garde l'écran allumé tant que la carte est montrée (ignoré si non supporté).
  useEffect(() => {
    let lock: any = null;
    (navigator as any).wakeLock?.request?.('screen').then((l: any) => { lock = l; }).catch(() => {});
    return () => { try { lock?.release?.(); } catch { /* déjà relâché */ } };
  }, []);

  // Touche Échap pour fermer ; flèches pour passer d'une carte à l'autre.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && index > 0) setIndex(index - 1);
      else if (e.key === 'ArrowRight' && index < cards.length - 1) setIndex(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, cards.length, onClose, setIndex]);

  // Arrête la lecture quand on change de carte ou qu'on ferme.
  useEffect(() => {
    return () => { if (ttsSupported()) window.speechSynthesis.cancel(); setSpeaking(false); };
  }, [index]);

  if (!card) return null;
  const meta = catMeta(card.category);

  const flash = (msg: string) => { setFeedback(msg); setTimeout(() => setFeedback(null), 1600); };

  const startSpeaking = (pref: VoicePref) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const { voice, pitch } = pickVoice(voices, lang, pref);
    if (!voice) {
      setSpeaking(false);
      flash(tr(lang, 'Aucune voix compatible disponible (Google et Microsoft sont exclus)', 'No compatible voice is available (Google and Microsoft are excluded)'));
      return;
    }
    const u = new SpeechSynthesisUtterance(card.text);
    u.lang = localeOf(lang);
    u.rate = pref.gender === 'female' ? 1 : pref.gender === 'neutral' ? 0.9 : 0.98;
    u.voice = voice;
    const alterPitch = activeAlterId ? pref.neutralPitchByAlter?.[activeAlterId] : undefined;
    u.pitch = pref.gender === 'neutral' ? alterPitch ?? pref.neutralPitch ?? pitch : pitch;
    u.onend = () => setSpeaking(false);
    u.onerror = (e) => {
      if (e.error === 'interrupted' || e.error === 'canceled') return; // remplacée par une autre lecture
      setSpeaking(false);
      flash(tr(lang, 'Lecture indisponible sur cet appareil', 'Reading aloud is not available on this device'));
    };
    setSpeaking(true);
    synth.speak(u);
  };

  const speak = () => {
    if (!ttsSupported()) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    startSpeaking(voicePref);
  };

  // Changer de voix la fait entendre tout de suite sur la carte affichée.
  const chooseVoice = (next: VoicePref) => {
    setVoicePref(next);
    saveVoicePref(next);
    if (ttsSupported()) startSpeaking(next);
  };
  const langVoices = voices.filter(v => voiceMatchesLang(v, lang) && !isExcludedVoice(v));
  const defaultNeutralPitch = pickVoice(langVoices, lang, { gender: 'neutral' }).pitch;
  const neutralPitch = (activeAlterId ? voicePref.neutralPitchByAlter?.[activeAlterId] : undefined)
    ?? voicePref.neutralPitch
    ?? defaultNeutralPitch;
  const updateNeutralPitch = (pitch: number) => {
    const next: VoicePref = activeAlterId
      ? { ...voicePref, gender: 'neutral', neutralPitchByAlter: { ...voicePref.neutralPitchByAlter, [activeAlterId]: pitch } }
      : { ...voicePref, gender: 'neutral', neutralPitch: pitch };
    setVoicePref(next);
    saveVoicePref(next);
  };
  const resetNeutralPitch = () => {
    const next: VoicePref = { ...voicePref, gender: 'neutral' };
    if (activeAlterId) {
      const byAlter = { ...voicePref.neutralPitchByAlter };
      delete byAlter[activeAlterId];
      if (Object.keys(byAlter).length) next.neutralPitchByAlter = byAlter;
      else delete next.neutralPitchByAlter;
    } else {
      delete next.neutralPitch;
    }
    chooseVoice(next);
  };
  const voiceOptions: [VoiceGender, string][] = [
    ['female', tr(lang, 'Féminine', 'Feminine')],
    ['male', tr(lang, 'Masculine', 'Masculine')],
    ['neutral', tr(lang, 'Neutre', 'Neutral')],
  ];

  const copy = async () => {
    flash((await copyText(card.text)) ? (tr(lang, 'Copié', 'Copied')) : (tr(lang, 'Copie impossible', "Couldn't copy")));
  };

  const share = async () => {
    try { await (navigator as any).share({ text: card.text }); } catch { /* partage annulé */ }
  };

  const len = card.text.length;
  const fontSize = len < 30 ? 'clamp(2.4rem, 10vw, 4.75rem)' : len < 90 ? 'clamp(1.9rem, 7.5vw, 3.4rem)' : 'clamp(1.5rem, 5.8vw, 2.5rem)';
  const roundBtn = 'min-w-[56px] h-14 px-4 rounded-2xl border border-app-border bg-app-card text-app-text flex items-center justify-center gap-2 text-sm font-bold disabled:opacity-30 active:scale-95 transition-transform';

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[9990] flex flex-col bg-app-bg text-app-text select-none">
      <div className="h-2 w-full shrink-0" style={{ background: meta.color }} />
      <div className="flex items-center justify-between px-4 pt-3 shrink-0">
        <span className="text-sm font-bold text-app-muted">{index + 1} / {cards.length}</span>
        <button type="button" onClick={onClose} aria-label={tr(lang, 'Fermer', 'Close')} className="w-12 h-12 rounded-2xl border border-app-border bg-app-card flex items-center justify-center text-app-muted active:scale-95">
          <X className="w-6 h-6" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center px-6 py-4">
        <p className="font-black text-center leading-tight break-words" style={{ fontSize }}>{card.text}</p>
      </div>

      <div className="h-6 text-center text-sm font-bold text-app-muted shrink-0" aria-live="polite">{feedback}</div>

      {ttsSupported() && (
        <div className="shrink-0 px-4 pt-1 pb-2 flex flex-col items-center gap-2">
          <div role="group" aria-label={tr(lang, 'Voix de lecture', 'Reading voice')} className="flex flex-wrap justify-center gap-2">
            {voiceOptions.map(([g, label]) => {
              const on = voicePref.gender === g && !voicePref.voiceURI;
              return (
                <button key={g} type="button" aria-pressed={on} onClick={() => chooseVoice({ ...voicePref, gender: g, voiceURI: undefined })}
                  className={`px-4 min-h-[44px] rounded-full border text-xs font-black tracking-wide active:scale-95 transition-transform ${on ? 'bg-app-accent text-white border-transparent' : 'bg-app-card text-app-text border-app-border'}`}>
                  {label}
                </button>
              );
            })}
          </div>
          {langVoices.length > 1 && (
            <select
              aria-label={tr(lang, 'Voix de l’appareil', 'Device voice')}
              value={voicePref.voiceURI ?? ''}
              onChange={e => chooseVoice({ ...voicePref, voiceURI: e.target.value || undefined })}
              className="max-w-full min-h-[44px] px-3 rounded-xl border border-app-border bg-app-card text-app-text text-xs font-bold"
            >
              <option value="">{tr(lang, 'Voix automatique', 'Automatic voice')}</option>
              {langVoices.map(v => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          )}
          {voicePref.gender === 'neutral' && (
            <div className="w-full max-w-sm space-y-1">
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="neutral-voice-pitch" className="text-xs font-bold text-app-muted">
                  {activeAlterId
                    ? tr(lang, 'Hauteur neutre pour cet alter', 'Neutral pitch for this alter')
                    : tr(lang, 'Hauteur de la voix neutre', 'Neutral voice pitch')}
                  <span className="ml-2 tabular-nums">{neutralPitch.toFixed(2)}</span>
                </label>
                <button
                  type="button"
                  onClick={resetNeutralPitch}
                  className="text-xs font-bold text-app-accent underline underline-offset-2"
                >
                  {tr(lang, 'Réinitialiser', 'Reset')}
                </button>
              </div>
              <input
                id="neutral-voice-pitch"
                type="range"
                min={MIN_NEUTRAL_PITCH}
                max={MAX_NEUTRAL_PITCH}
                step="0.01"
                value={neutralPitch}
                onChange={e => updateNeutralPitch(Number(e.target.value))}
                aria-label={tr(lang, 'Hauteur de la voix neutre', 'Neutral voice pitch')}
                className="w-full accent-app-accent"
              />
              <div className="flex justify-between text-[10px] text-app-muted">
                <span>{tr(lang, 'Plus grave', 'Lower')}</span>
                <span>{tr(lang, 'Plus aiguë', 'Higher')}</span>
              </div>
              <p className="text-[10px] text-app-muted text-center">
                {tr(lang, 'Appuie sur « Lire » pour tester le réglage.', 'Tap “Read” to test this setting.')}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="shrink-0 px-4 pb-6 pt-2 flex items-center justify-center gap-2 flex-wrap">
        <button type="button" className={roundBtn} onClick={() => setIndex(index - 1)} disabled={index === 0} aria-label={tr(lang, 'Carte précédente', 'Previous card')}>
          <ChevronLeft className="w-6 h-6" />
        </button>
        {ttsSupported() && (
          <button type="button" className={roundBtn} onClick={speak} aria-pressed={speaking}>
            {speaking ? <Square className="w-5 h-5" /> : <Volume2 className="w-6 h-6" />}
            {speaking ? (tr(lang, 'Stop', 'Stop')) : (tr(lang, 'Lire', 'Read'))}
          </button>
        )}
        <button type="button" className={roundBtn} onClick={copy} aria-label={tr(lang, 'Copier', 'Copy')}>
          <Copy className="w-5 h-5" />
        </button>
        {canShare && (
          <button type="button" className={roundBtn} onClick={share} aria-label={tr(lang, 'Partager', 'Share')}>
            <Share2 className="w-5 h-5" />
          </button>
        )}
        <button type="button" className={roundBtn} onClick={() => setIndex(index + 1)} disabled={index >= cards.length - 1} aria-label={tr(lang, 'Carte suivante', 'Next card')}>
          <ChevronRight className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────────────────────────────

interface FormState {
  id?: string;        // absent = nouvelle carte
  builtin: boolean;
  text: string;
  category: CardCategory;
  alterIds: string[];
}

const WHO_KEY = 'hs-comm-who';
const MAX_PILLS = 4;

interface Props {
  lang: Lang;
  dek?: CryptoKey | null;
  vaultActive?: boolean;
  savedAlters?: SavedAlter[];
  unlockedAlterIds?: string[];
}

export default function CommunicationCards({ lang, dek = null, vaultActive = false, savedAlters = [], unlockedAlterIds = [] }: Props) {
  const [data, setData] = useState<CommCardsData>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const skipNextSave = useRef(true);
  const tabChosen = useRef(false);
  const [tab, setTab] = useState<Tab>('comm');
  const [form, setForm] = useState<FormState | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [showIndex, setShowIndex] = useState<number | null>(null);

  // ── Qui parle ? (filtre par alter, mémorisé) ──
  const [sel, setSel] = useState<string | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [whoSearch, setWhoSearch] = useState('');
  const [formSearch, setFormSearch] = useState('');
  useEffect(() => {
    try {
      const w = JSON.parse(localStorage.getItem(WHO_KEY) || '{}');
      if (Array.isArray(w.recent)) setRecent(w.recent.filter((x: unknown) => typeof x === 'string'));
    } catch { /* préférence d'affichage : on repart de zéro */ }
  }, []);
  useEffect(() => {
    try { localStorage.setItem(WHO_KEY, JSON.stringify({ recent })); } catch { /* ignoré */ }
  }, [sel, recent]);

  // Les alters verrouillés (filtre de confidentialité) n'apparaissent ni en pastille ni en suggestion.
  const alterById = useMemo(() => new Map(savedAlters.map(a => [a.id, a])), [savedAlters]);
  const pickable = useMemo(
    () => savedAlters.filter(a => !isAlterLocked(a, unlockedAlterIds)),
    [savedAlters, unlockedAlterIds],
  );
  const nameOf = (id: string) => {
    const a = alterById.get(id);
    return a && !isAlterLocked(a, unlockedAlterIds) ? (a.alterName || '?') : null;
  };
  const activeSel = sel && pickable.some(a => a.id === sel) ? sel : null;
  const pillIds = useMemo(() => {
    const ids = recent.filter(id => pickable.some(a => a.id === id)).slice(0, MAX_PILLS);
    return activeSel && !ids.includes(activeSel) ? [...ids, activeSel] : ids;
  }, [recent, pickable, activeSel]);
  const chooseAlter = (id: string | null) => {
    setSel(id);
    if (id) setRecent(r => [id, ...r.filter(x => x !== id)].slice(0, 8));
    setWhoSearch('');
  };
  // Retire seulement le raccourci : les cartes de l'alter restent rangées sous son nom.
  const removePill = (id: string) => {
    setRecent(r => r.filter(x => x !== id));
    if (sel === id) setSel(null);
  };
  const suggest = (q: string, exclude: string[] = []) => {
    const n = q.trim().toLowerCase();
    if (!n) return [];
    return pickable
      .filter(a => !exclude.includes(a.id) && (a.alterName || '').toLowerCase().includes(n))
      .sort((x, y) => Number((y.alterName || '').toLowerCase().startsWith(n)) - Number((x.alterName || '').toLowerCase().startsWith(n)))
      .slice(0, 5);
  };

  // Chargement (re-déclenché à chaque verrouillage / déverrouillage du coffre).
  useEffect(() => {
    let cancelled = false;
    setLoaded(false);
    (async () => {
      const raw = await readMaybeEncrypted<unknown>(COMM_CARDS_KEY, dek, null);
      if (cancelled) return;
      const clean = sanitizeCommCards(raw);
      skipNextSave.current = true; // ce qu'on vient de lire n'a pas besoin d'être réécrit tout de suite
      setData(clean);
      setLoaded(true);
      // Données écrites avant l'activation du coffre : on les rechiffre dès qu'il est déverrouillé.
      if (dek && raw !== null) await writeMaybeEncrypted(COMM_CARDS_KEY, clean, dek, true);
    })();
    return () => { cancelled = true; };
  }, [dek]);

  useEffect(() => {
    if (!loaded) return;
    if (skipNextSave.current) { skipNextSave.current = false; return; }
    writeMaybeEncrypted(COMM_CARDS_KEY, data, dek, vaultActive);
  }, [data]);

  // Onglet de départ : Favoris s'il y en a, sinon Communication (une seule fois).
  useEffect(() => {
    if (loaded && !tabChosen.current) {
      tabChosen.current = true;
      setTab(data.pinned.length > 0 ? 'fav' : 'comm');
    }
  }, [loaded, data.pinned.length]);

  const all: ResolvedCard[] = useMemo(() => {
    const hidden = new Set(data.hidden);
    const builtin = BUILTIN.filter(b => !hidden.has(b.id)).map<ResolvedCard>(b => ({
      id: b.id,
      category: b.cat,
      text: data.overrides[b.id] ?? tr(lang, b.fr, b.en),
      builtin: true,
      edited: b.id in data.overrides,
      alterIds: [],
    }));
    const custom = data.custom.map<ResolvedCard>(c => ({ id: c.id, category: c.category, text: c.text, builtin: false, edited: false, alterIds: (c.alterIds || []).filter(id => alterById.has(id)) }));
    return [...builtin, ...custom];
  }, [data, lang, alterById]);

  const visible: ResolvedCard[] = useMemo(() => {
    const base = tab === 'fav'
      ? data.pinned.map(id => all.find(c => c.id === id)).filter((c): c is ResolvedCard => !!c)
      : all.filter(c => c.category === tab);
    if (!activeSel) return base;
    // Alter choisi : uniquement ses cartes (un coin à lui). Les communes se trouvent sous « Tous ».
    return base.filter(c => c.alterIds.includes(activeSel));
  }, [all, tab, data.pinned, activeSel]);

  const isPinned = (id: string) => data.pinned.includes(id);
  const togglePin = (id: string) =>
    setData(d => ({ ...d, pinned: d.pinned.includes(id) ? d.pinned.filter(x => x !== id) : [...d.pinned, id] }));

  // ── Formulaire ──
  const openNew = () => {
    setConfirmId(null);
    setFormSearch('');
    setForm({ builtin: false, text: '', category: tab === 'fav' ? 'comm' : tab, alterIds: activeSel ? [activeSel] : [] });
  };
  const openEdit = (c: ResolvedCard) => {
    setConfirmId(null);
    setFormSearch('');
    setForm({ id: c.id, builtin: c.builtin, text: c.text, category: c.category, alterIds: c.alterIds });
  };

  const saveForm = () => {
    if (!form) return;
    const text = form.text.trim().slice(0, MAX_TEXT);
    if (!text) return;
    if (!form.id) {
      const id = newId();
      setData(d => ({ ...d, custom: [...d.custom, { id, category: form.category, text, ...(form.alterIds.length ? { alterIds: form.alterIds } : {}) }] }));
      setTab(form.category);
    } else if (form.builtin) {
      const original = BUILTIN.find(b => b.id === form.id);
      const originalText = original ? tr(lang, original.fr, original.en) : '';
      setData(d => {
        const overrides = { ...d.overrides };
        if (text === originalText) delete overrides[form.id as string]; else overrides[form.id as string] = text;
        return { ...d, overrides };
      });
    } else {
      setData(d => ({ ...d, custom: d.custom.map(c => c.id === form.id ? { ...c, text, category: form.category, alterIds: form.alterIds.length ? form.alterIds : undefined } : c) }));
    }
    setForm(null);
  };

  const resetOverride = () => {
    if (!form?.id || !form.builtin) return;
    const original = BUILTIN.find(b => b.id === form.id);
    if (!original) return;
    setData(d => { const overrides = { ...d.overrides }; delete overrides[form.id as string]; return { ...d, overrides }; });
    setForm(null);
  };

  const removeCard = (c: ResolvedCard) => {
    setData(d => c.builtin
      ? { ...d, hidden: [...d.hidden, c.id], pinned: d.pinned.filter(x => x !== c.id) }
      : { ...d, custom: d.custom.filter(x => x.id !== c.id), pinned: d.pinned.filter(x => x !== c.id) });
    setConfirmId(null);
  };

  const restoreHidden = () => setData(d => ({ ...d, hidden: [] }));

  // ── Rendu ──
  const tabBtn = (active: boolean) =>
    `flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-xs font-black tracking-wide transition-colors ${
      active ? 'bg-app-accent text-white border-transparent' : 'bg-app-card text-app-text border-app-border hover:border-app-accent/40'
    }`;
  const iconBtn = 'w-11 h-11 rounded-xl flex items-center justify-center text-app-muted hover:text-app-text transition-colors';
  const inputCls = 'w-full bg-app-bg border border-app-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-app-accent/20';

  return (
    <div className="space-y-6 w-full">
      <div className="space-y-1">
        <h2 className="text-2xl font-black uppercase tracking-wider">{tr(lang, 'Cartes', 'Cards')}</h2>
        <p className="text-sm text-app-muted leading-relaxed">
          {tr(lang,
            'Des phrases prêtes à montrer ou à envoyer quand tu n’arrives plus à parler ou à expliquer. Touche une carte pour l’afficher en grand.',
            "Ready-made phrases to show or send when you can't speak or explain. Tap a card to display it full screen.")}
        </p>
      </div>

      {/* Qui parle ? */}
      {pickable.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-black uppercase tracking-wider text-app-muted">{tr(lang, 'Qui parle ?', 'Who is speaking?')}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={tr(lang, 'Qui parle ?', 'Who is speaking?')}>
            <button type="button" aria-pressed={!activeSel} onClick={() => chooseAlter(null)} className={tabBtn(!activeSel)}>
              {tr(lang, 'Tous', 'Everyone')}
            </button>
            {pillIds.map(id => (
              <div key={id} className={`flex items-center rounded-xl border overflow-hidden ${activeSel === id ? 'bg-app-accent text-white border-transparent' : 'bg-app-card text-app-text border-app-border'}`}>
                <button type="button" aria-pressed={activeSel === id} onClick={() => chooseAlter(id)} className="px-3.5 py-2.5 min-h-[44px] text-xs font-black tracking-wide">
                  {nameOf(id)}
                </button>
                <button type="button" onClick={() => removePill(id)} aria-label={`${tr(lang, 'Retirer de la liste', 'Remove from list')} : ${nameOf(id) ?? ''}`} className="w-9 min-h-[44px] flex items-center justify-center opacity-70 hover:opacity-100">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-app-muted pointer-events-none" />
            <input
              type="text" value={whoSearch} onChange={e => setWhoSearch(e.target.value)}
              placeholder={tr(lang, 'Chercher un alter', 'Search for an alter')}
              className={`${inputCls} !pl-10`}
            />
            {suggest(whoSearch).length > 0 && (
              <ul className="mt-1 bg-app-card border border-app-border rounded-xl overflow-hidden">
                {suggest(whoSearch).map(a => (
                  <li key={a.id}>
                    <button type="button" onClick={() => chooseAlter(a.id)} className="w-full text-left px-4 py-3 min-h-[44px] text-sm font-semibold text-app-text hover:bg-app-accent/5">
                      {a.alterName}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Onglets */}
      <div className="flex flex-wrap gap-2" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'fav'} onClick={() => { setTab('fav'); setConfirmId(null); }} className={tabBtn(tab === 'fav')}>
          <Star className="w-4 h-4" />
          {tr(lang, 'Favoris', 'Favorites')}
          {data.pinned.length > 0 && <span className="opacity-70">{data.pinned.length}</span>}
        </button>
        {CATEGORIES.map(c => {
          const Icon = c.icon;
          return (
            <button key={c.id} type="button" role="tab" aria-selected={tab === c.id} onClick={() => { setTab(c.id); setConfirmId(null); }} className={tabBtn(tab === c.id)}>
              <Icon className="w-4 h-4" />
              {tr(lang, c.fr, c.en)}
            </button>
          );
        })}
      </div>

      {/* Formulaire création / modification */}
      {form ? (
        <div className="p-4 bg-app-card border border-app-border/40 rounded-2xl space-y-3">
          <h3 className="text-sm font-black text-app-text">
            {form.id ? (tr(lang, 'Modifier la carte', 'Edit card')) : (tr(lang, 'Nouvelle carte', 'New card'))}
          </h3>
          <textarea
            autoFocus
            value={form.text}
            maxLength={MAX_TEXT}
            rows={3}
            onChange={e => setForm({ ...form, text: e.target.value })}
            placeholder={tr(lang, 'Ce que tu veux dire, avec tes mots…', 'What you want to say, in your own words…')}
            className={`${inputCls} resize-none`}
          />
          {!form.builtin && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={tr(lang, 'Catégorie', 'Category')}>
              {CATEGORIES.map(c => (
                <button
                  key={c.id} type="button" aria-pressed={form.category === c.id}
                  onClick={() => setForm({ ...form, category: c.id })}
                  className={`px-3 py-2 min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${form.category === c.id ? 'bg-app-accent text-white border-transparent' : 'bg-app-bg text-app-text border-app-border'}`}
                >
                  {tr(lang, c.fr, c.en)}
                </button>
              ))}
            </div>
          )}
          {!form.builtin && pickable.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-black uppercase tracking-wider text-app-muted">
                {tr(lang, 'Pour qui ?', 'For whom?')} <span className="font-medium normal-case tracking-normal">{tr(lang, '(facultatif — vide = pour tout le monde)', '(optional — empty = for everyone)')}</span>
              </p>
              {form.alterIds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.alterIds.map(id => (
                    <button key={id} type="button" onClick={() => setForm({ ...form, alterIds: form.alterIds.filter(x => x !== id) })}
                      aria-label={`${tr(lang, 'Retirer', 'Remove')} ${nameOf(id) ?? ''}`}
                      className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-full bg-app-accent text-white text-xs font-bold">
                      {nameOf(id) ?? tr(lang, 'Alter verrouillé', 'Locked alter')}
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              )}
              <input type="text" value={formSearch} onChange={e => setFormSearch(e.target.value)} placeholder={tr(lang, 'Chercher un alter', 'Search for an alter')} className={inputCls} />
              {suggest(formSearch, form.alterIds).length > 0 && (
                <ul className="bg-app-card border border-app-border rounded-xl overflow-hidden">
                  {suggest(formSearch, form.alterIds).map(a => (
                    <li key={a.id}>
                      <button type="button" onClick={() => { setForm({ ...form, alterIds: [...form.alterIds, a.id] }); setFormSearch(''); }}
                        className="w-full text-left px-4 py-3 min-h-[44px] text-sm font-semibold text-app-text hover:bg-app-accent/5">
                        {a.alterName}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2 items-center">
            <button type="button" onClick={saveForm} disabled={!form.text.trim()} className="px-5 py-3 min-h-[44px] rounded-xl bg-app-accent text-white text-xs font-extrabold uppercase tracking-widest hover:opacity-90 disabled:opacity-40 transition-opacity">
              {tr(lang, 'Enregistrer', 'Save')}
            </button>
            <button type="button" onClick={() => setForm(null)} className="px-4 py-3 min-h-[44px] rounded-xl bg-app-card border border-app-border text-xs font-black text-app-text">
              {tr(lang, 'Annuler', 'Cancel')}
            </button>
            {form.builtin && form.id && form.id in data.overrides && (
              <button type="button" onClick={resetOverride} className="flex items-center gap-1.5 px-3 py-3 min-h-[44px] text-xs font-bold text-app-muted hover:text-app-text">
                <RotateCcw className="w-3.5 h-3.5" />
                {tr(lang, 'Texte d’origine', 'Original text')}
              </button>
            )}
            <span className="ml-auto text-[11px] text-app-muted">{form.text.length}/{MAX_TEXT}</span>
          </div>
        </div>
      ) : (
        <button type="button" onClick={openNew} className="flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-app-accent text-white text-xs font-extrabold uppercase tracking-widest hover:opacity-90 transition-opacity">
          <Plus className="w-4 h-4" />
          {tr(lang, 'Créer une carte', 'Create a card')}
        </button>
      )}

      {/* Liste */}
      {visible.length === 0 ? (
        <div className="text-center p-10 bg-app-card/35 rounded-2xl border border-app-border/25 text-sm text-app-muted">
          {activeSel
            ? trf(lang, 'Rien pour {0} ici pour l’instant. Crée sa première carte avec le bouton ci-dessus : elle sera rangée dans son coin.', 'Nothing for {0} here yet. Create their first card with the button above — it will be kept in their own space.', [nameOf(activeSel) ?? ''])
            : tab === 'fav'
            ? (tr(lang, 'Aucun favori pour l’instant. Touche l’étoile d’une carte pour l’épingler ici.', 'No favorites yet. Tap the star on a card to pin it here.'))
            : (tr(lang, 'Aucune carte dans cette catégorie. Crée la tienne ci-dessus.', 'No cards in this category. Create your own above.'))}
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((c, i) => {
            const meta = catMeta(c.category);
            const confirming = confirmId === c.id;
            const tags = c.alterIds.filter(id => id !== activeSel).map(nameOf).filter((n): n is string => !!n);
            return (
              <React.Fragment key={c.id}>
              <li className="flex items-stretch bg-app-card border border-app-border/40 rounded-2xl overflow-hidden" style={{ borderLeft: `5px solid ${meta.color}` }}>
                <button
                  type="button"
                  onClick={() => setShowIndex(i)}
                  className="flex-1 min-w-0 text-left px-4 py-4 text-base font-semibold text-app-text leading-snug hover:bg-app-accent/5 transition-colors"
                  aria-label={`${tr(lang, 'Afficher en grand', 'Show full screen')} : ${c.text}`}
                >
                  {c.text}
                  {tags.length > 0 && (
                    <span className="flex flex-wrap gap-1.5 mt-2">
                      {tags.map(n => <span key={n} className="px-2 py-0.5 rounded-full bg-app-bg border border-app-border text-[11px] font-bold text-app-muted">{n}</span>)}
                    </span>
                  )}
                  {c.edited && <span className="ml-2 text-[10px] font-bold text-app-muted">{tr(lang, '(modifiée)', '(edited)')}</span>}
                </button>
                {confirming ? (
                  <div className="flex flex-col justify-center gap-1.5 px-3 shrink-0">
                    <button type="button" onClick={() => removeCard(c)} className="px-3 py-2 rounded-lg bg-red-500 text-white text-[11px] font-black uppercase tracking-wider">
                      {c.builtin ? (tr(lang, 'Masquer', 'Hide')) : (tr(lang, 'Supprimer', 'Delete'))}
                    </button>
                    <button type="button" onClick={() => setConfirmId(null)} className="px-3 py-2 rounded-lg bg-app-bg border border-app-border text-[11px] font-bold text-app-muted">
                      {tr(lang, 'Annuler', 'Cancel')}
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center shrink-0 pr-1">
                    <button type="button" onClick={() => togglePin(c.id)} aria-pressed={isPinned(c.id)} aria-label={tr(lang, 'Favori', 'Favorite')} className={iconBtn}>
                      <Star className="w-5 h-5" style={isPinned(c.id) ? { fill: '#F59E0B', color: '#F59E0B' } : undefined} />
                    </button>
                    <button type="button" onClick={() => openEdit(c)} aria-label={tr(lang, 'Modifier', 'Edit')} className={iconBtn}>
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setConfirmId(c.id)} aria-label={c.builtin ? (tr(lang, 'Masquer', 'Hide')) : (tr(lang, 'Supprimer', 'Delete'))} className={`${iconBtn} hover:!text-red-500`}>
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </li>
              </React.Fragment>
            );
          })}
        </ul>
      )}

      {visible.length > 0 && (
        <button type="button" onClick={() => setShowIndex(0)} className="flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-app-card border border-app-border text-xs font-black uppercase tracking-wider text-app-text hover:border-app-accent/40 transition-colors">
          <Maximize2 className="w-4 h-4" />
          {tr(lang, 'Afficher en grand', 'Show full screen')}
        </button>
      )}

      {data.hidden.length > 0 && (
        <button type="button" onClick={restoreHidden} className="flex items-center gap-1.5 text-xs font-bold text-app-muted hover:text-app-text underline underline-offset-2">
          <Check className="w-3.5 h-3.5" />
          {trf(lang, 'Restaurer les cartes masquées ({0})', 'Restore hidden cards ({0})', [data.hidden.length])}
        </button>
      )}

      {showIndex !== null && visible.length > 0 && (
        <ShowMode
          cards={visible}
          index={Math.min(showIndex, visible.length - 1)}
          setIndex={setShowIndex}
          lang={lang}
          activeAlterId={activeSel}
          onClose={() => setShowIndex(null)}
        />
      )}
    </div>
  );
}
