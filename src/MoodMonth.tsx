import { Lang, tr } from './i18n';
import { EMOTIONS, QUADRANTS, MoodEntry } from './moods';

/** Dégradé proportionnel : les couleurs se fondent aux bords mais restent reconnaissables. */
function background(list: MoodEntry[]): string | undefined {
  const stops: string[] = [];
  let start = 0;
  for (const x of QUADRANTS) {
    const part = list.filter(h => EMOTIONS.find(e => e.id === h.emotion)?.q === x.q).length / list.length * 100;
    if (!part) continue;
    stops.push(`${x.color} ${start + part * 0.2}%`, `${x.color} ${start + part * 0.8}%`);
    start += part;
  }
  return stops.length ? `linear-gradient(135deg, ${stops.join(', ')})` : undefined;
}

interface Props { lang: Lang; entries: MoodEntry[]; month: Date; onMonth: (d: Date) => void; day: string; onDay: (d: string) => void }

export default function MoodMonth({ lang, entries, month, onMonth, day, onDay }: Props) {
  const y = month.getFullYear(), m = month.getMonth();
  const blanks = (new Date(y, m, 1).getDay() + 6) % 7; // semaine qui commence le lundi
  const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1));
  const arrow = 'rounded-full border border-app-muted px-4 py-2 font-black';

  return (
    <div className="space-y-2 max-w-md mx-auto w-full">
      <div className="flex items-center justify-between">
        <button type="button" className={arrow} aria-label={tr(lang, 'Mois précédent', 'Previous month')} onClick={() => onMonth(new Date(y, m - 1, 1))}>‹</button>
        <h3 className="font-black capitalize">{month.toLocaleDateString(lang, { month: 'long', year: 'numeric' })}</h3>
        <button type="button" className={arrow} aria-label={tr(lang, 'Mois suivant', 'Next month')} onClick={() => onMonth(new Date(y, m + 1, 1))}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
        {days.map(d => {
          const key = d.toDateString();
          const list = entries.filter(h => new Date(h.at).toDateString() === key);
          const bg = background(list);
          return (
            <button key={key} type="button" onClick={() => onDay(key)} aria-pressed={day === key}
              aria-label={`${d.toLocaleDateString(lang)} (${list.length})`}
              className="aspect-square rounded-lg text-xs font-bold"
              style={{ background: bg, color: bg ? '#2d2a32' : undefined, border: day === key ? '3px solid currentColor' : '1px solid rgba(128,128,128,.35)' }}>
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}
