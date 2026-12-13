import { describe, expect, it } from 'vitest';
import { getGameData } from '../../src/data';
import { GENERAL_TRACK_TUNING, getProgressionConfig } from '../../src/progression';
import { buildWorldData, createWar, hashWar, issueOrder, loadWar, promoteVeteran, promotionCandidates, rawWorldData, replayWar, resolveTurn, saveWar, type War } from '../../src/world';

const data = buildWorldData(rawWorldData);
const setup = { seed: 17, heroId: 'paladin' as const, heroName: 'Ivy' };
const c = getProgressionConfig().troop;
/** Exactly the XP a troop needs to be promoted: the troop cap plus the general-track threshold. */
const PROMOTION_XP = c.xpPerLevel * (c.maxLevel - 1) + GENERAL_TRACK_TUNING.trackXpThreshold;

/** Turn the first troop of the player's division into a veteran paladin ready for promotion. */
function seasoned(war: War, xp = PROMOTION_XP): War {
  const own = war.divisions.find(d => d.factionId === 'player')!;
  const holder = war.generals.find(g => own.generals.includes(g.id) && g.troops.length)!;
  const troop = holder.troops[0]!;
  troop.unitId = 'paladin'; troop.xp = xp; troop.level = c.maxLevel;
  return war;
}
const storageMap = () => {
  const store = new Map<string, string>();
  return { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
};
const holdAll = (war: War) => { for (const d of war.divisions) issueOrder(war, { type: 'hold', division: d.id }); resolveTurn(war); };

describe('promoting veterans at the muster', () => {
  it('lists only troops past the general track, with the division they would join', () => {
    const fresh = createWar(data, setup);
    expect(promotionCandidates(fresh, 'player')).toEqual([]);
    const war = seasoned(createWar(data, setup));
    const own = war.divisions.find(d => d.factionId === 'player')!;
    const list = promotionCandidates(war, 'player');
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ unitId: 'paladin', division: own.id });
    // One XP short of the threshold is not enough.
    expect(promotionCandidates(seasoned(createWar(data, setup), PROMOTION_XP - 1), 'player')).toEqual([]);
  });

  it('turns the troop into a general of its division, keeping id, name and species', () => {
    const war = seasoned(createWar(data, setup));
    const own = war.divisions.find(d => d.factionId === 'player')!;
    const [cand] = promotionCandidates(war, 'player');
    const poolBefore = own.generals.reduce((n, id) => n + war.generals.find(g => g.id === id)!.troops.length, 0);
    const id = promoteVeteran(war, 'player', cand!.troopId);
    expect(id).toBe(cand!.troopId);
    const general = war.generals.find(g => g.id === id)!;
    const profile = getGameData().generals.find(g => g.unitId === 'paladin')!;
    expect(general).toMatchObject({ name: cand!.troopName, generalId: profile.id, factionId: 'player', isHero: false, hp: profile.hp, maxHp: profile.hp, troops: [], nodeId: own.atNode, capacity: data.constants.PROMOTED_CAPACITY });
    expect(own.generals.at(-1)).toBe(id);
    // The veteran left the ranks; nobody else's troops changed.
    const poolAfter = own.generals.reduce((n, gid) => n + war.generals.find(g => g.id === gid)!.troops.length, 0);
    expect(poolAfter).toBe(poolBefore - 1);
    expect(war.generals.some(g => g.troops.some(t => t.id === id))).toBe(false);
    expect(promotionCandidates(war, 'player')).toEqual([]);
  });

  it('refuses illegal promotions without changing anything', () => {
    const war = seasoned(createWar(data, setup));
    const own = war.divisions.find(d => d.factionId === 'player')!;
    const [cand] = promotionCandidates(war, 'player');
    const rivalTroop = war.generals.find(g => g.factionId !== 'player' && g.troops.length)!.troops[0]!.id;
    const greenTroop = war.generals.find(g => g.id === cand!.holder)!.troops[1]!.id;
    const before = structuredClone(war);
    expect(() => promoteVeteran(war, 'player', rivalTroop)).toThrow(/serve/i);
    expect(() => promoteVeteran(war, 'player', greenTroop)).toThrow(/eligible/i);
    war.phase = 'battle';
    expect(() => promoteVeteran(war, 'player', cand!.troopId)).toThrow(/battle/i);
    war.phase = 'orders';
    const generals = [...own.generals];
    own.generals.push(...Array.from({ length: data.constants.MAX_DIVISION_GENERALS - generals.length }, (_, i) => `filler-${i}`));
    expect(promotionCandidates(war, 'player')[0]).toMatchObject({ division: null, reason: expect.stringMatching(/already has/) });
    expect(() => promoteVeteran(war, 'player', cand!.troopId)).toThrow(/already has/);
    own.generals = generals;
    expect(war).toEqual(before);
  });

  it('is allowed during the weekly muster and survives a save', () => {
    const war = seasoned(createWar(data, setup));
    war.phase = 'admin';
    const [cand] = promotionCandidates(war, 'player');
    promoteVeteran(war, 'player', cand!.troopId);
    const storage = storageMap();
    saveWar(storage, war);
    const loaded = loadWar(storage, data, getGameData());
    expect(loaded.kind).toBe('ok');
    if (loaded.kind === 'ok') expect(loaded.state.generals.find(g => g.id === cand!.troopId)?.name).toBe(cand!.troopName);
  });

  it('is recorded and replayed with the turn', () => {
    const war = seasoned(createWar(data, setup));
    const [cand] = promotionCandidates(war, 'player');
    promoteVeteran(war, 'player', cand!.troopId);
    holdAll(war);
    expect(war.turnLog[0]!.actions).toEqual([{ type: 'promote', faction: 'player', troop: cand!.troopId }]);
    // Veteran XP comes from battles, which replay does not re-fight: without it the replay refuses.
    expect(() => replayWar(data, setup, war.turnLog)).toThrow(/eligible/i);
    const replay = replayWar(data, setup, war.turnLog, war.turnLog.length, w => seasoned(w));
    expect(hashWar(replay)).toBe(hashWar(war));
  });
});
