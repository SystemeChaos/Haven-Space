import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Lang, tr } from './i18n';
import { SavedAlter } from './types';
import { isAlterLocked } from './journalFolders';
import { EMOTIONS, QUADRANTS, Emotion, MoodEntry, Quadrant, loadMoods, saveMoods } from './moods';

// Une forme par quadrant : lisible même sans la couleur.
const SHAPES: Record<Quadrant, string> = {
  yellow: 'M24 2l6 7 9-1-1 9 8 7-8 7 1 9-9-1-6 7-6-7-9 1 1-9-8-7 8-7-1-9 9 1z',
  red: 'M14 4h20l10 10v20L34 44H14L4 34V14z',
  blue: 'M24 3C34 15 43 23 43 30c0 9-8 15-19 15S5 39 5 30C5 23 14 15 24 3z',
  green: 'M24 4a20 20 0 1 1 0 40 20 20 0 0 1 0-40z',
  blur: 'M13 38a10 10 0 0 1-2-20 13 13 0 0 1 24-4 11 11 0 0 1 2 24z',
};
const BROWS: Record<string, string> = { a: 'M13 17l8 4M35 17l-8 4', s: 'M13 21l8-4M35 21l-8-4' };
const colorOf = (q: Quadrant) => QUADRANTS.find(x => x.q === q)!.color;

export function EmotionIcon({ e, size = 48 }: { e: Emotion; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path d={SHAPES[e.q]} fill={colorOf(e.q)} />
      <g stroke="#2d2a32" strokeWidth="2.2" strokeLinecap="round" fill="none">
        {e.eyes === 'c'
          ? <path d="M14 24q3-4 6 0M28 24q3-4 6 0" />
          : [17, 31].map(x => <circle key={x} cx={x} cy="24" r={e.eyes === 'w' ? 2.6 : 1.4} fill="#2d2a32" />)}
        {BROWS[e.eyes] && <path d={BROWS[e.eyes]} />}
        {e.mouth === 9 ? <ellipse cx="24" cy="34" rx="3.5" ry="4" /> : <path d={`M17 ${33 - e.mouth / 2}q7 ${e.mouth * 1.6} 14 0`} />}
      </g>
    </svg>
  );
}

interface Props { lang: Lang; dek: CryptoKey | null; vaultActive: boolean; savedAlters: SavedAlter[]; unlockedAlterIds: string[]; activeSystemId: string }

