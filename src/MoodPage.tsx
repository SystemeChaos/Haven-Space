import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Lang, tr } from './i18n';
import { SavedAlter } from './types';
import { isAlterLocked } from './journalFolders';
import EmotionIcon from './MoodFace';
import { EMOTIONS, QUADRANTS, Emotion, MoodEntry, Quadrant, loadMoods, saveMoods } from './moods';

const colorOf = (q: Quadrant) => QUADRANTS.find(x => x.q === q)!.color;

interface Props { lang: Lang; dek: CryptoKey | null; vaultActive: boolean; savedAlters: SavedAlter[]; unlockedAlterIds: string[]; activeSystemId: string }

export default function MoodPage({ lang, dek, vaultActive, savedAlters, unlockedAlterIds, activeSystemId }: Props) {
  const [entries, setEntries] = useState<MoodEntry[] | null>(null);
  const [who, setWho] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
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
  const selected = alters.filter(a => who.includes(a.id));
  // Recherche sans tenir compte des accents ; 8 suggestions au plus, même avec des centaines d'alters.
  const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const suggestions = plain(name) ? alters.filter(a => !who.includes(a.id) && plain(a.alterName || '').includes(plain(name))).slice(0, 8) : [];
  const label = (x: { fr: string; en: string }) => tr(lang, x.fr, x.en);
  const update = (next: MoodEntry[]) => { setEntries(next); saveMoods(next, dek, vaultActive); };
  const add = () => {
    if (!selected.length || !picked || !entries) return;
    // Une entrée par alter : chacun garde son historique, et on peut en supprimer une sans toucher aux autres.
    const base = { systemId: activeSystemId, at: Date.now(), emotion: picked.id, note: note.trim() || undefined };
    update([...entries, ...selected.map(alter => ({ ...base, id: crypto.randomUUID(), alterId: alter.id }))]);
    setWho([]);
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

      <div className="space-y-2">
        <p className="font-bold">{tr(lang, 'Qui parle ?', 'Who is speaking?')}</p>
        {selected.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selected.map(alter => (
              <button key={alter.id} type="button" onClick={() => setWho(who.filter(id => id !== alter.id))}
                className="rounded-full border-2 border-app-muted px-4 py-2 font-bold"
                aria-label={`${tr(lang, 'Retirer', 'Remove')} ${alter.alterName || '?'}`}>
                {alter.alterName || '?'} ✕
              </button>
            ))}
          </div>
        )}
        <input value={name} onChange={e => setName(e.target.value)} className={field}
          placeholder={selected.length ? tr(lang, 'Ajouter un autre alter…', 'Add another alter…') : tr(lang, 'Tape un nom…', 'Type a name…')} />
        <div className="flex flex-wrap gap-2">
          {suggestions.map(a => (
            <button key={a.id} type="button" onClick={() => { setWho([...who, a.id]); setName(''); }}
              className="rounded-full border border-app-muted px-4 py-2 text-sm font-bold">
              {a.alterName || '?'}
            </button>
          ))}
          {plain(name) && !suggestions.length && <span className="text-sm text-app-muted">{tr(lang, 'Aucun alter trouvé', 'No alter found')}</span>}
        </div>
      </div>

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
          <button type="button" onClick={add} disabled={!selected.length || !entries} className="w-full rounded-xl p-3 font-black disabled:opacity-50"
            style={{ background: colorOf(picked.q), color: '#2d2a32' }}>
            {selected.length ? `${tr(lang, 'Enregistrer', 'Save')} : ${label(picked)}` : tr(lang, 'Choisis d’abord qui parle', 'Choose who is speaking first')}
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
