// Whole-war probe: plays complete wars headlessly to measure the difficulty curve past week 1.
// Both factions are driven by the same strategic AI (src/ai/strategy.ts), so the "player" here is
// a stand-in, not a person: it never retreats, always sends its first available general, fields
// the preparation screen's default plan (Auto-arrange from the division pool, up to command), adopts
// every captive it can and promotes every eligible veteran at the muster. Battles are AI vs AI.
// Usage: npx tsx tools/warRun.ts [wars=30] [maxWeeks=12]
import { getGameData } from '../src/data';
import { createBattle, step } from '../src/sim';
import {
  adoptCaptive, applyWildResult, buildWorldData, completeAdmin, createWar, issueOrder, promoteVeteran, promotionCandidates,
  rawWorldData, resolveTurn, resumeTurn, wildBattleSetup, type War,
} from '../src/world';
import { applySkirmishResult, commitAttacker, commitDefender, sequenceEncounter, snapshotBattleResult } from '../src/world/sequence';
import { fightPool } from '../src/world/army';
import { initialPlan } from '../src/ui/world/prepareLogic';
import { planToArmy } from '../src/ui/run/logic';
import { planFactionOrders } from '../src/ai/strategy';

const wars = Number(process.argv[2] ?? 30);
const maxWeeks = Number(process.argv[3] ?? 12);
const data = buildWorldData(rawWorldData);
const game = getGameData();
const heroes = game.generals.map(g => g.id);
const PLAYER = data.factions.find(f => f.isPlayer)!.id;

function simulate(setup: Parameters<typeof createBattle>[1]) {
  const w = createBattle(game, setup);
  for (let i = 0; i < 300_000 && !w.result; i++) step(w);
  if (!w.result) throw new Error('unfinished battle');
  return snapshotBattleResult(w);
}
/** The preparation screen's default army for one of the player's generals. */
function defaultArmy(war: War, generalId: string) {
  const g = war.generals.find(x => x.id === generalId)!;
  if (g.factionId !== PLAYER) return undefined;
  const pool = fightPool(war, generalId);
  if (!pool.length) return undefined;
  const army = planToArmy(game, pool, initialPlan(game, pool, Math.min(g.capacity, game.constants.MAX_COMPANY)));
  return army.squads.length ? army : undefined;
}

interface Week { skirmishesWon: number; skirmishesLost: number; castles: number; generals: number; rivalGenerals: number; troops: number }
const tally = { won: 0, lost: 0, unfinished: 0, heroFell: 0, turnsToEnd: [] as number[], adopted: 0, promoted: 0 };
const weeks: Week[][] = [];
const errors: string[] = [];