export default function MoodPage({ lang, dek, vaultActive, savedAlters, unlockedAlterIds, activeSystemId }: Props) {
  const [entries, setEntries] = useState<MoodEntry[] | null>(null);
  const [who, setWho] = useState('');
  const [search, setSearch] = useState('');
  const [quad, setQuad] = useState<Quadrant>('yellow');
  const [picked, setPicked] = useState<Emotion | null>(null);
  const [note, setNote] = useState('');
  const [toDelete, setToDelete] = useState('');

  useEffect(() => {
    loadMoods(dek).then(list => {
      setEntries(list);
      // Coffre activé après coup : on réécrit pour chiffrer ce qui était encore en clair.
      if (dek && list.length) saveMoods(list, dek, vaultActive);
    });
  }, [dek]);

  const alters = savedAlters.filter(a => (a.systemId || 'main') === activeSystemId && !isAlterLocked(a, unlockedAlterIds));
  const label = (x: { fr: string; en: string }) => tr(lang, x.fr, x.en);
  const update = (next: MoodEntry[]) => { setEntries(next); saveMoods(next, dek, vaultActive); };
  const add = () => {
    if (!who || !picked || !entries) return;
    update([...entries, { id: crypto.randomUUID(), alterId: who, systemId: activeSystemId, at: Date.now(), emotion: picked.id, note: note.trim() || undefined }]);
    setPicked(null); setNote(''); setSearch('');
  };

  const q = search.trim().toLowerCase();
  const shown = EMOTIONS.filter(e => q ? label(e).toLowerCase().includes(q) : e.q === quad);
  const locked = new Set(savedAlters.filter(a => isAlterLocked(a, unlockedAlterIds)).map(a => a.id));
  const history = (entries || [])
    .filter(e => e.systemId === activeSystemId && !locked.has(e.alterId))
    .sort((a, b) => b.at - a.at);
  const day = (t: number) => new Date(t).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const field = 'w-full rounded-xl border border-app-muted bg-transparent p-3 text-app-text';

  return (
    <div className="space-y-5 text-app-text">
      <h2 className="text-2xl font-black">{tr(lang, 'Humeurs', 'Moods')}</h2>

      <label className="block space-y-1">
        <span className="font-bold">{tr(lang, 'Qui parle ?', 'Who is speaking?')}</span>
        <select value={who} onChange={e => setWho(e.target.value)} className={field}>
          <option value="">{tr(lang, 'Choisir un alter', 'Choose an alter')}</option>
          {alters.map(a => <option key={a.id} value={a.id}>{a.alterName || '?'}</option>)}
        </select>
      </label>

      <input value={search} onChange={e => setSearch(e.target.value)} placeholder={tr(lang, 'Chercher une émotion', 'Search an emotion')} className={field} />
      <div className="flex flex-wrap gap-2">
        {QUADRANTS.map(x => (
          <button key={x.q} type="button" aria-pressed={!q && quad === x.q} onClick={() => { setQuad(x.q); setSearch(''); }}
            className="rounded-full px-3 py-2 text-sm font-bold border-2"
            style={{ borderColor: x.color, background: !q && quad === x.q ? x.color : 'transparent', color: !q && quad === x.q ? '#2d2a32' : undefined }}>
            {label(x)}
          </button>
        ))}
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(92px, 1fr))' }}>
        {shown.map(e => (
          <button key={e.id} type="button" aria-pressed={picked?.id === e.id} onClick={() => setPicked(e)}
            className="flex flex-col items-center gap-1 rounded-xl p-2 text-xs font-bold"
            style={{ border: `2px solid ${picked?.id === e.id ? colorOf(e.q) : 'transparent'}` }}>
            <EmotionIcon e={e} />{label(e)}
          </button>
        ))}
      </div>

      {picked && (
        <div className="space-y-2">
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} className={field}
            placeholder={tr(lang, 'Pourquoi ? (facultatif)', 'Why? (optional)')} />
          <button type="button" onClick={add} disabled={!who || !entries} className="w-full rounded-xl p-3 font-black disabled:opacity-50"
            style={{ background: colorOf(picked.q), color: '#2d2a32' }}>
            {who ? `${tr(lang, 'Enregistrer', 'Save')} : ${label(picked)}` : tr(lang, 'Choisis d’abord qui parle', 'Choose who is speaking first')}
          </button>
        </div>
      )}

      <div className="space-y-2">
        {history.map((h, i) => {
          const e = EMOTIONS.find(x => x.id === h.emotion);
          const alter = savedAlters.find(a => a.id === h.alterId);
          return (
            <div key={h.id}>
              {(i === 0 || day(history[i - 1].at) !== day(h.at)) && <h3 className="mt-4 mb-2 font-black">{day(h.at)}</h3>}
              {e && (
                <div className="flex items-start gap-3 rounded-xl border border-app-muted p-3">
                  <EmotionIcon e={e} size={36} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold">{alter ? alter.alterName || '?' : tr(lang, 'Alter supprimé', 'Deleted alter')} : {label(e)}</p>
                    <p className="text-xs text-app-muted">{new Date(h.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</p>
                    {h.note && <p className="text-sm whitespace-pre-wrap break-words">{h.note}</p>}
                  </div>
                  <button type="button" aria-label={tr(lang, 'Supprimer', 'Delete')} className="p-2 text-sm font-bold"
                    onClick={() => toDelete === h.id ? update(entries!.filter(x => x.id !== h.id)) : setToDelete(h.id)}>
                    {toDelete === h.id ? tr(lang, 'Confirmer ?', 'Confirm?') : <Trash2 size={16} />}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
