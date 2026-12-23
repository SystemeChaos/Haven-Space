/** backupExtras.ts — sections de sauvegarde lues/écrites directement dans le stockage. */
import { loadCommCards, saveCommCards, sanitizeCommCards, mergeCommCards } from './CommunicationCards';
import { loadPlanning, savePlanning, loadEisenhower, saveEisenhower } from './PlanningPage';
import { loadMapping, saveMapping } from './MappingPage';
import { loadMoods, saveMoods } from './moods';

/** Fusion de listes : on ajoute ce qui manque, ce qui est déjà ici gagne. */
export function mergeList<T>(current: T[], incoming: unknown): T[] {
  const key = (x: any) => x?.id ?? JSON.stringify(x);
  const seen = new Set(current.map(key));
  return [...current, ...(Array.isArray(incoming) ? (incoming as T[]) : []).filter(x => x != null && !seen.has(key(x)))];
}

export async function collectStored(systemIds: string[], dek: CryptoKey | null) {
  const planningBySystem: Record<string, any> = {}, eisenhowerBySystem: Record<string, any> = {}, mappingBySystem: Record<string, any> = {};
  for (const id of systemIds) {
    planningBySystem[id] = await loadPlanning(id, dek);
    eisenhowerBySystem[id] = await loadEisenhower(id, dek);
    mappingBySystem[id] = await loadMapping(id, dek);
  }
  return { moods: await loadMoods(dek), commCards: await loadCommCards(dek), planningBySystem, eisenhowerBySystem, mappingBySystem };
}

export async function applyStored(data: any, mode: 'replace' | 'merge', dek: CryptoKey | null, vault: boolean) {
  const merge = mode === 'merge';
  if (Array.isArray(data.moods)) await saveMoods(merge ? mergeList(await loadMoods(dek), data.moods) : data.moods, dek, vault);
  if (data.commCards && typeof data.commCards === 'object') {
    const incoming = sanitizeCommCards(data.commCards);
    await saveCommCards(merge ? mergeCommCards(await loadCommCards(dek), incoming) : incoming, dek, vault);
  }
  for (const [id, list] of Object.entries<any>(data.planningBySystem || {})) {
    if (Array.isArray(list)) await savePlanning(merge ? mergeList(await loadPlanning(id, dek), list) : list, id, dek, vault);
  }
  for (const [id, list] of Object.entries<any>(data.eisenhowerBySystem || {})) {
    if (Array.isArray(list)) await saveEisenhower(merge ? mergeList(await loadEisenhower(id, dek), list) : list, id, dek, vault);
  }
  for (const [id, map] of Object.entries<any>(data.mappingBySystem || {})) {
    if (!map || !Array.isArray(map.nodes) || !Array.isArray(map.relations)) continue;
    if (!merge) { await saveMapping(map, id, dek, vault); continue; }
    const cur = await loadMapping(id, dek);
    const customTypes = mergeList(cur.customTypes ?? [], map.customTypes);
    await saveMapping({ nodes: mergeList(cur.nodes, map.nodes), relations: mergeList(cur.relations, map.relations), ...(customTypes.length ? { customTypes } : {}) }, id, dek, vault);
  }
}