for (let s = 1; s <= wars; s++) {
  const war = createWar(data, { seed: s, heroId: heroes[s % heroes.length]!, heroName: 'Ivy' });
  const perWeek: Week[] = [];
  const row = (week: number) => (perWeek[week - 1] ??= { skirmishesWon: 0, skirmishesLost: 0, castles: 0, generals: 0, rivalGenerals: 0, troops: 0 });
  const cur = () => row(war.week);
  /** Standing at the end of `week` (the muster opens once the week has rolled over). */
  const snapshotWeek = (week: number) => {
    const wk = row(week);
    const captive = (id: string) => war.factions.some(f => f.captives.includes(id));
    wk.castles = war.nodes.filter(n => n.kind === 'castle' && n.owner === PLAYER).length;
    const serving = (fid: string) => war.generals.filter(g => g.factionId === fid && g.hp > 0 && !captive(g.id));
    wk.generals = serving(PLAYER).length;
    wk.rivalGenerals = war.generals.filter(g => g.factionId !== PLAYER && g.hp > 0 && !captive(g.id)).length;
    wk.troops = serving(PLAYER).reduce((n, g) => n + g.troops.length, 0);
  };
  try {
    let guard = 0;
    while (war.phase !== 'won' && war.phase !== 'lost' && war.week <= maxWeeks && guard++ < 5000) {
      if (war.phase === 'admin') {
        const player = war.factions.find(f => f.id === PLAYER)!;
        const hero = war.generals.find(g => g.isHero)!;
        const home = war.divisions.find(d => d.generals.includes(hero.id));
        for (const id of [...player.captives]) {
          if (!home || home.generals.length >= data.constants.MAX_DIVISION_GENERALS) break;
          adoptCaptive(war, PLAYER, id, home.id); tally.adopted++;
        }
        for (const v of promotionCandidates(war, PLAYER)) if (v.division) { promoteVeteran(war, PLAYER, v.troopId); tally.promoted++; }
        snapshotWeek(war.week - 1);
        completeAdmin(war);
        continue;
      }
      if (war.phase === 'orders') {
        for (const f of war.factions) for (const o of planFactionOrders(war, f.id)) issueOrder(war, o);
        resolveTurn(war);
        continue;
      }
      // Battle phase.
      const pending = war.pendingBattle;
      if (!pending) { resumeTurn(war); continue; }
      const mine = war.divisions.find(d => d.id === pending.attacker)?.factionId === PLAYER
        || (pending.defender !== null && war.divisions.find(d => d.id === pending.defender)?.factionId === PLAYER)
        || war.nodes.find(n => n.id === pending.nodeId)?.owner === PLAYER;
      if (pending.cause === 'wild') {
        const division = war.divisions.find(d => d.id === pending.attacker)!;
        const g = war.generals.find(x => division.generals.includes(x.id) && x.hp > 0 && x.injuredTurns === 0);
        if (!g) { war.pendingBattle = null; resumeTurn(war); continue; }
        const sel = wildBattleSetup(war, division.id, g.id, defaultArmy(war, g.id));
        applyWildResult(war, sel, simulate(sel.setup));
        if (war.phase === 'battle' && !war.pendingBattle) resumeTurn(war);
        continue;
      }
      const seq = sequenceEncounter(war, pending);
      while (seq.status !== 'resolved' && war.phase === 'battle') {
        const avail = (ids: string[]) => ids.filter(id => !seq.defeatedGeneralIds.includes(id) && !seq.usedGeneralIds.includes(id) && war.generals.find(g => g.id === id)!.hp > 0);
        const d = avail(seq.defenderGeneralIds)[0], a = avail(seq.attackerGeneralIds)[0];
        if (!d || !a) break;
        commitDefender(war, seq, d, defaultArmy(war, d));
        const sel = commitAttacker(war, seq, a, defaultArmy(war, a));
        applySkirmishResult(war, seq, sel.id, simulate(sel.setup));
        if (mine) {
          // A skirmish ends when one general falls; count it for whoever is still standing.
          const mineId = [a, d].find(id => war.generals.find(g => g.id === id)!.factionId === PLAYER || war.factions.some(f => f.id !== PLAYER && f.captives.includes(id)));
          const ours = mineId ? war.generals.find(g => g.id === mineId)! : undefined;
          if (ours && ours.hp <= 0) cur().skirmishesLost++; else if (ours) cur().skirmishesWon++;
        }
      }
      if (war.phase === 'battle') { war.pendingBattle = null; resumeTurn(war); }
    }
    snapshotWeek(war.week);
  } catch (error) {
    errors.push(`war ${s} (${war.generals.find(g => g.isHero)?.generalId}) week ${war.week}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (war.phase === 'won') { tally.won++; tally.turnsToEnd.push(war.turn - 1); }
  else if (war.phase === 'lost') { tally.lost++; tally.turnsToEnd.push(war.turn - 1); if (war.generals.find(g => g.isHero)!.hp <= 0) tally.heroFell++; }
  else tally.unfinished++;
  weeks.push(perWeek);
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '-');
console.log(`${wars} wars, up to ${maxWeeks} weeks, AI stand-in player vs rival AI`);
console.log(`won ${tally.won}, lost ${tally.lost} (hero fell ${tally.heroFell}), unfinished ${tally.unfinished}; errors ${errors.length}`);
if (tally.turnsToEnd.length) { const t = [...tally.turnsToEnd].sort((a, b) => a - b); console.log(`turns to a result: median ${t[t.length >> 1]}, range ${t[0]}-${t.at(-1)}`); }
console.log(`captives adopted ${tally.adopted}, veterans promoted ${tally.promoted}`);
console.log('Standing is at the end of each week (or when the war ended). Generals count those standing: not fallen or captive.');
console.log('week | wars still going | player skirmish wins | castles held (avg) | player generals (avg) | rival generals (avg) | player troops (avg)');
for (let w = 0; w < maxWeeks; w++) {
  const rows = weeks.map(x => x[w]).filter((x): x is Week => !!x);
  if (!rows.length) break;
  const avg = (f: (x: Week) => number) => (rows.reduce((n, x) => n + f(x), 0) / rows.length).toFixed(1);
  const won = rows.reduce((n, x) => n + x.skirmishesWon, 0), lost = rows.reduce((n, x) => n + x.skirmishesLost, 0);
  console.log(`${String(w + 1).padStart(4)} | ${String(rows.length).padStart(16)} | ${`${pct(won, won + lost)} of ${won + lost}`.padStart(20)} | ${avg(x => x.castles).padStart(18)} | ${avg(x => x.generals).padStart(21)} | ${avg(x => x.rivalGenerals).padStart(20)} | ${avg(x => x.troops).padStart(19)}`);
}
for (const e of errors.slice(0, 10)) console.log('ERROR', e);
