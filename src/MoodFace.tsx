/// <reference types="vite/client" />
import { Emotion } from './moods';

// Un personnage par émotion, rangé sous son identifiant : src/assets/moods/red-0.webp = Colère.
const IMAGES = import.meta.glob('./assets/moods/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export default function EmotionIcon({ e, size = 80 }: { e: Emotion; size?: number }) {
  const src = IMAGES[`./assets/moods/${e.id}.webp`];
  if (src) return <img src={src} width={size} height={size} alt="" draggable={false} />;
  // « Flou » n'a pas d'image : un petit nuage perplexe.
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M12 42a10 10 0 0 1-4-20 16 14 0 0 1 31-6 13 13 0 0 1-2 26z" fill="#b4b2b8" />
      <g stroke="#2d2a32" strokeWidth="2" strokeLinecap="round" fill="none">
        <path d="M17 24a1.5 1.5 0 0 1 2 1.500a3 3 0 0 1-5-1a4 4 0 0 1 7-3M31 24a1.500 1.500 0 0 1 2 1.5a3 3 0 0 1-5-1a4 4 0 0 1 7-3M16 35q3-4 5 0t5 0t5 0" />
      </g>
    </svg>
  );
}
