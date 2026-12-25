import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Lang, tr } from './i18n';
import { SavedAlter } from './types';
import { isAlterLocked } from './journalFolders';
import EmotionIcon from './MoodFace';
import MoodMonth from './MoodMonth';
import MoodAlterPicker from './MoodAlterPicker';
import { EMOTIONS, QUADRANTS, Emotion, MoodEntry, Quadrant, loadMoods, saveMoods, MOOD_SYSTEM_ID, MOOD_UNKNOWN_ID } from './moods';

const colorOf = (q: Quadrant) => QUADRANTS.find(x => x.q === q)!.color;

interface Props { lang: Lang; dek: CryptoKey | null; vaultActive: boolean; savedAlters: SavedAlter[]; unlockedAlterIds: string[]; activeSystemId: string }

export default function MoodPage({ lang, dek, vaultActive, savedAlters, unlockedAlterIds, activeSystemId }: Props) {
  const [entries, setEntries] = useState<MoodEntry[] | null>(null);
  const [who, setWho] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string[]>([]);
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => new Date().toDateString());
  const [quad, setQuad] = useState<Quadrant>('yellow');
  const [picked, setPicked] = useState<Emotion | null>(null);
  const [note, setNote] = useState('');
  const [toDelete, setToDelete] = useState('');
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    loadMoods(dek).then(list => {
      setEntries(list);
      // Coffre activé après coup : on réécrit pour chiffrer ce qui était encore en clair.
      if (dek && list.length) saveMoods(list, dek, vaultActive);
    });
  }, [dek]);

  const alters = savedAlters.filter(a => (a.systemId || 'main') === activeSystemId && !isAlterLocked(a, unlockedAlterIds));
  const systemSelected = who.includes(MOOD_SYSTEM_ID);
  const selected = alters.filter(a => who.includes(a.id));
  // « Flou » peut s'enregistrer sans choisir personne.
  const canSave = systemSelected || selected.length > 0 || picked?.q === 'blur';
  const label = (x: { fr: string; en: string }) => tr(lang, x.fr, x.en);
  const update = (next: MoodEntry[]) => { setEntries(next); saveMoods(next, dek, vaultActive); };
  const add = () => {
    if (!canSave || !picked || !entries) return;
    // Une entrée par alter : chacun garde son historique, et on peut en supprimer une sans toucher aux autres.
    const base = { systemId: activeSystemId, at: Date.now(), emotion: picked.id, note: note.trim() || undefined };
    const newEntries = systemSelected
      ? [{ ...base, id: crypto.randomUUID() }]
      : selected.length
        ? selected.map(alter => ({ ...base, id: crypto.randomUUID(), alterId: alter.id }))
        : [{ ...base, id: crypto.randomUUID(), alterId: MOOD_UNKNOWN_ID }];
    update([...entries, ...newEntries]);
    setWho([]);
    setMonth(new Date()); setSelectedDay(new Date().toDateString());
    setPicked(null); setNote(''); setSearch('');
  };

  const saveNote = () => {
    if (!editing || !entries) return;
    update(entries.map(x => x.id === editing.id ? { ...x, note: editing.text.trim() || undefined } : x));
    setEditing(null);
  };

  const q = search.trim().toLowerCase();
  const shown = EMOTIONS.filter(e => q ? label(e).toLowerCase().includes(q) : e.q === quad);
  const locked = new Set(savedAlters.filter(a => isAlterLocked(a, unlockedAlterIds)).map(a => a.id));
  const history = (entries || [])
    .filter(e => e.systemId === activeSystemId && (!e.alterId || !locked.has(e.alterId)))
    .filter(e => !filter.length || (filter.includes(MOOD_SYSTEM_ID) ? !e.alterId : !!e.alterId && filter.includes(e.alterId)))
    .sort((a, b) => b.at - a.at);
  const day = (t: number) => new Date(t).toLocaleDateString(lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dayEntries = history.filter(h => new Date(h.at).toDateString() === selectedDay);
  const field = 'w-full rounded-xl border border-app-muted bg-transparent p-3 text-app-text';

  return (
    <div className="space-y-5 text-app-text">
      <h2 className="text-2xl font-black">{tr(lang, 'Humeurs', 'Moods')}</h2>

      <div className="space-y-2">
        <p className="font-bold">{tr(lang, 'Qui parle ?', 'Who is speaking?')}</p>
        <MoodAlterPicker lang={lang} alters={alters} value={who} onChange={setWho} showSystem
          placeholder={selected.length ? tr(lang, 'Ajouter un autre alter…', 'Add another alter…') : tr(lang, 'Tape un nom…', 'Type a name…')} />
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
          <button type="button" onClick={add} disabled={!canSave || !entries} className="w-full rounded-xl p-3 font-black disabled:opacity-50"
            style={{ background: colorOf(picked.q), color: '#2d2a32' }}>
            {canSave ? `${tr(lang, 'Enregistrer', 'Save')} : ${label(picked)}` : tr(lang, 'Choisis d’abord qui parle', 'Choose who is speaking first')}
          </button>
        </div>
      )}

      <div className="space-y-2">
        <MoodAlterPicker lang={lang} alters={alters} value={filter} onChange={setFilter} showSystem
          placeholder={tr(lang, 'Filtrer par alter (vide = tous)', 'Filter by alter (empty = all)')} />
        <MoodMonth lang={lang} entries={history} month={month} onMonth={setMonth} day={selectedDay} onDay={setSelectedDay} />
        {!dayEntries.length && <p className="text-center text-sm text-app-muted">{tr(lang, 'Aucune humeur ce jour-là.', 'No mood on that day.')}</p>}
        {dayEntries.map((h, i) => {
          const e = EMOTIONS.find(x => x.id === h.emotion);
          const alter = savedAlters.find(a => a.id === h.alterId);
          return (
            <div key={h.id}>
              {(i === 0 || day(dayEntries[i - 1].at) !== day(h.at)) && <h3 className="mt-4 mb-2 font-black">{day(h.at)}</h3>}
              {e && (
                <div className="flex items-start gap-3 rounded-xl border border-app-muted p-3">
                  <EmotionIcon e={e} size={52} />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold">{!h.alterId ? tr(lang, 'Système', 'System') : h.alterId === MOOD_UNKNOWN_ID ? tr(lang, 'Non précisé', 'Unspecified') : alter ? alter.alterName || '?' : tr(lang, 'Alter supprimé', 'Deleted alter')} : {label(e)}</p>
                    <p className="text-xs text-app-muted">{new Date(h.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</p>
                    {editing?.id === h.id ? (
                      <div className="mt-2 space-y-2">
                        <textarea autoFocus rows={3} className={field} value={editing.text}
                          aria-label={tr(lang, 'Note', 'Note')} onChange={ev => setEditing({ id: h.id, text: ev.target.value })} />
                        <div className="flex gap-2">
                          <button type="button" onClick={saveNote} className="rounded-full border-2 border-app-muted px-4 py-2 text-sm font-bold">
                            {tr(lang, 'Enregistrer', 'Save')}
                          </button>
                          <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-sm font-bold">
                            {tr(lang, 'Annuler', 'Cancel')}
                          </button>
                        </div>
                      </div>
                    ) : h.note && <p className="text-sm whitespace-pre-wrap break-words">{h.note}</p>}
                  </div>
                  <button type="button" aria-label={tr(lang, 'Modifier la note', 'Edit note')} className="p-2"
                    onClick={() => setEditing({ id: h.id, text: h.note || '' })}>
                    <Pencil size={16} />
                  </button>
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
