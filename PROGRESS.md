# Progress

## MVP3 — the full game (branch `mvp3`)

### Phone play: pan across the battle and world map (branch `phone-pan`)

- **Battle (D36).** Below 800px wide the HUD uses phone rows sized to the screen (tested 320 to 799 wide), and the camera fills the field's height and starts on the player's side; drag pans, pinch zooms (`src/battle/cameraGesture.ts`, `coverCamera` / `zoomAt` in `camera.ts`). Canvas `touch-action: none` stops page scroll/zoom during drags. Desktop layouts and framing are unchanged.
- **World map.** In the one-column layout the map is drawn at its own shape (`worldMapNaturalWidth`), centred on the selected place, and pans sideways; a drag never counts as a tap on a place (`src/ui/world/mapPan.ts`).
- 18 new tests; 792 tests / 103 files, typecheck and build pass. No browser or phone here, so the look and the touch feel are unchecked on a real device; landscape phones (under ~600px tall) still leave little room for the field.

### Muster promotions and whole-war difficulty probe (branch `muster-promotions`)

- MVP3 merged to `main` as `772d249` (PR #3). Pages still deploys from pushes to `mvp3`; switching `pages.yml` to `main` is a one-line edit this session could not push (workflow files need extra GitHub permission).
- **Promotion (D35).** The weekly muster now lists veterans who have earned a general's rank, with Promote buttons, beside prisoners to adopt. It opens when there is either; once open it stays open after the last adoption or promotion. Engine: `promotionCandidates` / `promoteVeteran` (`src/world/promote.ts`) on top of the existing `promoteTroop`; refuses illegal promotions without change, records a `promote` action that saves and replays. 5 new tests; 774 tests / 100 files, typecheck and build pass. jsdom smoke (not in the repo): muster shows the veteran, Promote saves a new general into the division, Resume returns to orders. No real browser here, so layout is unchecked.
- **Difficulty after week 1, measured.** `npx tsx tools/warRun.ts 45 12` plays 45 whole wars (3 per hero), both factions on the strategic AI, battles AI vs AI, the stand-in player never retreating, adopting every captive and promoting every veteran. Result: **45/45 won, median 13 turns (range 6-20), every war over by week 3; the stand-in player won all 270 skirmishes it fought.** End of week 1: 1.4 castles, 3.6 player generals, 2.3 rival generals standing, 167 player troops. 39 captives adopted, 0 veterans promoted (wars end long before anyone reaches 12 wins). The rival is not a threat after the opening; tuning is a design call and was not changed.

### Whole-app visual / communication redesign

- Direction: **the war table at night**, documented in `docs/DESIGN.md`. Bundled
  Cinzel / Barlow faces (OFL licenses included), ink surfaces, ember primary
  actions, green friendly and red enemy states; shared sprite portraits,
  general cards, HP/MP meters and class/status chips.
- Redesigned campaign title, hero picker, map/status/orders, battle choice,
  troop preparation, loading, prisoners/muster and victory/defeat screens.
  Skirmish and Sandbox inherit the same typography, controls and surfaces;
  Sandbox no longer forces a 900px-wide page on a narrow device.
- Map objective names the castle to take; forces split total/marching/stationed;
  current order and idle consequences are explicit. Orders scroll separately
  from a persistent End turn footer. March targets pulse unless reduced motion
  is requested. The hero's true current/max HP remains visible.
- A saved, already-applied skirmish result now gets an aftermath screen before
  Continue: casualties, defeated-general fate, retreat/capture and next step.
  Reload skips the transient screen without applying the result twice.
- Tactical HUD uses the shared palette/label face, larger text, blue MP,
  amber selection and stronger duel/result banners. Transparent terrain retained.
- Verification: 769 tests / 99 files and typecheck pass; production build passes
  with the existing large-chunk warning. Browser evidence and limits are in
  `docs/qa/ui-redesign.md`. Campaign fixture was played through a real tactical
  result, Continue, second-general choice and reload with an unchanged save.
- Published to Pages from `mvp3` after Ivy played and approved it. Existing
  150-troop new-war rule, character identities, HP/MP persistence and save schema
  are unchanged. Portrait-phone tactical controls remain outside the existing
  800x600 battle viewport contract; use desktop or landscape for battles.


### Current opening army correction

New wars start with **150 shared troops**, three same-class generals holding
50 each before preparation. Campaign count is configured independently of the
60-troop Skirmish demo by `PLAYER_STARTING_TROOPS_PER_LINE: 25` in
`data/world-constants.json` (six starting species). Leaving one opening general
as a garrison leaves 100 marching and 50 stationed, not 40 and 20.
Existing saves keep their actual troops; this does not overwrite an ongoing war.
Historical entries below describing a 60-troop campaign opening are superseded.

### General HP between skirmishes

A wounded general's next skirmish used its current HP as its maximum, so the HUD
showed a full bar (e.g. 900/900) and in-battle heals were capped there. That
looked like a heal between skirmishes. Battle setups now carry `startHp`
separately: the sim starts at current HP with the true maximum (900/1500), for
both sides and for wild fights. Browser-checked across two skirmishes of one
encounter (`hp-carry-smoke.mjs` in the Playwright scratch dir).

Contract: `docs/mvp3.md`. Phase 1-2 task plan: `docs/plans/mvp3-phase1-world-core.md`.

MVP2 is merged to `main` as `cac3773` (PR #2). MVP3 adds the war layer: overworld navigation, sequenced general-vs-general battles, general promotion, weekly admin and a full campaign. MVP2's 8-battle run is retained as Skirmish Campaign so nothing regresses.

Decided with Ivy: castle garrison 7 vs attacking division 5 (tighter than Dragon Force's 10v5, so castles matter but still change hands); the overworld is **turn-based** — one node per turn, every node action costs a turn, enemies move simultaneously; losing or retreating returns a division to its previous node.

Opening decisions are locked: hero + two generals share **100 troops**, default 34/33/33, customizable within command capacity. Remaining defaults accepted; no blocking design questions.

### Demo status — `daa1103`

The connected war campaign is now the default mode; `?mode=war` selects it explicitly. New war opens the 15-hero picker and a shared 100-troop allocation, then the overworld. Skirmish and Sandbox remain available.

- Campaign controller connects setup, map orders, simultaneous enemy actions, battle selection, the real tactical battle view, weekly muster and terminal screens.
- Garrison controls let an officer stay behind at a friendly castle/town or rejoin a division. Browser play verified that leaving a defender at Dawnkeep causes a real assault instead of an uncontested castle loss.
- Fixed two browser-discovered integration defects: setup was hidden by the no-war guard, and the map collapsed inside the campaign flex layout.
- Six generated plates are integrated: parchment overworld plus plains, forest, mountain, swamp and ruins battlefield backgrounds. Raw PNGs are retained in Git LFS; `tools/processBackgrounds.py` creates the web assets. Settled nodes use plains. Failed artwork loads retain a plain background.
- Verification: `npm run check` passes 667 tests across 82 files; production build and whitespace checks pass. Build retains a large-chunk warning. Browser checks covered setup, map orders, AI advance, garrisoning, real battle launch with backdrop, and map save/reload with unchanged turn/gold.
- Fixed campaign attacker-side control after the Warg/Dragon report: sequencing uses defender-first sides but the tactical view controls side 0. The campaign now presents the player's side first and maps winner, HP and both casualty partitions back before applying results. Browser fixture confirms an attacking Warg appears on the controlled left side against the enemy Dragon; real simulator-to-strategic application tests cover both orientations. Current gate: 670 tests/typecheck and production build pass.
- Limits: browser battle completion and return to map are not yet verified (the browser session failed during the first attempt). A complete winning war, weekly muster and wild recruitment still need hands-on QA. Muster is currently read-only apart from resuming the war: promotion/captive-recruitment proposals are not exposed. Difficulty is not calibrated. The opaque tactical field also obscures much of the backdrop.

Demo: run the Vite app and open `?mode=war`. Before marching away from Dawnkeep, select the division and leave one general to hold the castle. Each End turn resolves enemy orders too.

### Overworld UX pass — `7e1c9f1` (plan `docs/plans/mvp3-overworld-ux.md`)

Driven by hands-on play that found the map hard to read and slow to command (kind-coloured nodes, raw division ids, invisible orders, no turn report, silent empty-castle losses).

- Nodes are coloured by owner and shaped by kind, with a legend under the map. The hero's division is selected by default; clicking a gold-ringed neighbour queues a march, drawn as an arrow, shown on the banner and in the sidebar with Cancel. Every map action also has a sidebar button (keyboard reachable). Search/Rest explain when they would be wasted instead of greying out silently.
- End turn warns when a castle would end the turn with no garrison and no staying division, offers a one-click garrison, and asks to confirm. Towns are not guarded.
- After each turn the sidebar lists what you saw: own moves, captures, searches, recovery, a new week, and enemy movement only where an endpoint is currently visible (moves into fog name the origin only). The report is in-memory; a reloaded save shows none.
- Map size depends only on the viewport; the page does not scroll at 1280×800. Selection survives the remount after each turn.
- Engine: `queuedOrders` (copies) and `cancelOrder` (same phase rules as `issueOrder`). `src/world` stays pure.
- Verification: `npm run check` **692 tests**, typecheck, build and `git diff --check` pass. Real browser at 1280×800, 1024×768 and 800×600: default selection, map-click march + arrow, Cancel, keyboard march/cancel with focus kept, undefended confirm and one-click garrison, report after End turn (including an enemy sighting), selection kept across turns, no page overflow.
- **Still unverified: battle completion → return to map.** In this agent browser the tab dies mid-battle in both War and Skirmish mode (Skirmish has an older passing smoke), so it looks environmental, not a campaign defect, but it is not proven either way. A headless probe drove the same controller sequence through a real simulated skirmish (1003 ticks) and the result applied cleanly. Needs a hands-on check on a real GPU.
- Independent spec review PASS. Quality review REQUEST_CHANGES, all confirmed by probe and fixed: the map badge and sidebar called injured garrison generals defenders although the engine lets an enemy walk past them (now `garrisonStatus` splits defenders from "not defending", matching `hasGarrison`); render imported from ui (`nodeTone` moved to `src/render/worldTone.ts`); focus fallback could land on End turn; no escape for short wide windows. 693 tests/build pass.
- **Engine finding, not changed here:** generals left in a *town* never fight. `captureUndefended` and `detectEncounters` only consider castle garrisons, so an enemy walking into a town takes it and the stationed general stays in an enemy-owned town. The UI now says so instead of promising a defence. Needs a design call (towns defend like castles, or towns cannot hold generals).

### Opening force — `dddab7d`

- 150 starting troops (was 100); each player general leads up to 70 (`PLAYER_STARTING_CAPACITY`), rivals keep 50. Default split 50/50/50.
- Headless first-skirmish probe, 5 heroes × 8 seeds, AI on both sides: hero wins 0/40 at the old 34 troops, 4/40 at an even 50, 40/40 with 70.
- Side bias and squad overflow: resolved in the next section.

### Battle fairness — side bias and squad limit

- **Squad limit.** Campaign and wild fights made one squad per species (up to 9) while formations have 4 slots; extra squads wrapped onto occupied slots and stacked. `src/world/squads.ts` now builds at most `MAX_SQUADS` squads (species kept together, extras joining the same line, undersized squads folded), and `createBattle` rejects any side with more squads than formation slots.
- **Side bias in the core sim**, found with exact-mirror fights (identical army on both sides, 200 seeds). Before: the stock `even` loadout gave side 0 73%. Causes fixed: troops were packed toward +x on both sides, so a squad's first-listed units stood at the back on side 0 and the front on side 1; deaths applied mid-tick, so whoever was processed first won even trades (now applied together at end of tick); body-overlap resolution always swept side 0 first (now alternates); same-tick general deaths always went to side 1 and duel ties used `seed % 2` (both now a seeded draw, DECISIONS D13). Retarget phase was tested and had no effect, so it is unchanged.
- After: stock mirrors 55.5 / 51 / 51.5 / 49.5 / 49.5 / 52.5% side 0 (`even`, `mixed-host`, `human-legion`, `beast-horde`, `beast-wall`, `human-skirmish`; 200 runs each, both sides AI). Campaign-army mirrors over 80 distinct wars: 40/80 and 45/80.
- Opening fight, 80 distinct wars: hero with 50 troops wins 22/80 attacking and 20/80 with the sim sides swapped (side-neutral now). With 70 troops it wins 80/80. The 50-vs-50 deficit is matchup and numbers, not bias.
- An earlier probe reported campaign mirrors at 5/40; that probe reused 8 battles 5 times (the rival army and battle seed depend only on the war seed). Disregard those numbers.
- **Committed balance reports are now historical:** `docs/qa/mp-special-balance.md`, `special-balance-*.json`, `release-diagnostics.*` and `field-distance-baseline.json` were generated on the pre-fix engine. Regenerate before using them for tuning.
- Gate: 708 tests, typecheck, build, `git diff --check`. Browser: a campaign skirmish launches with 4 squads and 4 control cards.

### Duel and battle layout

- Duels open with the generals wherever the fight left them, often 900-1300 apart on a 1600 field (9 of 30 opening fights). The sim never moved them and the camera zoomed 2x on the empty midpoint, so the duel screen looked blank. Generals now walk together at `DUEL_APPROACH_SPEED_MULT` x move speed (cap `DUEL_APPROACH_MAX_S`) before blows start, and `duelCamera` frames both until they meet. The blow sequence is unchanged; only its start is delayed.
- Campaign battles overflowed the window (inline canvas line-height inside a flex child), giving both scrollbars. The battle host is now fixed to the viewport like Skirmish's, and the battle canvas is `display: block` for every host.
- `battle.html?duel=1` opens straight into a duel for visual checks. Browser: generals visible from duel start and fighting in the middle; no page overflow at 1280x800, 1024x768, 800x600. Gate: 716 tests, build.

### Rest refills losses; MP carries over (plan `docs/plans/mvp3-rest-and-mp.md`, D34)

- Rest refills a division's losses up to its muster (castle stock 60/week, town 30), heals 25%, refills MP. Previously 6 troops per general per rest from 20/10 a week.
- Generals keep MP between battles (new wars start full); battle setups carry `startMp`, snapshots `generalMp` (perspective-swapped), clash and wild results store it.
- "Hero charges slower": not a bug. Both sides use the same rate formula; specials differ (Shepherd 16 s is the fastest, Warg 19 s, Paladin 20 s).
- Map sidebar: each general's MP; troops header shows the muster when below it. Prepare screen shows MP.
- Gate: 752 tests, build. Browser: sidebar text checked; a full rest-after-loss loop not played in the browser.

### Class-mate generals, troop pools and fight preparation (plan `docs/plans/mvp3-troop-pools.md`)

- Start: hero + the other two generals of its class (Warg → Dragon, Eagle), one division, sharing the 60-troop demo army. Troops belong to the division (or castle garrison); generals keep their class. Supersedes the solo start below (D33).
- Preparation screen before every fight the player takes part in (general clashes, assaults, wild packs): enemy army as far as the rules reveal it (attacker sees the committed defender's troops by species), the Skirmish planner (counts per species, four squads with dispositions, formation, Auto-arrange) capped at the general's command. Back returns to the general choice.
- Engine: `fightPool`, `validateArmy`/`applyArmy`/`armySide` in `src/world/army.ts`; `commitDefender/commitAttacker/wildBattleSetup` take an optional plan; results keep benched troops and give XP only to deployed survivors; skirmishes record each general's full roster for the result check.
- Map sidebar shows the division's troops by species and each general's command limit.
- Measured (`tools/warOpening.ts`, player fielding the default plan): 59/60 opening encounters won against single rival generals; 0/60 against pairs when the hero fights every round with the same troops (the probe does not rotate generals; players can).
- Independent spec+quality review of dd17738..0a0d1e1: APPROVED (741 tests; probes confirmed no capacity overflow and UI/engine plan checks agree).
- A beaten general's unfought (benched) troops return to the generals who remain in its pool; a fallen general still in its division keeps its troops in the pool (`returnBenched`, 311406c).
- Browser: Warg war starts with Warg, Dragon, Eagle and a shared pool of 60; the map shows the pool; a road clash reached the prepare screen with the defender's army shown, a trimmed plan (54 of 60, fierce vanguard) launched with exactly those squads under Fenira the Dragon. Battle completion still unverified in this browser: the headless SwiftShader tab disconnects mid-battle (twice more on 2026-11-08, at 1280×800 and 900×640), as it did before this work. Gate: 741 tests, build.

### Solo-hero start, adoption and the hunt-star picker (plan `docs/plans/mvp3-solo-start.md`)

- War opens with the hero alone and the demo's starting army (hero class + partner, 60 troops); no split screen. Rival: 6 generals of 50, opening field force in single-general divisions, the rest garrisoning Nightspire. Defeat is hero death only by default (D30-D32).
- Captured rivals appear under **Prisoners** on the map sidebar and in the weekly muster, with Adopt (joins the selected division, else the first with room; keeps surviving troops; returns at 25% HP). The turn report names who you captured. Battle choice screen shows who the enemy sent or still has.
- New-war screen: the hunt star. Classes on a pentagon ordered so each quarry is two points away (star lines) and each starting ally adjacent (ring); selecting a hero lights quarry (green), nemesis (red) and ally (gold) and states the 25% effect, starting army and special. Arrow keys move between heroes, Enter goes to the name field.
- Measured (AI both sides): hero alone vs one rival general won 59/60 opening encounters, capturing in 35/60; against the old 2-general stack it won 0/60, which is why the rival opens in singles.
- Mechanics tests that need the old shape use `tests/helpers/war.ts` `legacyOpening`; the shipped opening is covered by `createWar.test.ts`.
- Browser: picker at 1280x800, 1024x768 (no overlaps, no overflow) and 800x600 (stacks, vertical scroll); keyboard selection; war start with a solo hero; Prisoners panel and Adopt (persisted across reload, using a save edited to hold a captive, since live battles crash the test browser). Gate: 724 tests, build.
- Review (APPROVED) found replay drift: garrison changes and adoptions happened outside the turn log, so `replayWar` silently rebuilt a different war. They are now recorded per turn (`RecordedWorldTurn.actions`, persisted) and replayed; an adoption whose capture came from a battle makes replay throw instead of diverging, since battles are not re-fought. The start screen and `createWar` now share `startingArmyPlan`. Opening figures are reproducible with `tools/warOpening.ts`. Gate: 727 tests, build.
- Known gaps: a player general captured by the rival has no way back (no rescue/exchange), and nothing yet lets a captive found a new division.
- Open: rivals never send garrison generals back into the field (no AI composition yet), so after the opening singles the rival mostly sits in Nightspire; the war start is very easy now and the difficulty curve after week 1 is unmeasured.

### Historical integration milestones (superseded by demo status above)

- Phase 1 data contract: `0e2c72a`, authored 12-node map, 14 routes, validated biome tables and constants; 527 tests at that milestone.
- Phase 2 headless turn core: `cebedd2`, war creation, order queue, simultaneous movement, encounters, rest/upkeep and completed-turn replay. Parent verified **575 tests**, production build, whitespace and purity checks. Independent probe verified 100 unique starting troops, custom allocation/rejections, order-submission invariance, same-seed equality and 30-turn replay.
- This is **not yet a playable overworld**. Search currently reports nothing; battle-result sequencing, interrupted-turn completion/replay, strategic AI, map UI, admin UI, war persistence and mode assembly are not integrated. The completed-turn replay test does not prove battle-result replay.

### Active orchestration

Plan: `docs/plans/mvp3-sequence-promotion.md`. Two isolated implementation worktrees, capped at two workers:

- `mvp3-sequence`: **integrated at `295587a`**, independent spec PASS and quality APPROVED; parent **597 tests/build** pass on mvp3 with promotion included. Fifteen sequence regressions cover per-division retreat, seeded defeat outcomes, terminal HP/rosters, idempotency, hero loss and winner continuation. Headless API only; result replay/save/UI and zero-HP rehabilitation remain deferred.
- `mvp3-turn-continuation`: **integrated at `dcf9026`**. Parent **630 tests/build** pass on mvp3 (twelve continuation tests). Both review findings were **disproven by executed probes, not patched**: the no-player-castle loss already returns before the victory check, and the "skipped" swap capture was a surviving unassigned general legitimately garrisoning the castle. Both behaviours are now locked by new regressions. Battle-result replay, war save schema and biome Search remain open.
- `mvp3-war-start` (hero selection + 100-troop allocation): **dispatched but produced nothing** — the Codex worker died on an account usage limit (`try again at 9:25 PM`). Worktree is clean; no partial work to recover. Plan `docs/plans/mvp3-war-start.md` is ready to redispatch once quota returns.
- `mvp3-promotion`: **integrated at `22732cc`** after independent spec PASS and quality APPROVED. Parent reran **582 tests and production build on mvp3**, plus whitespace checks. Ownership-safe pure proposals, above-cap XP eligibility, capacity growth and captive transfer are implemented; seven regressions include promotion-to-captive compatibility. Campaign/admin application remains pending.
- `mvp3-strategy`: **integrated at `2654bb4`** after spec PASS and quality PASS. Parent **615 tests/build** pass on mvp3 with promotion/sequencing included. Eighteen strategy regressions cover visibility, multi-enemy ordering, hidden-enemy invariance, legal orders and healing/rest eligibility. Personality orders are implemented, but AI composition/admin spending and full-war diagnostics are deferred.
- `mvp3-map`: **integrated at `fea853a`** after spec/quality confirmation. Parent **618 tests/build** pass on mvp3. Real-browser pointer/keyboard orders, three viewports, phase/stale blocking and double teardown verified. Parent corrected label clipping and a node-switch stale-army-control bug (browser RED then GREEN). Evidence `docs/qa/mvp3-map-browser.json`; temporary server stopped. This is a mountable map widget, not a connected campaign mode.

- `mvp3-search` (biome search + wild recruitment): implemented; parent verified **649 tests/build** in its worktree (12 focused tests). Parent probe over 20,000 seeds confirmed the single-draw weighted roll is statistically correct (hit rate 0.2011 vs authored 0.2; dog 0.617 / raven 0.383 vs weights 0.6 / 0.4). Parent found and fixed two real defects the worker missed: the engine hardcoded `isPlayer` so no other faction could ever search, and wild battle ids collided when two allied divisions searched one node in one turn. Both now have regressions. **Held unmerged — independent review not yet run** (review dispatch was blocked mid-session). Seams still owed by the parent: resolve Search inside `resolveTurn`, and let `sequenceEncounter` accept `cause: 'wild'` with `defender: null`.
- Accepted behaviour, recorded so it is not re-litigated: a player-owned village keeps its wild biome and stays searchable at the wilderness rate; only castles and towns carry the `settled` biome that never yields. A `settled` search still consumes its draw so the RNG stream stays position-stable.
- `mvp3-war-start` (hero selection + 100-troop allocation): implemented and committed on its branch at `1a69a71`. Parent verified **642 tests/build**, then ran full real-browser QA: typing, every rejection case (over-capacity, under, over, fractional, negative, blank), hero switching preserving entries, a double click emitting exactly one war with 50/30/20 = 100 troops, consumer-callback failure recovery, three viewports and double teardown. Parent fix: the mounted form duplicated the allocation rules instead of calling `validateWarStart`, so the screen and the validator could drift — now one rule set. Evidence `docs/qa/mvp3-war-start-browser.json`. **Held unmerged, pending review.**
- `mvp3-search` committed on its branch at `ff0bb06`.

### Parent-built this session

- **War persistence integrated at `90d548f`** (parent-written, not delegated): `src/world/{schema,storage}.ts` plus `tests/world/warStorage.test.ts`. 637 tests/build at that commit. Snapshot carries RNG state, queued orders, weekly supply, arrival paths and any suspended turn frame, so a reload resumes the same war and a played war round-trips to an identical `hashWar`. Topology is deliberately **not** persisted — the map is rebuilt from `data/world.json` and checked against the snapshot, so a tampered save cannot invent routes or retype nodes; only ownership is restored. Nineteen semantically-impossible save classes are rejected while corrupt bytes are preserved. Two of the parent's own tests failed first and were themselves wrong (a forged route cannot survive a round trip; a hand-set level-3 troop is illegal because level 3 evolves the species).

Worker routing: **GPT-6-Luna, low reasoning** (medium for lifecycle-sensitive slices), selected from the available catalog's fast/affordable tier. Sonnet CLI is installed but unauthenticated; Codex Mini was rejected by the account. Codex quota ran out mid-session and later recovered. No credential/config changes. Workers do not push or merge; the parent reruns gates and requires independent spec/quality review before integration.

**Still not playable end to end.** Remaining: wire Search into `resolveTurn` and wild fights into sequencing, the campaign controller joining start → map → battle → admin, the admin screen, mode assembly in `src/main.ts`, headless war diagnostics and map art. Everything integrated so far is verified in isolation, not as a connected game.


## Historical MVP2 release notes

Historical branch: `mvp2`. Final pre-merge gate: `npm run check` (tsc + vitest, 492 tests) and `npm run build`. Node 22. Mainline readiness: `docs/mainline-readiness.md`. All milestone measurements and blocker states below are historical; current MVP3 status is above.

## Release blockers closed

- Depleted-company recovery integrated from its worktree: select/prepare below `MIN_SQUAD` offers explicit abandon-and-restart, preserving unrelated storage and never auto-recruiting a replacement army.
- `validateRun` now checks persisted encounter offers, the chosen encounter, both frozen battle sides, recruit offers and summary troops/evolutions. Semantically corrupt saves report recovery instead of crashing the screen, and are never silently rewritten.
- Backtick debug overlay has one owner per press; the battle listener stops propagation so the application listener cannot toggle it straight back.
- Balance diagnostics regenerated on the corrected pursuit engine: 2,216 runs, all 15 specials, zero unfinished and **zero time-limit transitions** (previously 54-94). Shepherd 6/48 -> 25/48 among healers. `docs/qa/mp-special-balance.md`.
- Parent gate: 490 tests, build and `git diff --check` pass. Real-browser release smoke covered depleted recovery, corrupt-save recovery and a full campaign battle with MP cast; storage restored and read back. `docs/qa/release-smoke.json`.
- Final integration review (`cee0b6b`) found a frozen-general override that bypassed semantic validation: an unknown override species loaded as ok and then threw in `createBattle`, with the headless fallback hitting the same setup. Validation now requires a saved override to describe that side's own hero and checks its unit reference, while accepting legitimately progressed stats/special power. Two regressions went red first; gate is 492 tests.
- Confirmation re-review at `52cc1c7`: APPROVED, no regressions in scope. It independently loaded 540 real progression saves and rejected 1,080 invalid overrides with stored bytes unchanged, and recomputed the fingerprint shared by all four balance reports. Browser check confirmed the override recovery screen, preserved corrupt save and a still-resumable valid save. `docs/qa/override-validation-browser.json`. CI green on `52cc1c7`.

## Quit battle and lifecycle completion

- Added visible Quit battle / Escape confirmation in both app modes. Modal pauses, initially focuses Continue, blocks background shortcuts, and restores prior pause state on cancel. Failed save writes keep the battle recoverable.
- Campaign confirm persists terminal forfeiture with actual casualties and no rewards; legacy saves still load. Sandbox confirm returns to builder without resurrecting fallen IDs or altering the campaign save.
- Fixed sandbox view ownership on result/quit/controller teardown and stale async completion/rejection. Startup now cleans acquired Pixi/DOM/input/RAF resources on failure before a handle exists.
- Review found and regressions fixed valid-empty sandbox roster auto-reset and rejected-startup resource leaks. Parent475tests/build/diff checks pass; complete real-browser keyboard/pointer, storage failure, reload, three viewports and both modes passed. Evidence: `docs/qa/quit-battle.md`.
- This closes the sandbox cleanup release blocker. Depleted-company preparation recovery integration, semantic save validation, debug shortcut, post-pursuit balance/release verification and commit/push/CI are not closed by this feature. No main merge.

## Hero versus stragglers repair

- Reproduced the reported zero-hit drifting: slow return-home speed was reused for pursuit, and attacks checked only before movement could miss forever as a kiter stepped away each next tick.
- Active pursuit now has a data-defined closing margin; return-home speed stays unchanged. Heroes attack when movement reaches range in the same tick. No HP/damage/range/cadence inflation.
- Parent439 tests/build pass;67 new regression cases cover all15 heroes/both sides/Hold/FallBack,10 wounded ranged survivors, attack timing, slows and return walking. Independent review APPROVED. Real battle renderer confirmed20 normal hits,10 defeated and780 HP remaining without specials; campaign storage unchanged and view destroyed.
- Evidence: `docs/qa/hero-stragglers.md`. Old special calibration reports are explicitly historical after this AI correction; an all15 peer smoke is recorded separately. Earlier release blockers remain open; no commit/push/main merge.

## MP-only recharge and special peer tuning

- User-approved MP-only model is implemented in the working tree: start empty, linear combat-time recharge, spend the full bar, no second meter/cost/cooldown state or hit charging. Pause, replay, duplicate queued casts and legacy frozen-v2 saves have regressions.
- All 15 specials calibrated by peer family. Shepherd now heals35% every16s plus movement, versus25% every20s before; its beam is50% larger and lasts twice as long. Waves trade band width against damage; buffs trade offense/frequency against protection; targeted and field attacks have explicit burst/coverage/delay trade-offs.
- Parent check:372 tests and build pass. Independent spec/quality reviews approved the MP mechanics and diagnostics after fixing MP color invalidation and missing duel time in reports. Final numeric calibration is recorded in the exact report definitions.
- Reproducible final evidence: `docs/qa/mp-special-balance.md` and four `special-balance-*.json` reports:2,216 executed runs, all15 heroes, paired sides, neutral-line normalized and native profiles, zero unfinished. Peer time-limit transitions increased54->69; this is disclosed, not a universal campaign-balance signoff. Shepherd normalized healer-peer results7/48->23/48.
- Live existing-server QA: real Shepherd selection/preparation/battle, MP pause freeze/full readiness/cast/refill and extended FX passed; QA storage restored. Only the main repo dev server is left running. No new art generation, dependencies, commits, pushes or main merge.
- Earlier release issues (depleted-company recovery integration, sandbox teardown, semantic corrupt-save recovery) remain separate work; this pass does not close the draft PR's release gates.

## MVP2 implementation (branch `mvp2`)

Contract/queue: `docs/mvp2.md`. MVP1 sandbox remains available.

- Written and committed the run/progression contract and validated finite-run tuning JSON.
- Implemented a serialized resumable art generator with dependency ordering and pending-review records.
- Removed floating battlefield flags and centroid decorations; HUD squad selection, tint and selection rings remain.
- Parent gate: 141 tests pass and production build passes. New flags regression tests observed red before removal.
- Initial three Hermes workers failed before writing code due to Anthropic HTTP 429; no implementation was lost.
  Recovery used authenticated Codex CLI in the same isolated worktrees (content, art specs, pure progression).
- Q1/Q2/Q3 merged into `mvp2` (gates green: 172 tests at merge); independent spec review PASS, quality review APPROVED (follow-ups: art-spec drift test added; progression keeps its own chain check by design).
- Q4 sim: per-troop `statMult`, hero `general` override, stage-3 troops keep troop stats (no longer overwritten by
  the same-species general profile), `STAGE3_STAT_MULT` 1.6.
- Q5 run engine `src/run/*`: seeded encounters/recruits, frozen battles, idempotent results, versioned storage with
  semantic validation; real-sim integration test.
- Q6 campaign UI `src/ui/run/*` is the default mode (sandbox via link). Browser-verified: new run -> encounter ->
  deploy -> battle -> reload mid-battle resumes the same frozen battle -> victory -> rewards -> recruit -> next select.
  Fixed: duplicate recruit offers.
- Q8 art: `tools/art/production.ts` running serially (Codex); contact sheets via `tools/art/contact.py`; isolated
  vision reviewers judge each batch. Picks are provisional until reviewed.
- D21 disposition rework + D22 wounded recovery: see DECISIONS.md. Campaign (30 runs, default Mixed/Mixed/Guard):
  40% won, 6.5 avg victories of 8. Superseded measurements below (old dispositions):
- Balance (tools/runsim.ts, 20 runs, auto-deploy, best-edge encounter): disposition dominates outcomes.
  all Mixed 1.50 mean victories / 0% won; all Fierce 5.15 / 20% won; Mixed,Mixed,Fierce,Mixed 1.80 / 0%;
  Guard,Mixed,Fierce,Mixed 0.70 / 0%. Auto-arrange now defaults to all Fierce. Open: Fierce dominance
  (disposition balance) and run recovery tuning.
- Hero retaliation: removed the fixed home leash that let ranged Imps chip a stationary hero forever. Actual attackers can be pursued across the field; aggro expires five sim seconds after they stop targeting the hero, or immediately on death. Heroes return to their original position when clear. Mirrored Imp regression tests, pursuit persistence, return/expiry, pause and determinism verified. Gate: 244 tests and production build pass.
- Paused planning: order and approach previews update immediately in squad cards and button highlights without stepping the sim. Added Direct/Far Flank/Near Flank controls (R/T/Y); orders remain Q/W/E; disposition stays locked. Queued intentions execute/log on resume and replay identically. Browser checked both keyboard and mouse changes while paused. Gate: 247 tests and production build pass. Perspective projection has not changed in this pass.
- Gate now: 194 tests, build passes (historical, before hero/special expansion).

## Mainline preparation

- Integrated local hero retaliation and pause/approach controls in `1e6cafd`; preserved provisional FX sources/runtime assets and slicer fixes in `02c1c70`.
- Browser audit: hero selection, encounters and preparation at 1280×800; battle HUD at 800×600. Confirmed fixed-width HUD overlap/clipping, small metadata and primary actions below the fold.
- `docs/mainline-readiness.md` ranks the focused UX pass, FX correctness/signoff, perspective work and release gates. No merge to `main` is authorized by this integration step.
- FX review status is explicit in `art/reviews/fx.json`; generation/technical validity is not visual approval.

## Active mainline UI/UX execution

Checklist: `docs/plans/mainline-ux.md` (all findings from the readiness audit are in scope; no automatic main merge).

- Current state: HUD, campaign and corrected FX streams are integrated. `polish-perspective` is active in an isolated worktree based on `a3127cb`; parent gates/reviews/browser integration remain authoritative. The bullets below retain chronological implementation history, not current worker status.
- Parent foundation implemented: battle drag handlers now detach on teardown, including cancel/lost-capture; destroy is idempotent. Three lifecycle regressions pass. Full repeated-battle browser verification is still pending.
- Parent foundation implemented: pure shared perspective/inverse/depth-scale/bounds module with four geometry tests. It is **not wired into battlefield/camera yet**; integrate only after the FX stream to avoid conflicting edits.
- Added Node22 GitHub CI and README. Local parent gate: **254 tests pass, production build passes**. Remote CI execution and clean-install verification are pending.
- Node22 remote CI passed for `e73fa7c`: https://github.com/4-R-C-4-N-4/dragonland/actions/runs/41489935249.
- HUD stream implementation completed and parent gate passed (255 tests on its isolated baseline); independent spec/quality reviews and live integration are pending.
- Added `tools/releaseDiagnostics.ts` (validated arguments, per-hero seed ensemble, both AIs/specials, first-hit timing, battle duration/end reasons and blocked-run reporting). Parent gate now **258 tests and build pass**. Executed baseline and 1200-wide comparison, one seed for each of 15 heroes: baseline 7/15 campaigns won, 100 battles, no timeouts; short-field 8/15, 102 battles, no timeouts. This is exploration, not a statistically stable balance claim; defaults unchanged. Durable data: `docs/qa/field-distance-baseline.json`.
- Campaign stream implementation completed and parent gate passed (261 tests on its isolated baseline). Parent browser testing caught a real sticky-Fight overflow inherited from the old full-width `.dl-start` rule; bounded CSS fix now passes button/viewport containment at 1280×800, 1024×768 and 800×600. Evidence under `/home/ivy/.hermes/cache/scratch/polish-browser/`; independent reviews and full integrated flow remain pending.
- Parent added optional `survived`/`benched` battle-summary fields to distinguish deployed survivors from recovered wounded and bench without breaking old v2 summaries. Victory/defeat regression cases pass; parent gate now **260 tests and build pass**. Campaign presentation will consume these fields during integration.
- Recovery after unhandled completion notifications: collected all worker/reviewer reports and preserved existing diffs. HUD spec review passed; quality requested bounded name truncation and avoiding per-frame layout invalidation. Campaign reviews requested metadata sizing, final-win milestone wording and the already browser-fixed sticky-Fight width. Follow-up workers are active on those exact surfaces; campaign now has the real optional survivor/bench contract available.
- FX implementation completed; parent gate on its synced worktree passed **271 tests and build**. First independent spec/quality reviews are active. No visual approval inferred from these tests.
- Parent camera/projection composition now has two additional regressions (pan/zoom/HUD-offset inverse and projected bounds inside HUD bands); parent gate **262 tests and build pass**. Live renderer/camera wiring remains pending reviewed HUD/FX integration.
- Campaign corrections passed independent spec review and quality re-review with no remaining findings, then merged as `ecc1de8` into `mvp2`. Parent combined gate: **283 tests and build pass**. Integrated final browser flow remains under the release checklist, not inferred from mocked DOM tests.
- HUD quality re-review approved the corrected diff with no findings; merged as `0c10d49`. Parent integrated its dynamic band reservation into camera fit, HUD pointer/wheel exclusion and resize handling. Actual browser inspection at 1280×800, 1024×768 and 800×600 confirms visible controls, keyboard/mouse paused intent updates and honest mixed-selection highlights. Evidence: `/home/ivy/.hermes/cache/scratch/polish-browser/integrated-hud-*.png`. Combined gate: **294 tests and build pass**.
- FX corrections passed both independent re-reviews with no remaining findings (`fx-fixed-{spec,quality}-review.txt`), merged as `c16345e`. Parent processed all 15 picks using shared trim into runtime assets (`a3127cb`); raw picks unchanged. Parent gate: **318 tests and build pass**. Source contact review is separate from still-pending in-game playback signoff.
- The broader diagnostic ensemble exposed illegal singleton auto-arrange squads after attrition. Added red→green planner regressions and explicit blocked-deployment reporting, fixed in `f2fac7a`; parent gate **322 tests/build pass**. Independent spec and quality reviews both approved; reviewer reported additional property-case checks. A clean archived checkout also passed npm-ci, 322 tests and build.
- Final seeded diagnostic evidence: `docs/qa/release-diagnostics.{json,md}` — four variants, all 15 heroes, **90 campaigns / 588 completed battles**, both sides casting specials, zero blocked deployments after the planner fix. Compared 1600 versus 1400 width on seeds 701–702, plus whole-army far/near variants on seed 701. Retained 1600 simulation width deliberately: shorter travel changes outcomes/planning time, while perspective remains a presentation-only change. The near-only bot performs poorly; no claim of route/hero balance certification.
- Perspective implementation and aura deduplication passed the parent's isolated **335-test/build** gate. Parent inspected the compact projected battlefield and all15 actual game-scale special captures; each first cast used real assets, lethal snapshots/pause/wave advancement/cleanup were checked, and exact diff-bound provisional verdicts are committed in `art/reviews/fx.json`. Dense peaks remain an explicit art limitation.
- Perspective spec review passed. Quality review identified stale/general-directed route previews when Mixed has not acquired a target or queues Advance from Hold. A bounded correction is active on the same worktree: reuse canonical read-only targeting for queued intent and refresh active endpoints without extending the 1.5s guide lifetime. Simulation parity and affected reviews are required before merge.
- Production campaign UI smoke passed eight scenarios using validated snapshots from real seed701 simulations: invalid/zero composition and auto-arrange, survivors/wounded/permanent losses/promotions, recruitment, milestone selection, final win, defeat, corrupt and incompatible save recovery. Original test-origin save restored; no recorded errors.
- A continuous real production browser run also passed hero choice → seeded encounter →59 deployed/1 benched → Fight → identical frozen-battle reload → actual victory → recruits → next encounter. Result:45 deployed survivors,7 wounded recoverees,7 permanent losses,1 benched; roster65 after recruits; Beast unlocked. No recorded errors and the battle root was removed after results. See `docs/qa/browser-smoke.md`. This is the pre-projection production build; rerun the combined final build after perspective integration.
- The bounded route correction now passes the parent's isolated **344-test/build** gate. It reuses canonical read-only acquisition with queued intent and refreshes active guide endpoints without resetting the original 1.5s lifetime. Parent compared full first-battle end states for all15 heroes/seed701 against the baseline: hashes, ticks, results, generals, targets, cooldowns, effects and logs are exactly equal. Affected spec/quality re-reviews are active; not merged yet.
- Parent inspected corrected route/framing at800×600,1024×768 and1280×800, including paused keyboard planning, live resize and mouse approach changes. Actual startBattleView teardown passed3 successive cycles during real Dragon waves/Holy Rally and an active drag: each removed all9 tracked new global input/resize handlers, canceled the game-frame callback, detached canvas and produced no subsequent FX/finish callbacks or errors. Evidence: `docs/qa/perspective-verification.json`.
- Opened and read-back verified draft PR #2 (`mvp2` → `main`): https://github.com/4-R-C-4-N-4/dragonland/pull/2. Closed/read-back verified the stale MVP1 PR #1 with an explicit supersession comment; preserved its branch. Final integrated production smoke/current-head CI, final integration review and ready-for-review transition remain pending. No mainline merge is authorized.

## Art handoff

- All 14 MVP unit/general IDs have raw candidates; picks and processed sprites are provisional.
- Raw full sheets and walk strips live in `art/raw/` (Git LFS), with YAML direction in `art/units/`
  and `art/style.yaml`. Generated game assets live in `assets/sprites/`.
- Targeted six-frame walks are selected for Soldier, Archer, Dog, Rogue, Paladin, Dragon and Wolf.
  Rogue also has a revised full sheet with explicit knife grips; Wolf has a leaner quadrupedal
  redesign. Other units retain four-frame full-sheet walks.
- Fixed false invalid-grid failures from dilation bridging adjacent animation rows; added regression
  coverage. Custom strip choreography replaces conflicting generic walk instructions.
- Art remains a first pass: repeated gait poses, weapon/limb clarity and residual jitter may need
  hand cleanup. This is not a final animation-quality signoff. See `docs/art-pipeline.md` for the
  non-destructive hand-edit/reprocess workflow.


| # | Milestone | State | Evidence / notes |
| --- | --- | --- | --- |
| 0 | Scaffold, data JSON + zod schemas, sim contract | verified | |
| 1 | Sim sandbox + headless runner | verified, 1 criterion open | §9.3 tests pass; `npm run sim`, `--matrix`, `--set`, `tools/trace.ts`, `tools/sweep.ts`. Human beats Beast in the mirror **100%** (spec wants "not 100%") — see DECISIONS D19 |
| 2 | Battle render | verified in Chromium (SwiftShader) | placeholder shapes, squad banners + markers, camera, HUD, interpolation. 60 fps NOT verified: test browser is software-GL (~38 fps); sim costs ~0.27 ms/tick |
| 3 | Army builder + persistence | verified in Chromium | 4x25 army via auto-fill in < 30 s of clicks; validation inline |
| 4 | Controls | verified in Chromium | Space, 1-4, A, Q/W/E, S, F (speed), backtick; HUD buttons |
| 5 | Duel + enemy AI + full loop | verified in Chromium | Builder -> commit -> response -> battle -> result -> builder; 77 dead removed from roster (160 -> 83); builder reopens the used loadout sanitized |
| 6 | Art pass hooks | verified | dropping `assets/sprites/dog.{png,json}` replaced Dog placeholders with no code change (test sheet in `assets/sprites-test/`) |
| 7 | Tuning support | verified | debug constants panel (applies next battle), reset roster, headless matrix/overrides |

## Browser playtest checkpoint — round 10

- Source checkpoint: `d25d193`; scratch Playwright evidence is under
  `/home/ivy/.hermes/cache/scratch/pw/s1`, `s2`, and `s3` (not committed).
- Eagle completed a winning war on turn 28; Devil completed one on turn 17.
  Each log contains six completed tactical battles and a terminal `OVER won`.
- Paladin did not finish: its log ends at turn 67, repeatedly resting at
  Eastgate with 100 troops against a recorded muster of 134. The scripted
  player uses an uncapped muster-based rest threshold; this is not evidence
  of an unwinnable campaign or a successful third run. The outer shell's
  successful exit also does not establish completion of every child run.
- The build and browser launches were started concurrently, so these runs
  do not conclusively verify the new weekly rival reformation rule in the
  browser. Its three focused unit tests pass; final-head browser validation
  remains open. Future batches must finish building before launching players.
- Fresh final-head gate: 763 tests across 97 files, typecheck, production
  build and whitespace checks pass. The existing large-bundle warning remains.
- The random-seed release was pushed previously; `d25d193` is still local at
  this checkpoint. Do not describe the rival change as published.

## Open

- D19 class-counter decisiveness at 100 v 100 (design call).
- Real-GPU fps check on a mid-range laptop.
- Paladin/Dragon duel balance (D1) unmeasured in isolation; duels are now rare (~9% across the AI matrix).
- The AI-loadout matrix is lopsided (several 100/0 pairings); loadouts are hand-made placeholders.
