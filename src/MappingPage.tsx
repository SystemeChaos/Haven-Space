/**
 * MappingPage.tsx — Heaven Space
 * Page de mapping en toile — visualisation des relations entre alters
 * Drag & drop, relations typées, légende, adapté aux thèmes
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Plus, X, Save, GitBranch, Pencil, Trash2 } from 'lucide-react';
import { SavedAlter } from './types';
import { readMaybeEncrypted, writeMaybeEncrypted } from './vaultStorage';
import { tr, type Lang } from './i18n';

// ─── Types ──────────────────────────────────────────────────────────────────

export type BuiltinRelationType =
  | 'partner'
  | 'protector'
  | 'sibling'
  | 'parent'
  | 'friend'
  | 'caretaker'
  | 'indifference'
  | 'tension'
  | 'conflict'
  | 'persecutor'
  | 'distance';

/** Un type de base, ou l'identifiant d'un type personnalisé ('custom-…'). */
export type RelationType = BuiltinRelationType | (string & {});

/** Ton d'une relation : il décide du trait (plein, pointillé…) et du classement dans la légende. */
export type RelationTone = 'positive' | 'neutral' | 'negative';

export interface CustomRelationType {
  id: string;
  label: string;
  tone: RelationTone;
  /** Couleur choisie ; absente = couleur par défaut du ton. */
  color?: string;
}

export interface MappingRelation {
  id: string;
  sourceId: string;
  targetId: string;
  type: RelationType;
  label?: string;
}

export interface MappingNode {
  id: string;
  x: number;
  y: number;
}

export interface MappingData {
  nodes: MappingNode[];
  relations: MappingRelation[];
  customTypes?: CustomRelationType[];
}

export interface RelationStyle {
  label: string;
  labelEn: string;
  color: string;
  dash: string;
  width: number;
  arrow: boolean;
}

export const RELATION_CONFIG: Record<BuiltinRelationType, RelationStyle> = {
  partner:      { label: 'Partenaires / Mariés',  labelEn: 'Partners / Married',    color: '#F472B6', dash: 'none', width: 3,   arrow: false },
  protector:    { label: 'Protecteur / Protégé',  labelEn: 'Protector / Protected', color: '#60A5FA', dash: 'none', width: 2,   arrow: true  },
  sibling:      { label: 'Frère / Sœur',           labelEn: 'Siblings',              color: '#34D399', dash: 'none', width: 2,   arrow: false },
  parent:       { label: 'Parent / Enfant',        labelEn: 'Parent / Child',        color: '#FB923C', dash: 'none', width: 2,   arrow: true  },
  friend:       { label: 'Ami·e',                  labelEn: 'Friend',                color: '#A78BFA', dash: 'none', width: 1.5, arrow: false },
  caretaker:    { label: 'Soignant',               labelEn: 'Caretaker',             color: '#22D3EE', dash: 'none', width: 2,   arrow: true  },
  indifference: { label: 'Indifférence',           labelEn: 'Indifference',          color: '#9CA3AF', dash: '1 3', width: 1,   arrow: false },
  tension:      { label: 'Tension',                labelEn: 'Tension',               color: '#FCD34D', dash: '6 4', width: 1.5, arrow: false },
  conflict:     { label: 'Conflit',                labelEn: 'Conflict',              color: '#F87171', dash: '4 2', width: 2.5, arrow: false },
  persecutor:   { label: 'Persécuteur',            labelEn: 'Persecutor',            color: '#DC2626', dash: '4 2', width: 3,   arrow: true  },
  distance:     { label: 'Distance / Évitement',   labelEn: 'Distance / Avoidance',  color: '#9CA3AF', dash: '2 4', width: 1,   arrow: false },
};

export const TONE_STYLE: Record<RelationTone, { color: string; dash: string; width: number }> = {
  positive: { color: '#2DD4BF', dash: 'none', width: 2 },
  neutral:  { color: '#94A3B8', dash: '3 3',  width: 1.5 },
  negative: { color: '#FB7185', dash: '4 2',  width: 2 },
};

/** Style d'une relation, qu'elle soit de base ou personnalisée (un type supprimé retombe sur un trait neutre). */
export function getRelationConfig(type: RelationType, customTypes: CustomRelationType[] = []): RelationStyle {
  const builtin = (RELATION_CONFIG as Record<string, RelationStyle>)[type];
  if (builtin) return builtin;
  const custom = customTypes.find(c => c.id === type);
  if (custom) {
    const tone = TONE_STYLE[custom.tone] ?? TONE_STYLE.neutral;
    return { label: custom.label, labelEn: custom.label, color: custom.color || tone.color, dash: tone.dash, width: tone.width, arrow: false };
  }
  return { label: 'Autre relation', labelEn: 'Other relation', color: '#9CA3AF', dash: '3 3', width: 1.5, arrow: false };
}

const BUILTIN_BY_TONE: Record<RelationTone, BuiltinRelationType[]> = {
  positive: ['partner', 'protector', 'sibling', 'parent', 'friend', 'caretaker'],
  neutral: ['indifference'],
  negative: ['tension', 'conflict', 'persecutor', 'distance'],
};

const STORAGE_KEY = 'heaven_space_mapping';

export async function loadMapping(systemId: string = 'main', dek: CryptoKey | null = null): Promise<MappingData> {
  const key = systemId === 'main' ? STORAGE_KEY : `${STORAGE_KEY}_${systemId}`;
  return readMaybeEncrypted<MappingData>(key, dek, { nodes: [], relations: [] });
}

export async function saveMapping(data: MappingData, systemId: string = 'main', dek: CryptoKey | null = null, hasVaultActive: boolean = false): Promise<void> {
  const key = systemId === 'main' ? STORAGE_KEY : `${STORAGE_KEY}_${systemId}`;
  await writeMaybeEncrypted(key, data, dek, hasVaultActive);
}

function getAlterColor(alter: SavedAlter): string {
  const colors = ['#A78BFA', '#60A5FA', '#34D399', '#FB923C', '#F472B6', '#22D3EE', '#FCD34D'];
  let hash = 0;
  for (let i = 0; i < alter.alterName.length; i++) hash += alter.alterName.charCodeAt(i);
  return colors[hash % colors.length];
}

function getRoleLabel(alter: SavedAlter): string {
  if (!alter.selectedRoles?.length) return '';
  return alter.selectedRoles[0].replace(/_/g, ' ').toLowerCase();
}

