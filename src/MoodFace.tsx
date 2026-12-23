import type { JSX } from 'react';
import { Emotion, QUADRANTS, Quadrant } from './moods';

// Une forme par quadrant : lisible même sans la couleur.
const SHAPES: Record<Quadrant, string> = {
  yellow: 'M24 1l6 6 9-1 0 9 8 9-8 9 0 9-9-1-6 6-6-6-9 1 0-9-8-9 8-9 0-9 9 1z',
  red: 'M14 3h20l11 11v20L34 45H14L3 34V14z',
  blue: 'M24 2C35 14 45 21 45 30c0 10-9 16-21 16S3 40 3 30C3 21 13 14 24 2z',
  green: 'M24 3a21 21 0 1 1 0 42 21 21 0 0 1 0-42z',
  blur: 'M12 42a10 10 0 0 1-4-20 16 14 0 0 1 31-6 13 13 0 0 1-2 26z',
};
const INK = '#2d2a32';
const line = (d: string) => <path d={d} />;
const full = (d: string, fill = INK) => <path d={d} fill={fill} stroke="none" />;
const pair = (draw: (x: number) => JSX.Element) => <>{[17, 31].map(x => <g key={x}>{draw(x)}</g>)}</>;
const dot = (x: number, y: number, r: number) => <circle cx={x} cy={y} r={r} fill={INK} stroke="none" />;
const heart = (x: number, y: number) => full(`M${x} ${y + 3}l-4-4c-2-3 2-5 4-2 2-3 6-1 4 2z`, '#c2334d');

const EYES: Record<string, JSX.Element> = {
  dot: pair(x => dot(x, 23, 2)),
  wide: pair(x => <><circle cx={x} cy="23" r="4" fill="#fff" />{dot(x, 23, 1.6)}</>),
  arc: pair(x => line(`M${x - 3} 24q3-5 6 0`)),
  shut: pair(x => line(`M${x - 3} 22q3 4 6 0`)),
  half: pair(x => <>{line(`M${x - 3} 22h6`)}{dot(x, 24, 1.6)}</>),
  side: pair(x => dot(x + 2, 23, 2)),
  up: pair(x => <><circle cx={x} cy="23" r="3.5" fill="#fff" />{dot(x, 21.5, 1.8)}</>),
  down: pair(x => <><circle cx={x} cy="23" r="3.5" fill="#fff" />{dot(x, 24.5, 1.8)}</>),
  hollow: pair(x => <circle cx={x} cy="23" r="3" />),
  x: pair(x => line(`M${x - 3} 20l6 6M${x + 3} 20l-6 6`)),
  star: pair(x => full(`M${x} 18l1.5 3.5 3.5 1.5-3.5 1.5L${x} 28l-1.5-3.5L${x - 5} 23l3.5-1.5z`)),
  heart: pair(x => heart(x, 22)),
  spiral: pair(x => line(`M${x} 23a1.5 1.5 0 0 1 2 1.5a3 3 0 0 1-5-1a4 4 0 0 1 7-3`)),
  wink: <>{line('M14 24q3-5 6 0')}{dot(31, 23, 2)}</>,
};
const BROWS: Record<string, string> = {
  angry: 'M12 15l9 4M36 15l-9 4', sad: 'M12 19l8-4M36 19l-8-4', up: 'M13 17q4-4 8-1M27 16q4-3 8 1',
  flat: 'M13 17h8M27 17h8', oneup: 'M13 18h8M27 16q4-4 8-1',
};
const MOUTHS: Record<string, JSX.Element> = {
  smile: line('M18 33q6 5 12 0'),
  grin: full('M15 31h18q-2 10-9 10t-9-10z'),
  small: line('M21 34q3 2 6 0'),
  smirk: line('M18 35q8 2 13-4'),
  frown: line('M17 37q7-7 14 0'),
  flat: line('M18 34h12'),
  wavy: line('M16 35q3-4 5 0t5 0t5 0'),
  grit: <><rect x="16" y="31" width="16" height="7" rx="2" fill="#fff" />{line('M16 34.5h16M21 31v7M27 31v7')}</>,
  o: <circle cx="24" cy="35" r="3" />,
  open: <ellipse cx="24" cy="36" rx="4" ry="6" fill={INK} />,
  yell: full('M16 40q1-10 8-10t8 10z'),
  tongue: <>{line('M17 32q7 5 14 0')}<path d="M21 34v4a3 3 0 0 0 6 0v-4z" fill="#d9607a" /></>,
};
const EXTRAS: Record<string, JSX.Element> = {
  blush: pair(x => <ellipse cx={x < 24 ? 12 : 36} cy="30" rx="3.5" ry="2" fill="#d9607a" opacity=".7" stroke="none" />),
  tear: full('M14 27q4 6 0 8t0-8z', '#2f6fc4'),
  sweat: full('M39 12q6 8 0 10t0-10z', '#4aa3df'),
  spark: full('M40 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', '#fff'),
  steam: line('M5 13q-3-3 0-6t0-6M43 13q3-3 0-6t0-6'),
  zzz: line('M34 6h6l-6 6h6M42 1h4l-4 4h4'),
  heart: heart(40, 9),
  bulb: <><circle cx="40" cy="8" r="5" fill="#fff" />{line('M38 15h4')}</>,
  leaf: <path d="M24 12q0-9 9-9q0 9-9 9z" fill="#3f7d52" />,
  puff: line('M36 36q4-3 7 0t-2 4'),
  shield: <path d="M35 34h11v5q-2 6-5.5 7q-3.500-1-5.500-7z" fill="#fff" />,
  question: line('M37 7q1-5 6-3t-1 7v2M42 17v.5'),
};

export default function EmotionIcon({ e, size = 56 }: { e: Emotion; size?: number }) {
  const [eyes, brows, mouth, extra] = e.face.split(' ');
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" overflow="visible">
      <path d={SHAPES[e.q]} fill={QUADRANTS.find(x => x.q === e.q)!.color} />
      <g stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {EYES[eyes]}
        {BROWS[brows] && line(BROWS[brows])}
        {MOUTHS[mouth]}
        {EXTRAS[extra]}
      </g>
    </svg>
  );
}
