// Promoting veterans: a stage-3 troop that has gone past the troop level cap (the general track,
// src/progression/general.ts) leaves the ranks and becomes a general of its own division. It keeps
// its id, name and species; its species' catalog profile gives its HP and special. The muster is
// where the UI offers it, and like adoption it is recorded so replay reproduces it.
import { getGameData } from '../data';
import { canPromoteTroop, promoteTroop } from '../progression';
import { internal } from './rng';
import type { Division, GeneralRecord, War } from './types';

export interface PromotionCandidate {
  troopId: string;
  troopName: string;
  unitId: string;
  /** The general whose roster holds the troop. */
  holder: string;
  /** The division the new general would join, or null with a reason it cannot yet. */
  division: string | null;
  reason?: string;
}

function holderOf(war: War, factionId: string, troopId: string): { general: GeneralRecord; division: Division | undefined } | null {
  const general = war.generals.find(g => g.factionId === factionId && g.troops.some(t => t.id === troopId));
  if (!general) return null;
  return { general, division: war.divisions.find(d => d.factionId === factionId && d.generals.includes(general.id)) };
}

function blocked(war: War, division: Division | undefined): string | undefined {
  if (!division) return 'Only a veteran marching with a division can be promoted.';
  const cap = internal(war).data.constants.MAX_DIVISION_GENERALS;
  if (division.generals.length >= cap) return `Its division already has ${cap} generals.`;
  return undefined;
}

/** Every troop of `factionId` that has earned a general's rank, with where it would serve. */
export function promotionCandidates(war: War, factionId: string): PromotionCandidate[] {
  const game = getGameData();
  const out: PromotionCandidate[] = [];
  for (const g of war.generals) {
    if (g.factionId !== factionId || g.hp <= 0 || war.factions.some(f => f.captives.includes(g.id))) continue;
    for (const t of g.troops) {
      if (!canPromoteTroop(t, game)) continue;
      const division = war.divisions.find(d => d.factionId === factionId && d.generals.includes(g.id));
      const reason = blocked(war, division);
      out.push({ troopId: t.id, troopName: t.name, unitId: t.unitId, holder: g.id, division: reason ? null : division!.id, ...(reason ? { reason } : {}) });
    }
  }
  return out;
}

/** Promote one eligible troop into a general of its division. Throws without mutating. Returns the new general's id. */
export function promoteVeteran(war: War, factionId: string, troopId: string): string {
  if (war.phase !== 'orders' && war.phase !== 'admin') throw new Error(`Veterans cannot be promoted during ${war.phase === 'battle' ? 'a battle' : `the ${war.phase} phase`}`);
  if (!war.factions.some(f => f.id === factionId)) throw new Error(`Unknown faction ${factionId}`);
  const found = holderOf(war, factionId, troopId);
  if (!found) throw new Error('That troop does not serve you');
  const reason = blocked(war, found.division);
  if (reason) throw new Error(reason);
  // promoteTroop validates eligibility and identity and changes nothing itself.
  const { general, roster } = promoteTroop(war, factionId, found.general.id, troopId, getGameData());
  const division = found.division!;
  general.capacity = internal(war).data.constants.PROMOTED_CAPACITY;
  general.nodeId = division.atNode;

  found.general.troops = roster;
  war.generals.push(general);
  division.generals.push(general.id);
  (internal(war).actions ??= []).push({ type: 'promote', faction: factionId, troop: troopId });
  return general.id;
}