interface MappingPageProps {
  savedAlters: SavedAlter[];
  lang: Lang;
  activeSystemId?: string;
  dek?: CryptoKey | null;
  vaultActive?: boolean;
}

export default function MappingPage({ savedAlters, lang, activeSystemId = 'main', dek = null, vaultActive = false }: MappingPageProps) {
  const canvasRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const panning = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);

  const [mapping, setMapping] = useState<MappingData>({ nodes: [], relations: [] });
  const [mappingLoaded, setMappingLoaded] = useState(false);

  // Charge (ou recharge) le mapping — au montage, au changement de système, et à
  // chaque déverrouillage/verrouillage du coffre (dek). mappingLoaded évite que l'effet
  // de réconciliation ci-dessous n'écrase les positions réelles avant la fin du chargement.
  useEffect(() => {
    let cancelled = false;
    setMappingLoaded(false);
    (async () => {
      const data = await loadMapping(activeSystemId, dek);
      if (cancelled) return;
      setMapping(data);
      setMappingLoaded(true);
    })();
    return () => { cancelled = true; };
  }, [activeSystemId, dek]);
  const [canvasSize, setCanvasSize] = useState({ w: 800, h: 600 });
  const [zoom, setZoom] = useState(0.6);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showAddRelation, setShowAddRelation] = useState(false);
  const [newRel, setNewRel] = useState<{ sourceId: string; targetIds: string[]; type: RelationType; label: string }>({
    sourceId: '', targetIds: [], type: 'friend', label: '',
  });
  const [sourceSearch, setSourceSearch] = useState('');
  const [targetSearch, setTargetSearch] = useState('');
  // id de la relation en cours de modification (null = mode ajout)
  const [editingRelId, setEditingRelId] = useState<string | null>(null);
  // alter dont on consulte le panneau de relations (clic sur une pastille)
  const [focusedAlterId, setFocusedAlterId] = useState<string | null>(null);
  // alter mis en avant sur le graphe (reste actif après fermeture du panneau)
  const [highlightRaw, setHighlightId] = useState<string | null>(null);
  // types de relation masqués sur le graphe (filtre d'affichage uniquement)
  const [hiddenTypes, setHiddenTypes] = useState<RelationType[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  // type personnalisé en cours de création/modification (null = éditeur fermé)
  const [typeDraft, setTypeDraft] = useState<{ id?: string; label: string; tone: RelationTone; color: string } | null>(null);
  // alters cochés dans la section « pas encore de lien » du panneau
  const [pendingTargets, setPendingTargets] = useState<string[]>([]);
  // distingue un simple clic d'un drag sur une pastille
  const nodeClick = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);

  const t = {
    title: tr(lang, 'Mapping du Système', 'System Mapping'),
    subtitle: tr(lang, 'Visualise les relations entre les membres de ton système.', 'Visualize relationships between system members.'),
    addRelation: tr(lang, 'Ajouter une relation', 'Add a relation'),
    editRelation: tr(lang, 'Modifier la relation', 'Edit relation'),
    deleteRelation: tr(lang, 'Supprimer la relation', 'Delete relation'),
    source: tr(lang, 'Alter source', 'Source alter'),
    target: tr(lang, 'Alter cible', 'Target alter'),
    targets: tr(lang, 'Alters cibles (plusieurs possibles)', 'Target alters (multiple allowed)'),
    addAnother: tr(lang, 'Ajouter un autre alter…', 'Add another alter…'),
    addRelations: tr(lang, 'Ajouter des relations', 'Add relations'),
    noRelFor: tr(lang, 'Aucune relation pour le moment.', 'No relations yet.'),
    confirm: tr(lang, 'Confirmer ?', 'Confirm?'),
    relType: tr(lang, 'Type de relation', 'Relation type'),
    relLabel: tr(lang, 'Étiquette (optionnel)', 'Label (optional)'),
    save: tr(lang, 'Enregistrer', 'Save'),
    cancel: tr(lang, 'Annuler', 'Cancel'),
    legend: tr(lang, 'Légende', 'Legend'),
    noAlters: tr(lang, "Aucun alter enregistré. Crée des fiches d'alters pour les voir ici.", 'No alters saved. Create alter cards to see them here.'),
    dragHint: tr(lang, 'Glisse les nœuds pour les repositionner · Clique sur un alter pour voir et gérer ses relations', 'Drag nodes to reposition · Click an alter to see and manage its relations'),
    positiveRels: tr(lang, 'Relations positives', 'Positive relationships'),
    neutralRels: tr(lang, 'Relations neutres', 'Neutral relationships'),
    negativeRels: tr(lang, 'Relations difficiles', 'Difficult relationships'),
    searchAlter: tr(lang, 'Rechercher un alter…', 'Search alter…'),
    noResults: tr(lang, 'Aucun résultat', 'No results'),
  };

  useEffect(() => {
    if (!mappingLoaded) return;
    setMapping(prev => {
      const existingIds = new Set(prev.nodes.map(n => n.id));
      const newNodes = savedAlters
        .filter(a => !existingIds.has(a.id))
        .map((a, i) => ({
          id: a.id,
          x: 150 + (i % 4) * 170 + Math.random() * 30,
          y: 150 + Math.floor(i / 4) * 170 + Math.random() * 30,
        }));
      const validIds = new Set(savedAlters.map(a => a.id));
      const updated = {
        ...prev,
        nodes: [...prev.nodes.filter(n => validIds.has(n.id)), ...newNodes],
        relations: prev.relations.filter(r => validIds.has(r.sourceId) && validIds.has(r.targetId)),
      };
      saveMapping(updated, activeSystemId, dek, vaultActive);
      return updated;
    });
  }, [savedAlters, mappingLoaded]);

  useEffect(() => {
    const update = () => {
      if (containerRef.current) {
        setCanvasSize({ w: containerRef.current.clientWidth || 800, h: Math.max(500, window.innerHeight - 400) });
      }
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Wheel non-passive pour que preventDefault() fonctionne sur PC
  useEffect(() => {
    const svg = canvasRef.current;
    if (!svg) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom(prev => Math.min(3, Math.max(0.3, prev - e.deltaY * 0.001)));
    };
    svg.addEventListener('wheel', handleWheel, { passive: false });
    return () => svg.removeEventListener('wheel', handleWheel);
  }, []);

  const onNodeMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    const svg = canvasRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const node = mapping.nodes.find(n => n.id === id);
    if (!node) return;
    nodeClick.current = { id, x: e.clientX, y: e.clientY, moved: false };
    dragging.current = {
      id,
      offsetX: (e.clientX - rect.left) / zoom - pan.x - node.x,
      offsetY: (e.clientY - rect.top) / zoom - pan.y - node.y,
    };
  }, [mapping.nodes, zoom, pan]);

  const onNodeTouchStart = useCallback((e: React.TouchEvent, id: string) => {
    e.stopPropagation();
    const svg = canvasRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const node = mapping.nodes.find(n => n.id === id);
    if (!node) return;
    const touch = e.touches[0];
    nodeClick.current = { id, x: touch.clientX, y: touch.clientY, moved: false };
    dragging.current = {
      id,
      offsetX: (touch.clientX - rect.left) / zoom - pan.x - node.x,
      offsetY: (touch.clientY - rect.top) / zoom - pan.y - node.y,
    };
  }, [mapping.nodes, zoom, pan]);

  const touchPan = useRef<{ startX: number; startY: number; originX: number; originY: number } | null>(null);
  const pinch = useRef<{ dist: number; originZoom: number } | null>(null);

  const onCanvasMouseDown = useCallback((e: React.MouseEvent) => {
    if (dragging.current) return;
    panning.current = { startX: e.clientX, startY: e.clientY, originX: pan.x, originY: pan.y };
  }, [pan]);

  const onCanvasTouchStart = useCallback((e: React.TouchEvent) => {
    if (dragging.current) return;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchPan.current = { startX: t.clientX, startY: t.clientY, originX: pan.x, originY: pan.y };
      pinch.current = null;
    } else if (e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      pinch.current = { dist: Math.hypot(dx, dy), originZoom: zoom };
      touchPan.current = null;
    }
  }, [pan, zoom]);

  const rafRef = useRef<number | null>(null);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (dragging.current && canvasRef.current) {
      const nc = nodeClick.current;
      if (nc && !nc.moved && Math.hypot(e.clientX - nc.x, e.clientY - nc.y) > 5) nc.moved = true;
      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / zoom - pan.x - dragging.current.offsetX;
      const y = (e.clientY - rect.top) / zoom - pan.y - dragging.current.offsetY;
      const id = dragging.current.id;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setMapping(prev => ({
          ...prev,
          nodes: prev.nodes.map(n => n.id === id ? { ...n, x, y } : n),
        }));
      });
    } else if (panning.current) {
      const dx = (e.clientX - panning.current.startX) / zoom;
      const dy = (e.clientY - panning.current.startY) / zoom;
      setPan({ x: panning.current.originX + dx, y: panning.current.originY + dy });
    }
  }, [zoom, pan]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    // Drag nœud (1 doigt sur un nœud)
    if (dragging.current && canvasRef.current && e.touches.length === 1) {
      const rect = canvasRef.current.getBoundingClientRect();
      const touch = e.touches[0];
      const nc = nodeClick.current;
      if (nc && !nc.moved && Math.hypot(touch.clientX - nc.x, touch.clientY - nc.y) > 8) nc.moved = true;
      const x = (touch.clientX - rect.left) / zoom - pan.x - dragging.current.offsetX;
      const y = (touch.clientY - rect.top) / zoom - pan.y - dragging.current.offsetY;
      const id = dragging.current.id;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        setMapping(prev => ({
          ...prev,
          nodes: prev.nodes.map(n => n.id === id ? { ...n, x, y } : n),
        }));
      });
    // Pan 1 doigt sur le canvas
    } else if (touchPan.current && e.touches.length === 1) {
      const t = e.touches[0];
      const dx = (t.clientX - touchPan.current.startX) / zoom;
      const dy = (t.clientY - touchPan.current.startY) / zoom;
      setPan({ x: touchPan.current.originX + dx, y: touchPan.current.originY + dy });
    // Pinch-to-zoom 2 doigts
    } else if (pinch.current && e.touches.length === 2) {
      const dx = e.touches[1].clientX - e.touches[0].clientX;
      const dy = e.touches[1].clientY - e.touches[0].clientY;
      const newDist = Math.hypot(dx, dy);
      const ratio = newDist / pinch.current.dist;
      setZoom(Math.min(3, Math.max(0.3, pinch.current.originZoom * ratio)));
    }
  }, [zoom, pan]);

  const onMouseUp = useCallback((e?: React.SyntheticEvent) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const click = nodeClick.current;
    nodeClick.current = null;
    // sauvegarde seulement si la pastille a vraiment bougé
    if (dragging.current && (!click || click.moved)) {
      setMapping(prev => { saveMapping(prev, activeSystemId, dek, vaultActive); return prev; });
    }
    // simple clic (sans déplacement) sur une pastille → panneau de relations
    if (click && !click.moved && (e?.type === 'mouseup' || e?.type === 'touchend')) {
      setFocusedAlterId(click.id);
      setHighlightId(click.id);
    }
    dragging.current = null;
    panning.current = null;
    touchPan.current = null;
    pinch.current = null;
  }, [activeSystemId, dek, vaultActive]);

  const zoomIn = () => setZoom(prev => Math.min(3, prev + 0.2));
  const zoomOut = () => setZoom(prev => Math.max(0.3, prev - 0.2));
  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };



  const resetRelForm = () => {
    setShowAddRelation(false);
    setTypeDraft(null);
    setEditingRelId(null);
    setNewRel({ sourceId: '', targetIds: [], type: 'friend', label: '' });
    setSourceSearch('');
    setTargetSearch('');
  };

  const openAddRelation = (sourceId: string = '', targetIds: string[] = []) => {
    setEditingRelId(null);
    setNewRel({ sourceId, targetIds, type: 'friend', label: '' });
    setSourceSearch('');
    setTargetSearch('');
    setShowAddRelation(true);
  };

  const openEditRelation = (rel: MappingRelation) => {
    setEditingRelId(rel.id);
    setNewRel({ sourceId: rel.sourceId, targetIds: [rel.targetId], type: rel.type, label: rel.label ?? '' });
    setSourceSearch('');
    setTargetSearch('');
    setShowAddRelation(true);
  };

  // Ajoute une ou plusieurs relations (une par alter cible), ou met à jour celle en cours de modification
  const handleSaveRelation = () => {
    const targetIds = newRel.targetIds.filter(id => id !== newRel.sourceId);
    if (!newRel.sourceId || targetIds.length === 0) return;
    const label = newRel.label.trim() || undefined;
    setMapping(prev => {
      let relations: MappingRelation[];
      if (editingRelId) {
        relations = prev.relations.map(r => r.id === editingRelId
          ? { ...r, sourceId: newRel.sourceId, targetId: targetIds[0], type: newRel.type, label }
          : r);
      } else {
        // on ignore les doublons exacts (même source, même cible, même type)
        const existing = new Set(prev.relations.map(r => `${r.sourceId}|${r.targetId}|${r.type}`));
        const created: MappingRelation[] = targetIds
          .filter(tid => !existing.has(`${newRel.sourceId}|${tid}|${newRel.type}`))
          .map(tid => ({
            id: Math.random().toString(36).substring(2, 11),
            sourceId: newRel.sourceId,
            targetId: tid,
            type: newRel.type,
            label,
          }));
        relations = [...prev.relations, ...created];
      }
      const updated = { ...prev, relations };
      saveMapping(updated, activeSystemId, dek, vaultActive);
      return updated;
    });
    setPendingTargets([]);
    resetRelForm();
  };

  // Création / modification d'un type personnalisé (stocké dans le mapping du système en cours)
  const saveCustomType = () => {
    if (!typeDraft || !typeDraft.label.trim()) return;
    const label = typeDraft.label.trim().slice(0, 40);
    const color = typeDraft.color || undefined;
    const id = typeDraft.id ?? 'custom-' + Math.random().toString(36).slice(2, 10);
    setMapping(prev => {
      const list = prev.customTypes ?? [];
      const entry: CustomRelationType = { id, label, tone: typeDraft.tone, ...(color ? { color } : {}) };
      const customTypes = list.some(c => c.id === id) ? list.map(c => c.id === id ? entry : c) : [...list, entry];
      const updated = { ...prev, customTypes };
      saveMapping(updated, activeSystemId, dek, vaultActive);
      return updated;
    });
    setNewRel(p => ({ ...p, type: id }));
    setTypeDraft(null);
  };

  // Suppression possible seulement si aucune relation n'utilise ce type
  const deleteCustomType = (id: string) => {
    if (mapping.relations.some(r => r.type === id)) return;
    setMapping(prev => {
      const updated = { ...prev, customTypes: (prev.customTypes ?? []).filter(c => c.id !== id) };
      saveMapping(updated, activeSystemId, dek, vaultActive);
      return updated;
    });
    setNewRel(p => (p.type === id ? { ...p, type: 'friend' } : p));
    setTypeDraft(null);
  };

  const handleDeleteRelation = (id: string) => {
    setMapping(prev => {
      const updated = { ...prev, relations: prev.relations.filter(r => r.id !== id) };
      saveMapping(updated, activeSystemId, dek, vaultActive);
      return updated;
    });
  };

  if (savedAlters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-app-muted gap-3">
        <GitBranch className="w-10 h-10 opacity-30" />
        <p className="text-sm">{t.noAlters}</p>
      </div>
    );
  }

  const NODE_R = 38;

  const focusedAlter = focusedAlterId ? savedAlters.find(a => a.id === focusedAlterId) : undefined;
  const focusedRels = focusedAlter
    ? mapping.relations
        .filter(r => r.sourceId === focusedAlter.id || r.targetId === focusedAlter.id)
        .map(r => {
          const outgoing = r.sourceId === focusedAlter.id;
          const otherId = outgoing ? r.targetId : r.sourceId;
          return { rel: r, outgoing, otherId, otherName: savedAlters.find(a => a.id === otherId)?.alterName || '?' };
        })
        .sort((a, b) => a.otherName.localeCompare(b.otherName, lang))
    : [];
  const customTypes = mapping.customTypes ?? [];
  const cfgOf = (type: RelationType) => getRelationConfig(type, customTypes);
  const knownTypeIds: string[] = [...Object.keys(RELATION_CONFIG), ...customTypes.map(c => c.id)];
  const typeCounts = mapping.relations.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + 1; return acc; }, {} as Record<string, number>);
  // ignore le focus si l'alter a été supprimé entre-temps
  const highlightId = highlightRaw && savedAlters.some(a => a.id === highlightRaw) ? highlightRaw : null;
  const connectedIds = new Set<string>();
  if (highlightId) {
    mapping.relations.forEach(r => {
      if (hiddenTypes.includes(r.type)) return;
      if (r.sourceId === highlightId) connectedIds.add(r.targetId);
      if (r.targetId === highlightId) connectedIds.add(r.sourceId);
    });
  }
  const highlightedAlter = highlightId ? savedAlters.find(a => a.id === highlightId) : undefined;
  const toggleType = (type: RelationType) =>
    setHiddenTypes(prev => prev.includes(type) ? prev.filter(x => x !== type) : [...prev, type]);

  const linkedIds = new Set(focusedRels.map(r => r.otherId));
  const unlinkedAlters = focusedAlter
    ? [...savedAlters]
        .filter(a => a.id !== focusedAlter.id && !linkedIds.has(a.id))
        .sort((a, b) => (a.alterName || '').localeCompare(b.alterName || '', lang))
    : [];
  const closeFocusPanel = () => { setFocusedAlterId(null); setConfirmDeleteId(null); setPendingTargets([]); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-black uppercase tracking-wider text-app-text">{t.title}</h2>
          <p className="text-xs text-app-muted mt-1">{t.dragHint}</p>
        </div>
        <button
          onClick={() => openAddRelation()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-app-accent text-app-card text-sm font-semibold hover:opacity-90 transition-all"
        >
          <Plus className="w-4 h-4" />
          {t.addRelation}
        </button>
      </div>

      {/* Filtres par type + alter mis en avant */}
      <div className="flex flex-wrap items-center gap-1.5">
        {highlightedAlter && (
          <button
            onClick={() => setHighlightId(null)}
            className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-0.5 rounded-full bg-app-accent text-app-card text-[11px] font-semibold"
          >
            {tr(lang, 'Focus', 'Focus')} : {highlightedAlter.alterName}
            <X className="w-3 h-3" />
          </button>
        )}
        {[...knownTypeIds, ...Object.keys(typeCounts).filter(t => !knownTypeIds.includes(t))]
          .filter(type => (typeCounts[type] || 0) > 0)
          .map(type => {
            const cfg = cfgOf(type);
            const hidden = hiddenTypes.includes(type);
            return (
              <button
                key={type}
                onClick={() => toggleType(type)}
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border border-app-border bg-app-card text-[10px] font-semibold text-app-text transition-opacity ${hidden ? 'opacity-40 line-through' : ''}`}
              >
                <svg width="14" height="6">
                  <line x1="0" y1="3" x2="14" y2="3" stroke={cfg.color} strokeWidth={cfg.width} strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash} />
                </svg>
                {tr(lang, cfg.label, cfg.labelEn)} <span className="text-app-muted font-normal">{typeCounts[type]}</span>
              </button>
            );
          })}
        {hiddenTypes.length > 0 && (
          <button
            onClick={() => setHiddenTypes([])}
            className="px-2 py-0.5 rounded-full border border-dashed border-app-border text-[10px] text-app-muted hover:text-app-text"
          >
            {tr(lang, 'Tout afficher', 'Show all')}
          </button>
        )}
      </div>

      <div ref={containerRef} className="relative rounded-2xl border border-app-border overflow-hidden bg-app-card" style={{ userSelect: 'none' }}>
        {/* Boutons zoom */}
        <div className="absolute top-3 right-3 z-10 flex flex-col gap-1">
          <button onClick={zoomIn} className="w-8 h-8 rounded-lg bg-app-card border border-app-border text-app-text text-lg font-bold flex items-center justify-center hover:bg-app-bg transition-all shadow-sm">+</button>
          <button onClick={zoomOut} className="w-8 h-8 rounded-lg bg-app-card border border-app-border text-app-text text-lg font-bold flex items-center justify-center hover:bg-app-bg transition-all shadow-sm">−</button>
          <button onClick={resetView} className="w-8 h-8 rounded-lg bg-app-card border border-app-border text-app-muted text-[10px] font-bold flex items-center justify-center hover:bg-app-bg transition-all shadow-sm">⌖</button>
        </div>
        {/* Indicateur zoom */}
        <div className="absolute bottom-3 right-3 z-10 text-[10px] text-app-muted font-mono bg-app-card/80 px-2 py-1 rounded-lg border border-app-border">
          {Math.round(zoom * 100)}%
        </div>
        <svg
          ref={canvasRef}
          width={canvasSize.w}
          height={canvasSize.h}
          onMouseDown={onCanvasMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onTouchStart={onCanvasTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onMouseUp}
          className="w-full"
          style={{ touchAction: 'none', cursor: panning.current ? 'grabbing' : 'default' }}
        >
          <defs>
            {(Object.entries(RELATION_CONFIG) as [RelationType, RelationStyle][]).map(([type, cfg]) =>
              cfg.arrow ? (
                <marker key={type} id={`arrow-${type}`} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill={cfg.color} opacity="0.85" />
                </marker>
              ) : null
            )}
          </defs>
          {/* Groupe transformé pour zoom/pan */}
          <g transform={`scale(${zoom}) translate(${pan.x}, ${pan.y})`}>

          {mapping.relations.map(rel => {
            const source = mapping.nodes.find(n => n.id === rel.sourceId);
            const target = mapping.nodes.find(n => n.id === rel.targetId);
            if (!source || !target) return null;
            if (hiddenTypes.includes(rel.type)) return null;
            const touches = !!highlightId && (rel.sourceId === highlightId || rel.targetId === highlightId);
            const dim = !!highlightId && !touches;
            const cfg = cfgOf(rel.type);
            const dx = target.x - source.x;
            const dy = target.y - source.y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const nx = dx / dist;
            const ny = dy / dist;
            const x1 = source.x + nx * NODE_R;
            const y1 = source.y + ny * NODE_R;
            const x2 = target.x - nx * (NODE_R + (cfg.arrow ? 10 : 0));
            const y2 = target.y - ny * (NODE_R + (cfg.arrow ? 10 : 0));
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;

            return (
              <g key={rel.id} style={{ pointerEvents: 'none', opacity: dim ? 0.05 : 1, transition: 'opacity 0.2s' }}>
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={cfg.color}
                  strokeWidth={touches ? cfg.width + 0.7 : cfg.width}
                  strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash}
                  opacity={touches ? 1 : 0.7}
                  markerEnd={cfg.arrow ? `url(#arrow-${rel.type})` : undefined}
                />
                {rel.label && !dim && (
                  <text x={midX} y={midY - 7} textAnchor="middle" fontSize="10" fill={cfg.color} opacity="0.9" style={{ fontFamily: 'inherit' }}>
                    {rel.label}
                  </text>
                )}
              </g>
            );
          })}

          {mapping.nodes.map(node => {
            const alter = savedAlters.find(a => a.id === node.id);
            if (!alter) return null;
            const color = getAlterColor(alter);
            const roleLabel = getRoleLabel(alter);

            return (
              <g
                key={node.id}
                transform={`translate(${node.x},${node.y})`}
                onMouseDown={e => onNodeMouseDown(e, node.id)}
                onTouchStart={e => onNodeTouchStart(e, node.id)}
                style={{
                  cursor: 'grab',
                  opacity: highlightId && node.id !== highlightId && !connectedIds.has(node.id) ? 0.3 : 1,
                  transition: 'opacity 0.2s',
                }}
              >
                <circle r={NODE_R + 5} fill={color} opacity="0.07" />
                <circle r={NODE_R} fill="var(--color-app-card)" stroke={color} strokeWidth="2.5" />
                {alter.profileImage ? (
                  <>
                    <clipPath id={`clip-${node.id}`}><circle r={NODE_R - 3} /></clipPath>
                    <image
                      href={alter.profileImage}
                      x={-(NODE_R - 3)} y={-(NODE_R - 3)}
                      width={(NODE_R - 3) * 2} height={(NODE_R - 3) * 2}
                      clipPath={`url(#clip-${node.id})`}
                      preserveAspectRatio="xMidYMid slice"
                    />
                  </>
                ) : (
                  <text y="6" textAnchor="middle" fontSize="22" fontWeight="700" fill={color} style={{ pointerEvents: 'none', fontFamily: 'inherit' }}>
                    {alter.alterName.charAt(0).toUpperCase()}
                  </text>
                )}
                <text y={NODE_R + 17} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--color-app-text)" style={{ pointerEvents: 'none', fontFamily: 'inherit' }}>
                  {alter.alterName}
                </text>
                {roleLabel && (
                  <text y={NODE_R + 30} textAnchor="middle" fontSize="9" fill="var(--color-app-muted)" style={{ pointerEvents: 'none', fontFamily: 'inherit' }}>
                    {roleLabel}
                  </text>
                )}
              </g>
            );
          })}
          </g>
        </svg>
      </div>

      {/* Légende */}
      <div className="rounded-2xl border border-app-border bg-app-card p-5 space-y-4">
        <p className="text-xs font-bold uppercase tracking-widest text-app-muted">{t.legend}</p>
        <div className="space-y-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted/60">{t.positiveRels}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[...BUILTIN_BY_TONE.positive as RelationType[], ...customTypes.filter(c => c.tone === 'positive').map(c => c.id)].map(type => {
              const cfg = cfgOf(type);
              return (
                <div key={type} className="flex items-center gap-2">
                  <svg width="36" height="10">
                    <line x1="0" y1="5" x2="36" y2="5" stroke={cfg.color} strokeWidth={cfg.width} strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash} />
                    {cfg.arrow && <polygon points="28,2 36,5 28,8" fill={cfg.color} />}
                  </svg>
                  <span className="text-xs text-app-muted">{tr(lang, cfg.label, cfg.labelEn)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted/60 mt-1">{t.neutralRels}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[...BUILTIN_BY_TONE.neutral as RelationType[], ...customTypes.filter(c => c.tone === 'neutral').map(c => c.id)].map(type => {
              const cfg = cfgOf(type);
              return (
                <div key={type} className="flex items-center gap-2">
                  <svg width="36" height="10">
                    <line x1="0" y1="5" x2="36" y2="5" stroke={cfg.color} strokeWidth={cfg.width} strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash} />
                    {cfg.arrow && <polygon points="28,2 36,5 28,8" fill={cfg.color} />}
                  </svg>
                  <span className="text-xs text-app-muted">{tr(lang, cfg.label, cfg.labelEn)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted/60 mt-1">{t.negativeRels}</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {[...BUILTIN_BY_TONE.negative as RelationType[], ...customTypes.filter(c => c.tone === 'negative').map(c => c.id)].map(type => {
              const cfg = cfgOf(type);
              return (
                <div key={type} className="flex items-center gap-2">
                  <svg width="36" height="10">
                    <line x1="0" y1="5" x2="36" y2="5" stroke={cfg.color} strokeWidth={cfg.width} strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash} />
                    {cfg.arrow && <polygon points="28,2 36,5 28,8" fill={cfg.color} />}
                  </svg>
                  <span className="text-xs text-app-muted">{tr(lang, cfg.label, cfg.labelEn)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Panneau des relations d'un alter */}
      {focusedAlter && (
        <div className="fixed inset-0 z-50 bg-black/25 flex items-center justify-center p-4" onClick={closeFocusPanel}>
          <div className="bg-app-card border border-app-border rounded-2xl p-4 w-full max-w-md flex flex-col gap-3" style={{ maxHeight: '75dvh' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center gap-3 flex-shrink-0">
              {focusedAlter.profileImage
                ? <img src={focusedAlter.profileImage} className="w-9 h-9 rounded-full object-cover flex-shrink-0" alt="" style={{ border: `2px solid ${getAlterColor(focusedAlter)}` }} />
                : <div className="w-9 h-9 rounded-full bg-app-accent/20 flex items-center justify-center text-sm font-black text-app-accent flex-shrink-0">{(focusedAlter.alterName || '?').charAt(0).toUpperCase()}</div>
              }
              <h3 className="text-sm font-bold uppercase tracking-widest text-app-text truncate flex-1 min-w-0">
                {tr(lang, `Relations de ${focusedAlter.alterName}`, `${focusedAlter.alterName}'s relations`)}
              </h3>
              <button onClick={closeFocusPanel} aria-label={tr(lang, 'Fermer', 'Close')} className="flex-shrink-0 w-8 h-8 rounded-lg border border-app-border text-app-muted hover:text-app-text flex items-center justify-center transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 space-y-4">
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">
                  {tr(lang, 'Relations établies', 'Existing relations')} ({focusedRels.length})
                </p>
                {focusedRels.length === 0 && (
                  <p className="text-xs text-app-muted py-2">{t.noRelFor}</p>
                )}
              {focusedRels.map(({ rel, outgoing, otherName }) => {
                const cfg = cfgOf(rel.type);
                const arrow = cfg.arrow ? (outgoing ? '→' : '←') : '↔';
                const confirming = confirmDeleteId === rel.id;
                return (
                  <div key={rel.id} className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-app-bg border border-app-border">
                    <svg width="28" height="10" className="flex-shrink-0">
                      <line x1="0" y1="5" x2="28" y2="5" stroke={cfg.color} strokeWidth={cfg.width} strokeDasharray={cfg.dash === 'none' ? undefined : cfg.dash} />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-app-text truncate">{arrow} {otherName}</p>
                      <p className="text-[10px] text-app-muted truncate">
                        {tr(lang, cfg.label, cfg.labelEn)}{rel.label ? ` · ${rel.label}` : ''}
                      </p>
                    </div>
                    {confirming ? (
                      <button
                        onClick={() => { handleDeleteRelation(rel.id); setConfirmDeleteId(null); }}
                        className="text-[10px] font-bold px-2 py-1 rounded-lg border border-red-400 text-red-400 hover:bg-red-400/10 transition-colors"
                      >
                        {t.confirm}
                      </button>
                    ) : (
                      <>
                        <button onClick={() => openEditRelation(rel)} title={t.editRelation} className="text-app-muted hover:text-app-text transition-colors p-1">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setConfirmDeleteId(rel.id)} title={t.deleteRelation} className="text-app-muted hover:text-red-400 transition-colors p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
              </div>

              {unlinkedAlters.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">
                    {tr(lang, 'Pas encore de lien', 'No link yet')} ({unlinkedAlters.length})
                    <span className="normal-case tracking-normal font-normal"> · {tr(lang, 'touche pour sélectionner', 'tap to select')}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {unlinkedAlters.map(a => {
                      const selected = pendingTargets.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setPendingTargets(prev => selected ? prev.filter(id => id !== a.id) : [...prev, a.id])}
                          className={`inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full border text-xs font-semibold transition-colors ${selected ? 'bg-app-accent text-app-card border-app-accent' : 'bg-app-bg text-app-text border-app-border hover:border-app-accent/50'}`}
                        >
                          {a.profileImage
                            ? <img src={a.profileImage} className="w-5 h-5 rounded-full object-cover flex-shrink-0" alt="" />
                            : <span className="w-5 h-5 rounded-full bg-app-accent/20 flex items-center justify-center text-[9px] font-black text-app-accent flex-shrink-0">{(a.alterName || '?').charAt(0).toUpperCase()}</span>
                          }
                          {a.alterName}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {pendingTargets.length > 0 && (
              <button
                onClick={() => openAddRelation(focusedAlter.id, pendingTargets)}
                className="w-full py-2.5 rounded-xl bg-app-accent text-app-card text-sm font-semibold hover:opacity-90 transition-all flex items-center justify-center gap-2 flex-shrink-0"
              >
                <GitBranch className="w-4 h-4" />
                {tr(lang, `Relier la sélection (${pendingTargets.length})`, `Link selection (${pendingTargets.length})`)}
              </button>
            )}
            <button
              onClick={() => openAddRelation(focusedAlter.id)}
              className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 flex-shrink-0 ${pendingTargets.length > 0 ? 'border border-app-border text-app-text hover:bg-app-bg' : 'bg-app-accent text-app-card hover:opacity-90'}`}
            >
              <Plus className="w-4 h-4" />
              {t.addRelations}
            </button>
          </div>
        </div>
      )}

      {/* Modal */}
      {showAddRelation && (
        <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-app-card border border-app-border rounded-2xl p-6 w-full max-w-md space-y-4 relative overflow-y-auto" style={{ maxHeight: '90dvh' }}>
            <button onClick={resetRelForm} className="absolute top-4 right-4 text-app-muted hover:text-app-text transition-colors">
              <X className="w-4 h-4" />
            </button>
            <h3 className="text-sm font-bold uppercase tracking-widest text-app-text">{editingRelId ? t.editRelation : t.addRelation}</h3>

            <div className="space-y-1 relative">
              <label className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">{t.source}</label>
              {newRel.sourceId ? (
                <div className="w-full flex items-center justify-between gap-2 bg-app-bg border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text">
                  <span className="font-semibold">{savedAlters.find(a => a.id === newRel.sourceId)?.alterName}</span>
                  <button
                    type="button"
                    onClick={() => { setNewRel(p => ({ ...p, sourceId: '' })); setSourceSearch(''); }}
                    className="text-app-muted hover:text-app-text transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <input
                  type="text"
                  value={sourceSearch}
                  onChange={e => setSourceSearch(e.target.value)}
                  placeholder={t.searchAlter}
                  className="w-full bg-app-bg border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text focus:outline-none placeholder:text-app-muted/40"
                />
              )}
              {!newRel.sourceId && sourceSearch.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-1 z-20 bg-app-card border border-app-border/50 rounded-2xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                  {[...savedAlters]
                    .filter(a => (a.alterName || '').toLowerCase().includes(sourceSearch.toLowerCase()))
                    .sort((a, b) => (a.alterName || '').localeCompare(b.alterName || '', lang))
                    .slice(0, 8)
                    .map(a => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => { setNewRel(p => ({ ...p, sourceId: a.id, targetIds: p.targetIds.filter(id => id !== a.id) })); setSourceSearch(''); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold hover:bg-app-bg transition-colors text-left text-app-text"
                      >
                        {a.profileImage
                          ? <img src={a.profileImage} className="w-6 h-6 rounded-full object-cover flex-shrink-0" alt="" />
                          : <div className="w-6 h-6 rounded-full bg-app-accent/20 flex items-center justify-center text-[9px] font-black text-app-accent flex-shrink-0">{(a.alterName || '?').charAt(0)}</div>
                        }
                        {a.alterName}
                      </button>
                    ))}
                  {[...savedAlters].filter(a => (a.alterName || '').toLowerCase().includes(sourceSearch.toLowerCase())).length === 0 && (
                    <p className="px-4 py-3 text-xs text-app-muted">{t.noResults}</p>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1 relative">
              <label className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">{editingRelId ? t.target : t.targets}</label>
              {newRel.targetIds.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {newRel.targetIds.map(tid => (
                    <span key={tid} className="inline-flex items-center gap-1.5 bg-app-bg border border-app-border rounded-xl pl-3 pr-2 py-1.5 text-xs font-semibold text-app-text">
                      {savedAlters.find(a => a.id === tid)?.alterName}
                      <button
                        type="button"
                        onClick={() => setNewRel(p => ({ ...p, targetIds: p.targetIds.filter(id => id !== tid) }))}
                        className="text-app-muted hover:text-app-text transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              {(!editingRelId || newRel.targetIds.length === 0) && (
                <input
                  type="text"
                  value={targetSearch}
                  onChange={e => setTargetSearch(e.target.value)}
                  placeholder={newRel.targetIds.length > 0 ? t.addAnother : t.searchAlter}
                  className="w-full bg-app-bg border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text focus:outline-none placeholder:text-app-muted/40"
                />
              )}
              {targetSearch.trim().length > 0 && (() => {
                const matches = [...savedAlters]
                  .filter(a => a.id !== newRel.sourceId && !newRel.targetIds.includes(a.id))
                  .filter(a => (a.alterName || '').toLowerCase().includes(targetSearch.toLowerCase()))
                  .sort((a, b) => (a.alterName || '').localeCompare(b.alterName || '', lang));
                return (
                  <div className="absolute left-0 right-0 mt-1 z-20 bg-app-card border border-app-border/50 rounded-2xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                    {matches.slice(0, 8).map(a => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setNewRel(p => ({ ...p, targetIds: editingRelId ? [a.id] : [...p.targetIds, a.id] }));
                          setTargetSearch('');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold hover:bg-app-bg transition-colors text-left text-app-text"
                      >
                        {a.profileImage
                          ? <img src={a.profileImage} className="w-6 h-6 rounded-full object-cover flex-shrink-0" alt="" />
                          : <div className="w-6 h-6 rounded-full bg-app-accent/20 flex items-center justify-center text-[9px] font-black text-app-accent flex-shrink-0">{(a.alterName || '?').charAt(0)}</div>
                        }
                        {a.alterName}
                      </button>
                    ))}
                    {matches.length === 0 && (
                      <p className="px-4 py-3 text-xs text-app-muted">{t.noResults}</p>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">{t.relType}</label>
              <select
                value={newRel.type}
                onChange={e => {
                  if (e.target.value === '__new__') { setTypeDraft({ label: '', tone: 'neutral', color: '' }); return; }
                  setTypeDraft(null);
                  setNewRel(p => ({ ...p, type: e.target.value as RelationType }));
                }}
                className="w-full bg-app-bg border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text focus:outline-none"
              >
                {(Object.entries(RELATION_CONFIG) as [RelationType, RelationStyle][]).map(([type, cfg]) => (
                  <option key={type} value={type}>{tr(lang, cfg.label, cfg.labelEn)}</option>
                ))}
                {customTypes.length > 0 && (
                  <optgroup label={tr(lang, 'Mes types', 'My types')}>
                    {customTypes.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </optgroup>
                )}
                {!knownTypeIds.includes(newRel.type) && <option value={newRel.type}>{cfgOf(newRel.type).label}</option>}
                <option value="__new__">{tr(lang, '+ Créer un type…', '+ Create a type…')}</option>
              </select>
              {customTypes.some(c => c.id === newRel.type) && !typeDraft && (
                <button
                  type="button"
                  onClick={() => { const c = customTypes.find(x => x.id === newRel.type)!; setTypeDraft({ id: c.id, label: c.label, tone: c.tone, color: c.color ?? '' }); }}
                  className="text-[11px] text-app-muted hover:text-app-text underline underline-offset-2"
                >
                  {tr(lang, 'Modifier ce type', 'Edit this type')}
                </button>
              )}
              {typeDraft && (() => {
                const tone = TONE_STYLE[typeDraft.tone];
                const color = typeDraft.color || tone.color;
                const usedBy = typeDraft.id ? mapping.relations.filter(r => r.type === typeDraft.id).length : 0;
                const tones: [RelationTone, string][] = [
                  ['positive', tr(lang, 'Positive', 'Positive')],
                  ['neutral', tr(lang, 'Neutre', 'Neutral')],
                  ['negative', tr(lang, 'Négative', 'Negative')],
                ];
                return (
                  <div className="rounded-xl border border-app-border bg-app-bg p-3 space-y-3 mt-2">
                    <input
                      type="text"
                      value={typeDraft.label}
                      maxLength={40}
                      onChange={e => setTypeDraft(d => d && ({ ...d, label: e.target.value }))}
                      placeholder={tr(lang, 'Nom de la relation (ex : Connaissance)', 'Relation name (e.g. Acquaintance)')}
                      className="w-full bg-app-card border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text focus:outline-none placeholder:text-app-muted/40"
                    />
                    <div role="group" aria-label={tr(lang, 'Ton de la relation', 'Relation tone')} className="flex gap-2">
                      {tones.map(([tn, label]) => (
                        <button
                          key={tn}
                          type="button"
                          aria-pressed={typeDraft.tone === tn}
                          onClick={() => setTypeDraft(d => d && ({ ...d, tone: tn }))}
                          className={`flex-1 min-h-[40px] px-2 rounded-xl border text-xs font-bold transition-all ${typeDraft.tone === tn ? 'bg-app-accent text-app-card border-transparent' : 'bg-app-card border-app-border text-app-muted'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={color}
                        onChange={e => setTypeDraft(d => d && ({ ...d, color: e.target.value }))}
                        aria-label={tr(lang, 'Couleur du trait', 'Line color')}
                        className="w-10 h-10 rounded-lg border border-app-border bg-transparent cursor-pointer"
                      />
                      <svg width="40" height="10" className="flex-shrink-0">
                        <line x1="0" y1="5" x2="40" y2="5" stroke={color} strokeWidth={tone.width} strokeDasharray={tone.dash === 'none' ? undefined : tone.dash} />
                      </svg>
                      {typeDraft.color && (
                        <button type="button" onClick={() => setTypeDraft(d => d && ({ ...d, color: '' }))} className="text-[11px] text-app-muted underline underline-offset-2">
                          {tr(lang, 'Couleur par défaut', 'Default color')}
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-app-muted">
                      {tr(lang, 'Le ton décide du trait et du classement dans la légende (positive, neutre ou difficile).', 'The tone sets the line style and where it appears in the legend (positive, neutral or difficult).')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setTypeDraft(null)} className="flex-1 min-h-[40px] rounded-xl border border-app-border text-xs text-app-muted hover:text-app-text">
                        {t.cancel}
                      </button>
                      {typeDraft.id && (
                        <button
                          type="button"
                          disabled={usedBy > 0}
                          onClick={() => deleteCustomType(typeDraft.id!)}
                          title={usedBy > 0 ? tr(lang, `Utilisé par ${usedBy} relation(s) : modifie-les d'abord`, `Used by ${usedBy} relation(s): change them first`) : undefined}
                          className="flex-1 min-h-[40px] rounded-xl border border-red-400/40 text-xs text-red-400 disabled:opacity-40"
                        >
                          {usedBy > 0 ? tr(lang, `Utilisé (${usedBy})`, `In use (${usedBy})`) : tr(lang, 'Supprimer', 'Delete')}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!typeDraft.label.trim()}
                        onClick={saveCustomType}
                        className="flex-1 min-h-[40px] rounded-xl bg-app-accent text-app-card text-xs font-semibold disabled:opacity-40"
                      >
                        {tr(lang, 'Enregistrer le type', 'Save type')}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-semibold uppercase tracking-widest text-app-muted">{t.relLabel}</label>
              <input
                type="text"
                value={newRel.label}
                onChange={e => setNewRel(p => ({ ...p, label: e.target.value }))}
                placeholder={tr(lang, 'ex: protège depuis l\'enfance', 'ex: close since childhood')}
                className="w-full bg-app-bg border border-app-border rounded-xl px-3 py-2.5 text-sm text-app-text focus:outline-none placeholder:text-app-muted/40"
              />
            </div>

            {newRel.type && (
              <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-app-bg border border-app-border">
                <svg width="40" height="10">
                  <line x1="0" y1="5" x2="40" y2="5" stroke={cfgOf(newRel.type).color} strokeWidth={cfgOf(newRel.type).width} strokeDasharray={cfgOf(newRel.type).dash === 'none' ? undefined : cfgOf(newRel.type).dash} />
                  {cfgOf(newRel.type).arrow && <polygon points="32,2 40,5 32,8" fill={cfgOf(newRel.type).color} />}
                </svg>
                <span className="text-xs text-app-muted">{tr(lang, cfgOf(newRel.type).label, cfgOf(newRel.type).labelEn)}</span>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button onClick={resetRelForm} className="flex-1 py-2.5 rounded-xl border border-app-border text-sm text-app-muted hover:text-app-text transition-all">
                {t.cancel}
              </button>
              <button
                onClick={handleSaveRelation}
                disabled={!newRel.sourceId || newRel.targetIds.filter(id => id !== newRel.sourceId).length === 0}
                className="flex-1 py-2.5 rounded-xl bg-app-accent text-app-card text-sm font-semibold hover:opacity-90 transition-all disabled:opacity-40 flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                {t.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
