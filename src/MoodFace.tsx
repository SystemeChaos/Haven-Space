/// <reference types="vite/client" />
import { Emotion } from './moods';

// Un personnage par émotion, rangé sous son identifiant : src/assets/moods/red-0.webp = Colère.
const IMAGES = import.meta.glob('./assets/moods/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export default function EmotionIcon({ e, size = 80 }: { e: Emotion; size?: number }) {
  return <img src={IMAGES[`./assets/moods/${e.id}.webp`]} width={size} height={size} alt="" draggable={false} />;
}
