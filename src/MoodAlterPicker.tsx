import { useState } from 'react';
import { Lang, tr } from './i18n';
import { SavedAlter } from './types';

// Recherche sans tenir compte des accents ; 8 suggestions au plus, même avec des centaines d'alters.
const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface Props { lang: Lang; alters: SavedAlter[]; value: string[]; onChange: (ids: string[]) => void; placeholder: string }

export default function MoodAlterPicker({ lang, alters, value, onChange, placeholder }: Props) {
  const [name, setName] = useState('');
  const selected = alters.filter(a => value.includes(a.id));
  const suggestions = plain(name) ? alters.filter(a => !value.includes(a.id) && plain(a.alterName || '').includes(plain(name))).slice(0, 8) : [];

  return (
    <div className="space-y-2">
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map(a => (
            <button key={a.id} type="button" onClick={() => onChange(value.filter(id => id !== a.id))}
              className="rounded-full border-2 border-app-muted px-4 py-2 font-bold"
              aria-label={`${tr(lang, 'Retirer', 'Remove')} ${a.alterName || '?'}`}>
              {a.alterName || '?'} ✕
            </button>
          ))}
        </div>
      )}
      <input value={name} onChange={e => setName(e.target.value)} placeholder={placeholder}
        className="w-full rounded-xl border border-app-muted bg-transparent p-3 text-app-text" />
      <div className="flex flex-wrap gap-2">
        {suggestions.map(a => (
          <button key={a.id} type="button" onClick={() => { onChange([...value, a.id]); setName(''); }}
            className="rounded-full border border-app-muted px-4 py-2 text-sm font-bold">
            {a.alterName || '?'}
          </button>
        ))}
        {plain(name) && !suggestions.length && <span className="text-sm text-app-muted">{tr(lang, 'Aucun alter trouvé', 'No alter found')}</span>}
      </div>
    </div>
  );
}
