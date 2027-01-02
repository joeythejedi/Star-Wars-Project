import { createImpactEffects } from '../combat/impact-effects.js';
import { createBactaDrop } from '../modes/arena/arena-bacta.js';
import { mapPreview } from '../ui/map-previews.js';
import { cinematicRenderer } from '../world/environment/cinematic-renderer.js';
import { heroAliases } from '../ui/hero-aliases.js';
import { sideChallengeTypes } from '../story/field-challenge-content.js';
import { createGroundLightning } from '../combat/ground/ground-lightning.js';
import {
  strideScale,
  hasContinuousPrimary,
  primaryChannelActive,
  secondJumpPresentation,
} from '../characters/runtime/hero-runtime.js';
import { battleMaps, isArenaOnlyMap } from '../world/catalog/battle-map-catalog.js';
import { animateExpansionWorld } from '../world/locations/expansion-world.js';
import {
  bladeDuelChance,
  createBladeDuel,
  bladeDuelEligible,
  bladeDuelAction,
  stepBladeDuel,
  bladeDuelDamage,
} from '../combat/blade-duel-rules.js';
import { createBladeDuelPresentation } from '../combat/blade-duel-presentation.js';
import { createBladeDuelUI } from '../ui/blade-duel-ui.js';
import { baseEnemyCombat } from '../combat/base-enemy-rules.js';
import { chooseArenaArrival } from '../modes/arena/arena-arrivals.js';
import {
  arenaRosters,
  arenaHeroFamily,
  arenaPerkAllowed,
} from '../modes/arena/arena-shared-content.js';
import { jetpackFlight } from '../characters/runtime/jetpack-flight.js';
import { createLightningStream, poseLightningChannel } from '../combat/lightning-stream.js';
import { interruptEraEnemy, poseEraEnemy, eraShieldBlocks } from '../combat/enemies/era-enemies.js';
import { leavingEscortOverlap } from '../combat/escort-movement.js';
import { storyModeContext, completeStoryMode } from '../story/story-mode-bridge.js';
import { createStoryField } from '../story/story-field.js';
import { createStoryFieldWorld } from '../world/interactions/story-field-world.js';
import { createSniperScope } from '../ui/sniper-scope.js';
import { resultScore } from '../audio/score-state.js';
import {
  arenaContains,
  clampArenaPosition,
  clampArenaCamera,
  arenaMaps,
  arenaWorlds,
} from '../modes/arena/arena-content.js';
import { arenaKaijuHealth } from '../modes/arena/arena-kaiju-rules.js';
import { poseJumpFlip } from '../input/jump-flip.js';
import { storyTrailContract } from '../story/story-trails.js';
import { createStoryTrailMission } from '../story/story-trail-mission.js';
import { wreckingCorridorClear } from '../combat/wrecking-charge.js';
import { createBreachingYard } from '../combat/breaching-yard.js';
import { huntById, huntMission, huntCombatDifficulty } from '../modes/trails/hunt-content.js';
import {
  huntLaunch,
  inspectHuntClue,
  enterHuntLair,
  huntLairURL,
} from '../modes/trails/hunt-records.js';
import { createHuntSigns } from '../modes/trails/hunt-signs.js';
import { createPrecisionEncounter } from '../combat/precision-encounter.js';
import { createAerialRescue } from '../combat/aerial-rescue.js';
import { createInvestigationPanel } from '../story/investigation-records.js';
import { createTacticalScan } from '../combat/tactical-scan.js';
import { createMapSideRoutes } from '../world/layouts/map-side-routes.js';
import { createSpecialistMissions } from '../story/specialist-missions.js';
import { createCameraFade } from '../ui/camera-fade.js';
import { createMeleeContact, meleeContactPoint } from '../combat/melee-contact.js';
import {
  readArenaSuspension,
  storeArenaSuspension,
  takeArenaSuspension,
} from '../modes/arena/arena-suspend.js';
import { createCombatPractice } from '../combat/combat-practice.js';
import { practiceTargets, drills } from '../modes/training/practice-drills.js';
import { arenaModifier, arenaRecordKey } from '../modes/arena/arena-modifiers.js';
import { createArenaAttackSchedule } from '../modes/arena/survival-arena-attacks.js';
import { createOffscreenThreats } from '../combat/offscreen-threats.js';
import {
  capBossPowerDamage,
  whirlingDefenceMitigation,
} from '../characters/runtime/hero-balance.js';
import { createSoundCaptions } from '../audio/sound-captions.js';
import { arenaSetupURL } from '../modes/arena/arena-setup.js';
import { renderMissionBriefing } from '../ui/mission-briefing.js';
import { createBattlePause } from '../ui/heroes/battle-pause.js';
import { renderHeroLoadout } from '../ui/heroes/hero-loadout.js';
import { installGamepad, controllerMovement } from '../input/gamepad-controls.js';
import { createCommandoSquad } from '../combat/commando-squad.js';
import { spaceArenaGiants } from '../modes/arena/survival-arena-spacing.js';
import { dressBadBatchMember } from '../characters/definitions/bad-batch-members.js';
import { animateSurvivalArenaWorld } from '../modes/arena/survival-arena-world.js';
import { createSurvivalArena } from '../modes/arena/survival-arena-director.js';
import {
  createArenaGiant,
  prepareArenaGiant,
  warmGiantGraphics,
} from '../modes/arena/survival-arena-giant.js';
import { kaijus } from '../modes/kaiju/kaiju-content.js';
import { updatePauseSettings } from '../ui/pause-settings.js';
import { animateCharacterFace } from '../characters/models/character-face.js';
import { missionVoiceContext } from '../audio/voice-mission-context.js';
import { createWorldFoley } from '../audio/world-foley.js';
import { createCharacterAudio } from '../audio/character-audio.js';
import { createRecoveryHUD, passiveRecoveryVisual } from '../ui/recovery-feedback.js';
import { CombatAudio } from '../audio/combat-audio.js';
import {
  syncAbilityFeedback,
  placeAbilityVisual,
  recordAbilityOutcome,
  followMarkedAbility,
} from '../characters/abilities/hero-ability-feedback.js';
import { heroControlHints } from '../characters/runtime/hero-control-hints.js';
import {
  hasGuardSaber,
  canSaberGuard,
  canReflectProjectile,
  withinSaberGuard,
} from '../characters/runtime/hero-guard.js';
import { shipReturnURL } from '../ui/ship-return.js';
import { createHeroAbilityVisuals } from '../characters/effects/hero-ability-visuals.js';
import { heroAbilitySpecs } from '../characters/definitions/hero-powers.js';
import { createVoiceAudio } from '../audio/voice-audio.js';
import { createSceneVoices } from '../audio/voice-scene.js';
import {
  poseCharacterDefeat,
  fadeDefeatedCharacter,
} from '../characters/animation/character-defeat-motion.js';
import { characterAbilityGesture } from '../characters/animation/character-presentation.js';
import { finishCombatMotion } from '../combat/combat-motion.js';
import { createStoryMedicalPacks } from '../story/story-medical-packs.js';
import {
  passiveHealing,
  regenerationDelay,
  passiveRecoveryState,
} from '../characters/runtime/hero-recovery.js';
import {
  hasFloatJump,
  jumpLimit,
  jumpSpeed,
  fallingSpeed,
} from '../characters/runtime/hero-traversal.js';
import { setVizslaWeapon } from '../characters/runtime/vizsla-weapons.js';
import { createStillnessTracker, findUnstuckPosition } from '../input/player-unstuck.js';
import { createBossArena } from '../modes/boss-battle/boss-battle-arena.js';
import { createCodyRocket, stepCodyRocket } from '../combat/cody-rocket.js';
import {
  bossDifficulties,
  getBossDifficulty,
} from '../modes/boss-battle/boss-battle-difficulty.js';
import { isSaberHero } from '../modes/boss-battle/boss-battle-rules.js';
import {
  poseCharacterDance,
  clearCharacterDance,
  performanceDurations,
} from '../characters/animation/character-dances.js';
import {
  dressDuelArena,
  duelThrow,
  duelWindup,
  stepDuelWindup,
} from '../modes/boss-battle/boss-battle-presentation.js';
import {
  readBossBattle,
  bossMission,
  createBossMatch,
  bossRecordKey,
  updateBossRecord,
  bossBattleURL,
} from '../modes/boss-battle/boss-battle-rules.js';
import { prepareDuel, stepDuel, findDuelSpawn } from '../modes/boss-battle/boss-battle-ai.js';
import { createCloneWarsAbilities } from '../characters/abilities/clone-wars-abilities.js';
import { holdPrompt } from '../ui/interaction-prompt.js';
import { recordBattleSquadLoss } from '../story/battle-checkpoint-store.js';
import { assertPlayerSession } from '../story/player-saves.js';
import { keepGameHostAwake } from './game-host.js';
keepGameHostAwake();
import { createMissionHUD } from '../ui/mission-hud.js';
import { createObjectiveBeacon, nextRequiredTarget } from '../ui/objective-beacon.js';
import { createSquadRescueHUD, squadRescueEntries } from '../ui/squad-rescue-hud.js';
import { createEncounterHealthHUD, encounterHealthEntries } from '../combat/encounter-health.js';
import {
  fleetBonuses,
  changeFleetDifficulty,
  canRetryFleetMission,
  retryFleetMission,
  sideFor,
  fleetMissionContext,
  loadFleet,
  settleFleetMission,
  recordCharacterReturn,
} from '../story/fleet-state.js';
import { updateObjectiveSignals } from '../ui/objective-signals.js';
import { createMissionMoments } from '../ui/mission-moments.js';
import { createMissionArrival } from '../ui/mission-arrival.js';
import { createSquadOperation, squadOperations } from '../story/squad-operations.js';
import { createMissionEnding } from '../ui/mission-ending.js';
import { createBattlefieldAftermath } from '../combat/battlefield-aftermath.js';
import { equipEnemyReadability, updateEnemyReadability } from '../combat/enemy-readability.js';
import { findCheckpointLanding, checkpointPolicy } from '../story/battle-checkpoint-safety.js';
import { reactToDamage } from '../combat/enemy-reactions.js';
import {
  createBattleTargeting,
  constrainCamera,
  cameraCollisionRadius,
} from '../combat/battle-targeting.js';
import { createBattleCoordination } from '../combat/battle-coordination.js';
import { createDeploymentTransports } from '../world/environment/deployment-transports.js';
import { createBattleDirection } from '../ui/battle-direction.js';
import { createSaberCombat } from '../combat/saber-combat.js';
import { updateCharacterSkin } from '../characters/models/character-skin.js';
import { stepAnimationFeedback } from '../characters/animation/character-motion.js';
import { createFoundryMission } from '../story/foundry-mission.js';
import { projectWaypoint } from '../ui/battle-waypoints.js';
import { createGroundCamera } from '../input/ground-camera.js';
import { createBattleControls } from '../input/battle-controls.js';
import { readBattlePreferences, saveBattlePreferences } from '../ui/battle-preferences.js';
import { renderBattleDebrief } from '../ui/battle-debrief.js';
import {
  readBattleCheckpoint,
  writeBattleCheckpoint,
  clearBattleCheckpoint,
} from '../story/battle-checkpoint-store.js';
import { actorIntersection } from '../combat/battle-accuracy.js';
import { createBattleObjectives } from '../ui/battle-objectives.js';
import { createBattleAtmosphere } from '../ui/battle-atmosphere.js';
import { triageTarget, applyAllyTriage } from '../combat/field-triage.js';
import {
  frontlineById,
  frontlineRules,
  frontlineOperations,
} from '../modes/frontline/frontline-content.js';
import { frontlineLaunch, saveFrontline } from '../modes/frontline/frontline-records.js';
import { createFrontlineField } from '../modes/frontline/frontline-world.js';
import { createFrontlineBattle } from '../modes/frontline/frontline-battle.js';
import { pressureRegrowth } from '../combat/gen-dai-regrowth.js';
import { createEngineeringProbeVisuals } from '../characters/effects/engineering-probe-visuals.js';
import { createEngineeringYard } from '../story/engineering-yard.js';
import { createFieldHospital } from '../story/field-hospital.js';
import { createHunterTracking } from '../modes/trails/hunter-tracking.js';
import { createReinforcements } from '../combat/frontlines-reinforcements.js';
import { createFrontierBattlefield } from '../combat/enemies/frontier-battlefield.js';
import { bossTactics } from '../combat/frontlines-bosses.js';
import { createSquad } from '../combat/frontlines-squad.js';
import { createEnemyTactics } from '../combat/frontlines-tactics.js';
import { animateLocomotion, applyCombatPose } from '../combat/frontlines-motion.js';
import { createSortie } from '../story/frontlines-sortie.js';
import {
  createTutorial,
  tutorialLesson,
  tutorialIndex,
  tutorialLessons,
  tutorialURL,
} from '../modes/training/frontlines-tutorial.js';
import { createCombatPresentation } from '../combat/combat-presentation.js';
import { createFieldChallenges } from '../story/field-challenges.js';
import { createAmbientLife } from '../world/life/frontlines-life.js';
import { heroChapters, getMission } from '../story/campaign.js';
import { loadChronicle } from '../story/save-store.js';
import { campaignURL } from '../story/frontlines-campaign.js';
import { overlapsBody } from '../world/geometry/frontlines-collision.js';
import { mapFeatures, featureHelp } from '../world/layouts/map-features.js';
import { stepEnemyVariant, variantAttack, enemyVariants } from '../combat/frontlines-variants.js';
import { createWorldFeatures } from '../world/environment/frontlines-features.js';
import { createTacticalMap } from '../ui/frontlines-map.js';
import { layout } from '../ui/frontlines-layout.js';
import { battleDifficulties, getBattleDifficulty } from '../combat/frontlines-difficulty.js';
import {
  isStoryRequest,
  isFreeplayRequest,
  storyChapter,
  storyDeployment,
  loadStory,
  beginStory,
  changeStoryDifficulty,
  finishStory,
} from '../story/frontlines-campaign.js';
import { createHazards } from '../world/environment/frontlines-hazards.js';
import { heroes } from '../characters/definitions/hero-catalog.js';
import { createNavigator } from '../world/geometry/frontlines-terrain.js';
import {
  planets,
  currentPlanet,
  operation,
  enemyNames,
} from '../world/catalog/frontlines-content.js';
import { THREE, createWorld, material, mesh } from '../world/locations/geonosis-world.js';
import { createActor, animateActor } from '../characters/models/shared-character-actors.js';

const $ = (id) => document.getElementById(id);
const canvas = $('battlefield');
const sniperScope = createSniperScope();
let scopedView = false;
addEventListener('pagehide', () => sniperScope.dispose(), { once: true });
const shipParams = new URLSearchParams(location.search);
const requestedFrontline = shipParams.has('frontline');
let frontlineRun = null;
try {
  if (requestedFrontline) frontlineRun = frontlineLaunch(shipParams, localStorage);
} catch {}
const frontlineError = requestedFrontline && !frontlineRun;
let frontlineStoryContext = null;
try {
  if (frontlineRun)
    frontlineStoryContext = storyModeContext('frontline', frontlineRun, localStorage);
} catch {}
const frontlineBoardURL = () =>
  `hub.html?${frontlineStoryContext ? 'panel=briefing&' : 'panel=frontline&'}side=${frontlineRun?.config.hub || 'light'}&return=1`;
const frontlineMission = () => ({
  mode: 'elimination',
  title: 'Frontline Assault',
  label: 'Push the front',
  verb: 'Secure sectors',
  count: 0,
  foes:
    sideFor(frontlineRun.config.hero) === 'light'
      ? ['droid', 'heavy', 'commando']
      : ['clone-trooper', 'clone-heavy', 'clone-marksman'],
  waves: 0,
  deadline: 0,
  seconds: 0,
  enemyFaction: sideFor(frontlineRun.config.hero) === 'light' ? 'separatist' : 'republic',
});
const requestedHunt = shipParams.has('hunt');
let huntRun = null;
try {
  if (requestedHunt) huntRun = null;
} catch {}
const huntContract = huntRun ? huntById(huntRun.config.contract) : null;
const storyTrailProfile = ['hunt', 'frontline', 'arena', 'practice', 'bossBattle', 'lesson'].some(
  (key) => shipParams.has(key)
)
  ? null
  : storyTrailContract(storyChapter?.id);
const huntError =
  requestedHunt &&
  (!huntRun ||
    shipParams.has('frontline') ||
    shipParams.has('arena') ||
    shipParams.has('practice') ||
    shipParams.has('expedition') ||
    shipParams.has('fleet') ||
    shipParams.has('lesson') ||
    shipParams.has('bossBattle') ||
    shipParams.has('chapter') ||
    shipParams.has('practiceChapter') ||
    shipParams.has('tutorial'));
const huntBoardURL = () => `hub.html?side=${huntRun?.config.hub || 'light'}&panel=hunt&return=1`;
const hubSide =
  frontlineRun?.config.hub ||
  huntRun?.config.hub ||
  (['light', 'dark'].includes(shipParams.get('hub')) ? shipParams.get('hub') : null);
const bossBattle = readBossBattle(shipParams);
const practiceMode = shipParams.get('practice') === '1';
const modelLab = practiceMode && shipParams.get('modelLab') === '1';
const labRivals = ['obiwan', 'mace'];
const artManifest = modelLab
  ? {
      version: 1,
      characters: Object.fromEntries(
        ['anakin', ...labRivals].map((id) => [
          id,
          {
            file: 'assets/models/lab-' + id + '.glb',
            scale: 1.22,
          },
        ])
      ),
    }
  : undefined;
const drillId = modelLab ? 'free' : shipParams.get('drill');
const practiceDrill = Object.hasOwn(drills, drillId) ? drillId : 'free';
const practiceLive =
  modelLab || practiceDrill === 'guard' || shipParams.get('practiceLive') === '1';
const practiceTarget = Object.hasOwn(practiceTargets, shipParams.get('practiceTarget'))
  ? shipParams.get('practiceTarget')
  : 'droid';
const arenaMode = shipParams.get('arena') === '1' || practiceMode;
// Historical expedition links now start ordinary endless Arena.
const arenaExpedition = false;
const arenaEncounter = arenaModifier(arenaExpedition ? 'standard' : shipParams.get('modifier'));
if (arenaMode) document.body.classList.add('arena-mode');
const arenaMission = () => ({
  mode: 'elimination',
  arena: true,
  title: 'Arena',
  label: 'Survive the wave',
  verb: 'Survive',
  foes: ['droid'],
  count: 0,
  waves: 0,
  deadline: 0,
  seconds: 0,
});
const shipBonuses =
  bossBattle || arenaMode || requestedHunt || requestedFrontline
    ? { health: 1, damage: 1, cooldown: 1 }
    : fleetBonuses();
if (bossBattle) document.body.classList.add('boss-battle');
const fleetDeployment = requestedHunt || requestedFrontline ? null : fleetMissionContext();
$('hero-roster').innerHTML = Object.entries(heroes)
  .filter(([id]) => !bossBattle || id === bossBattle.hero)
  .map(
    ([id, hero]) =>
      `<button data-hero="${id}" class="hero" aria-pressed="false"><img src="${hero.portrait}" alt="${hero.name}"><span><strong>${hero.name}</strong><small>${hero.era || hero.style}</small></span></button>`
  )
  .join('');
$('roster-intro').textContent =
  `${Object.keys(heroes).length} heroes. ${planets.length} worlds. Choose a story era or simulator operation.`;
const menuPlanets = arenaMode
  ? arenaMaps.map(([id]) => [...planets, ...arenaWorlds].find((p) => p.id === id))
  : bossBattle
    ? battleMaps
    : planets;
$('planet-select').innerHTML = menuPlanets
  .map(
    (p) =>
      `<option value="${p.id}" ${p.id === currentPlanet.id ? 'selected' : ''}>${p.name}</option>`
  )
  .join('');
$('planet-select').onchange = () => {
  const query = new URLSearchParams({
    planet: $('planet-select').value,
    hero: document.querySelector('[data-hero].selected')?.dataset.hero || 'anakin',
    ...(arenaMode
      ? { arena: '1', combatDifficulty: shipParams.get('combatDifficulty') || 'medium' }
      : {}),
  });
  location.href = 'geonosis.html?' + query;
};
function setMapSelectionName() {
  const selected = menuPlanets.find((p) => p.id === $('planet-select').value);
  $('map-selection-name').textContent = selected?.name || 'Choose a map';
}
setMapSelectionName();
$('map-selection-name').onclick = () => {
  const opening = $('map-search-panel').hidden;
  $('map-search-panel').hidden = !opening;
  $('map-selection-name').setAttribute('aria-expanded', String(opening));
  if (opening) {
    $('map-search').value = '';
    renderMapResults('');
    $('map-search').focus();
  }
};
function renderMapResults(query) {
  const needle = query.trim().toLowerCase();
  const matches = menuPlanets.filter((p) => `${p.name} ${p.id}`.toLowerCase().includes(needle));
  $('map-results').replaceChildren();
  for (const map of matches) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'selection-result';
    button.append(mapPreview(arenaMode ? 'arena' : 'world', map.id, ''), map.name);
    button.onclick = () => {
      $('planet-select').value = map.id;
      $('map-search-panel').hidden = true;
      $('map-selection-name').setAttribute('aria-expanded', 'false');
      setMapSelectionName();
      $('planet-select').dispatchEvent(new Event('change', { bubbles: true }));
    };
    $('map-results').append(button);
  }
  if (!matches.length) {
    const empty = document.createElement('p');
    empty.className = 'selection-empty';
    empty.textContent = 'No matching maps.';
    $('map-results').append(empty);
  }
}
$('map-search').oninput = () => renderMapResults($('map-search').value);
function setCharacterSelectionName() {
  const selected = document.querySelector('[data-hero].selected');
  const profile = selected ? heroes[selected.dataset.hero] : null;
  $('character-selection-name').textContent = profile?.name || 'Choose a character';
}
setCharacterSelectionName();
$('character-selection-name').onclick = () => {
  const opening = $('character-search-panel').hidden;
  $('character-search-panel').hidden = !opening;
  $('character-selection-name').setAttribute('aria-expanded', String(opening));
  if (opening) {
    $('character-search').value = '';
    filterCharacterResults('');
    $('character-search').focus();
  }
};
function filterCharacterResults(query) {
  const needle = query.trim().toLowerCase();
  $('hero-roster')
    .querySelectorAll('[data-hero]')
    .forEach((button) => {
      const profile = heroes[button.dataset.hero];
      button.hidden =
        !`${profile.name} ${heroAliases(button.dataset.hero)} ${profile.era || ''} ${profile.style || ''}`
          .toLowerCase()
          .includes(needle);
    });
}
$('character-search').oninput = () => filterCharacterResults($('character-search').value);
$('hero-roster').addEventListener('click', (event) => {
  const button = event.target.closest('[data-hero]');
  if (!button) return;
  $('character-search-panel').hidden = true;
  $('character-selection-name').setAttribute('aria-expanded', 'false');
  $('character-selection-name').textContent =
    heroes[button.dataset.hero]?.name || 'Choose a character';
});
$('theatre-name').textContent = `${currentPlanet.name.toUpperCase()} / ${layout.name}`;
$('theatre-eyebrow').textContent =
  `${storyChapter?.era || 'OPERATIONS'} / ${currentPlanet.name.toUpperCase()}`;
const landmarkGuide = document.getElementById('landmark-guide');
if (landmarkGuide)
  landmarkGuide.innerHTML =
    '<summary>Map landmarks · two tactical opportunities</summary>' +
    (mapFeatures[currentPlanet.id]?.features || [])
      .map(([type, name]) => `<p><strong>${name}</strong> — ${featureHelp[type]}</p>`)
      .join('');
$('live-planet').textContent = `${currentPlanet.name.toUpperCase()} / LIVE OPERATION`;

let storyState = null,
  storyError = '';
if (isStoryRequest && !requestedHunt && !requestedFrontline) {
  try {
    storyState = loadStory();
    if (!storyState.available)
      storyError =
        'This chapter is locked, already cleared, or not a 3D route. Return to the story campaign.';
  } catch (error) {
    storyError = error.message;
  }
}
if (isStoryRequest || isFreeplayRequest) {
  document.body.classList.add('story-deployment');
  $('planet-select').disabled = true;
  $('roster-intro').textContent = storyChapter
    ? `${storyChapter.era} · STORY CHAPTER`
    : 'STORY DEPLOYMENT UNAVAILABLE';
  $('choose').textContent = isFreeplayRequest ? 'Freeplay library' : 'Return to story';
  if (isFreeplayRequest)
    $('roster-intro').textContent =
      fleetDeployment?.pending.mode === 'story'
        ? 'FLEET STORY / CONNECTED CAMPAIGN'
        : 'FREEPLAY / CAMPAIGN UNCHANGED';
}
let world;
try {
  world = createWorld(canvas);
} catch (error) {
  $('error').hidden = false;
  $('briefing').hidden = true;
  console.error(error);
}
try {
  if (world) await boot(world);
} finally {
  document.documentElement.classList.remove('ship-deployment');
  document.querySelector('.deployment-loading')?.remove();
}

function boot({
  renderer,
  scene,
  camera,
  obstacles,
  relays,
  uplink,
  extraction,
  dust,
  terrain,
  gates,
  volcano,
}) {
  if (modelLab) {
    // Fill in skin and fabric detail against the bright hangar opening.
    const key = new THREE.DirectionalLight(0xffead5, 1.55);
    key.position.set(5, 6, 8);
    scene.add(key, new THREE.HemisphereLight(0xfff3e7, 0xaaa4bb, 1.1));
  }
  if (bossBattle) dressDuelArena(scene, currentPlanet, obstacles, layout, terrain);
  const tacticalMap = createTacticalMap($('map-canvas'), terrain, obstacles);
  const navigator = createNavigator(terrain.floorAt, blocked);
  const hazards = createHazards(scene, currentPlanet, terrain);
  const bossArena = bossBattle
    ? createBossArena(scene, currentPlanet, terrain, bossBattle.arena, {
        harm,
        damage: damageEnemy,
      })
    : null;
  const worldFeatures = createWorldFeatures(
    scene,
    arenaMode ? { ...currentPlanet, id: 'arena' } : currentPlanet,
    terrain,
    obstacles,
    gates
  );
  tacticalMap.setLandmarks(worldFeatures.features);
  const keys = new Set(),
    enemies = [],
    bolts = [],
    effects = [];
  const raycaster = new THREE.Raycaster();
  const deploymentTransports = createDeploymentTransports(
    scene,
    currentPlanet.id,
    (p) => !blocked(p.x, p.z, 5, p.y + 5)
  );
  const cinema = cinematicRenderer(renderer, 0.86);
  const preferences = readBattlePreferences();
  const battleDirection = createBattleDirection(
    camera,
    renderer,
    currentPlanet.id,
    () => preferences.reduceMotion
  );
  const controls = createBattleControls($('control-settings'), () => {
    keys.clear();
    controls.refreshHints(document.body);
  });
  $('mouse-sensitivity').value = preferences.sensitivity;
  $('invert-look').checked = preferences.invertY;
  $('reduce-camera-motion').checked = preferences.reduceMotion;
  function applyPreferences() {
    $('sensitivity-value').textContent = `${Number(preferences.sensitivity).toFixed(1)}×`;
    saveBattlePreferences(preferences);
  }
  $('mouse-sensitivity').oninput = () => {
    preferences.sensitivity = Number($('mouse-sensitivity').value);
    applyPreferences();
  };
  $('invert-look').onchange = () => {
    preferences.invertY = $('invert-look').checked;
    applyPreferences();
  };
  $('reduce-camera-motion').onchange = () => {
    preferences.reduceMotion = $('reduce-camera-motion').checked;
    applyPreferences();
  };
  $('quality').value = preferences.quality;
  function applyQuality() {
    const quality = $('quality').value;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality === 'high' ? 1.5 : quality === 'performance' ? 0.75 : 1)
    );
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = quality !== 'performance';
    scene.userData.setShadowScale(quality === 'high' ? 1 : 0.8);
    scene.traverse((object) => {
      if (object.isMesh)
        for (const surface of Array.isArray(object.material) ? object.material : [object.material])
          surface.needsUpdate = true;
    });
    preferences.quality = quality;
    applyPreferences();
  }
  $('quality').addEventListener('change', applyQuality);
  applyQuality();
  let hero =
      frontlineRun?.config.hero ||
      huntRun?.config.hero ||
      bossBattle?.hero ||
      tutorialLesson?.hero ||
      storyChapter?.hero ||
      (Object.hasOwn(heroes, new URLSearchParams(location.search).get('hero'))
        ? new URLSearchParams(location.search).get('hero')
        : 'anakin'),
    actor = createActor(hero, scene, { artManifest }),
    state = 'menu';
  let profile = heroes[hero],
    ward = 0,
    parryWindow = 0,
    parryRecovery = 0;
  let heroLevel = 0,
    maxHp = 100,
    regenDelay = 0,
    resumeProtection = 0,
    grievousDefense = 0,
    sidiousSpin = 0,
    jetTime = 0,
    evadeTime = 0,
    rocketDirection = new THREE.Vector3(),
    defenceElapsed = 0,
    musicAlert = 0;
  let storyRunActive = false,
    difficulty = getBattleDifficulty('hard'),
    combatStats = {
      shots: 0,
      hits: 0,
      damageTaken: 0,
      parries: 0,
      blasterHits: 0,
      precisionHits: 0,
    };
  const voices = createVoiceAudio({ hero, onSettings: () => pause() });
  const sceneVoices = createSceneVoices(voices);
  const combatSound = new CombatAudio();
  const characterAudio = createCharacterAudio();
  const worldFoley = createWorldFoley();
  let bladeDuel = null,
    bladeDuelOpponent = null,
    bladeDuelSerial = 0,
    bladeDuelPresented = 0,
    bladeDuelCooldown = 0;
  const bladeDuelView = createBladeDuelPresentation(scene, camera, {
    beat: (kind, point) => combatSound.play(kind, point),
  });
  const bladeDuelUI = createBladeDuelUI({
    action: (id, input) => {
      if (bladeDuel?.id === id && state === 'playing') bladeDuelAction(bladeDuel, 'player', input);
    },
    pause: () => pause(),
  });
  function cancelBladeDuel() {
    bladeDuelView.reset();
    bladeDuel = bladeDuelOpponent = null;
    bladeDuelUI.update(null, 'player');
    keys.clear();
    mouseDown = aiming = false;
  }
  function tryBladeDuel(enemy) {
    if (practiceMode) return false;
    const opponentHero = enemy.duelHero || enemyVariants[enemy.variant || enemy.kind]?.hero;
    if (
      bladeDuel ||
      bladeDuelCooldown > 0 ||
      state !== 'playing' ||
      (bossBattle && duelCountdown > 0) ||
      keys.has('KeyF') ||
      !bladeDuelEligible(hero) ||
      !bladeDuelEligible(opponentHero) ||
      enemy.dead ||
      enemy.hp <= 0 ||
      hp <= 0 ||
      jumps > 0 ||
      actor.root.position.distanceTo(enemy.root.position) > 4.2 ||
      Math.abs(actor.root.position.y - enemy.root.position.y) > 0.7 ||
      Math.random() >= bladeDuelChance ||
      !clearDamageLine(
        actor.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)),
        enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))
      )
    )
      return false;
    bladeDuelOpponent = enemy;
    bladeDuel = createBladeDuel({
      id: ++bladeDuelSerial,
      difficulty: difficulty.id,
      fighters: [
        { id: 'player', hero, name: profile.short },
        { id: 'opponent', hero: opponentHero, name: heroes[opponentHero].short, ai: true },
      ],
    });
    keys.clear();
    mouseDown = aiming = false;
    document.exitPointerLock?.();
    return true;
  }
  function updateBladeDuel(dt) {
    const duel = bladeDuel;
    if (bladeDuelPresented !== duel.id) {
      bladeDuelPresented = duel.id;
      combatPresentation.reset();
      lightningStream.update(false);
    }
    const active = state !== 'paused' && !document.hidden;
    combatSound.setActive(active);
    voices.update(0, { active: false, soundActive: false });
    characterAudio.update(0, { hero, active: false });
    for (const enemy of enemies) enemy.arenaGiant?.setActive(false);
    if (active) stepBladeDuel(duel, dt);
    bladeDuelView.update(duel, (id) => (id === 'player' ? actor : bladeDuelOpponent), dt, !active);
    bladeDuelUI.update(duel, 'player', !active);
    combatSound.setListener(camera.position, camera.getWorldDirection(new THREE.Vector3()));
    if (duel.impact && !duel.rewarded && duel.winner !== null) {
      duel.rewarded = true;
      if (duel.winner === 0)
        damageEnemy(bladeDuelOpponent, bladeDuelDamage(bladeDuelOpponent.hp), {
          duelFinisher: true,
        });
      else harm(bladeDuelDamage(hp), bladeDuelOpponent.root.position, true, false, true);
    }
    if (duel.done) {
      cancelBladeDuel();
      bladeDuelCooldown = 15;
    }
    updatePauseSettings($('pause-panel'), state === 'paused', state === 'playing');
    if (state !== 'paused') cinema.render(scene, camera, preferences.quality === 'high');
  }

  addEventListener('pagehide', () => worldFoley.dispose(), { once: true });
  addEventListener('pagehide', () => characterAudio.dispose(), { once: true });
  const enemySoundWindups = new WeakMap();
  addEventListener('pagehide', () => combatSound.dispose(), { once: true });
  const signatureVisuals = createHeroAbilityVisuals(scene);
  const recoveryHUD = createRecoveryHUD($('health'));
  const abilityFeedbackLabel = document.createElement('p');
  abilityFeedbackLabel.id = 'ability-feedback';
  abilityFeedbackLabel.setAttribute('role', 'status');
  abilityFeedbackLabel.style.cssText =
    'margin:8px 0 0;color:#b9efce;font-size:11px;line-height:1.4';
  abilityFeedbackLabel.hidden = true;
  $('ability-readout').after(abilityFeedbackLabel);
  let interactionTap = false;
  let signatureEvent = null;
  const rivalSignature = createHeroAbilityVisuals(scene);
  addEventListener('pagehide', () => rivalSignature.dispose(), { once: true });
  addEventListener('pagehide', () => signatureVisuals.dispose(), { once: true });
  let voiceObjectiveKey = null,
    musicOutcome = null;
  addEventListener('pagehide', () => voices.dispose(), { once: true });
  const battleParams = new URLSearchParams(location.search);
  let savedBattleDifficulty = '';
  try {
    savedBattleDifficulty = localStorage.getItem('outer-rim-3d-difficulty') || '';
  } catch {}
  difficulty = (bossBattle ? getBossDifficulty : getBattleDifficulty)(
    frontlineRun?.config.difficulty ||
      (huntRun ? huntCombatDifficulty[huntRun.config.difficulty] : null) ||
      battleParams.get('combatDifficulty') ||
      savedBattleDifficulty ||
      (isStoryRequest ? storyState?.progress?.difficulty : battleParams.get('difficulty')) ||
      'hard'
  );
  $('combat-difficulty').innerHTML = (bossBattle ? bossDifficulties : battleDifficulties)
    .map((d) => `<option value="${d.id}">${d.name}</option>`)
    .join('');
  $('combat-difficulty').value = difficulty.id;
  function describeDifficulty() {
    $('combat-difficulty-detail').textContent =
      `${difficulty.description}. Changes combat balance. Completed story progress is kept after defeat.`;
  }
  $('combat-difficulty').onchange = () => {
    difficulty = (bossBattle ? getBossDifficulty : getBattleDifficulty)(
      $('combat-difficulty').value
    );
    try {
      localStorage.setItem('outer-rim-3d-difficulty', difficulty.id);
    } catch {}
    describeDifficulty();
    select(hero);
    offerCheckpoint();
  };
  const pauseDifficulty = $('pause-difficulty');
  pauseDifficulty.innerHTML = $('combat-difficulty').innerHTML;
  pauseDifficulty.value = difficulty.id;
  $('pause-difficulty-label').hidden = $('pause-difficulty-note').hidden =
    !!bossBattle || !!tutorialLesson || arenaMode || !!frontlineRun;
  pauseDifficulty.onchange = () => {
    if (state !== 'paused' || bossBattle || tutorialLesson || arenaMode || frontlineRun) return;
    const next = getBattleDifficulty(pauseDifficulty.value);
    const legacy = { easy: 'story', medium: 'standard', hard: 'master', nightmare: 'nightmare' }[
      next.id
    ];
    try {
      if (isStoryRequest) changeStoryDifficulty(legacy);
      if (fleetDeployment?.pending?.mode === 'story') changeFleetDifficulty(legacy);
    } catch (error) {
      $('pause-error').textContent = error.message;
      pauseDifficulty.value = difficulty.id;
      return;
    }
    const ratio = maxHp > 0 ? hp / maxHp : 0;
    difficulty = next;
    maxHp = Math.round(
      ((profile.health || 100) + heroLevel * 8) *
        difficulty.health *
        shipBonuses.health *
        (storyDeployment?.powerFantasy && !arenaMode && !bossBattle ? 4 : 1)
    );
    hp = Math.max(0, Math.min(maxHp, maxHp * ratio));
    $('health').max = maxHp;
    $('combat-difficulty').value = difficulty.id;
    const updatedURL = new URL(location.href);
    updatedURL.searchParams.set('combatDifficulty', difficulty.id);
    history.replaceState(null, '', updatedURL);
    saveCheckpoint();
    try {
      localStorage.setItem('outer-rim-3d-difficulty', difficulty.id);
    } catch {}
    describeDifficulty();
  };
  describeDifficulty();
  const tutorialMission = () => ({
    ...operation(currentPlanet, hero),
    title: tutorialLesson.title,
    mode: 'elimination',
    label: tutorialLesson.title,
    foes: tutorialLesson.foes,
    count: tutorialLesson.foes.length,
    deadline: 0,
  });
  let mission = frontlineRun
      ? frontlineMission()
      : huntRun
        ? huntMission(huntContract)
        : arenaMode
          ? arenaMission()
          : bossBattle
            ? bossMission(bossBattle)
            : tutorialLesson
              ? tutorialMission()
              : storyDeployment
                ? { ...storyDeployment }
                : operation(currentPlanet, hero),
    jumps = 0;
  actor.flipElapsed = null;
  poseJumpFlip(actor.flipPivot, null);
  let hp = 100,
    energy = 100,
    ammo = hero === 'crosshair' ? 5 : 24,
    reload = 0,
    cooldown = 0,
    ability = 0,
    attack = 0,
    elapsed = 0;
  let sprinting = false,
    locomotionSpeed = 0,
    operationStartedAt = 0;
  let yaw = 0,
    pitch = 0.12,
    mouseDown = false,
    aiming = false,
    velocityY = 0,
    wave = 0,
    waveDelay = 0,
    uplinkHP = 100,
    commander = false,
    kills = 0,
    hitTime = 0,
    hurt = 0;
  let roarTime = 0;
  let shelterTime = 0,
    shelterPosition = null;
  let fieldPosition = null;
  let fieldWard = 0,
    powerBoost = 0,
    concealment = 0,
    lureTime = 0,
    lurePoint = null;
  let coyote = 0.12,
    jumpBuffer = 0,
    recoil = 0;
  let previous = performance.now(),
    time = 0;
  let escapeToggleUntil = 0;
  const markers = Array.from({ length: 4 }, () => {
    const element = document.createElement('div');
    element.className = 'world-marker';
    $('markers').append(element);
    return element;
  });
  function readyToExtract() {
    return tutorialLesson
      ? false
      : sortie.active
        ? sortie.phase === 'escape'
        : baseReadyToExtract();
  }
  function baseReadyToExtract() {
    return battleObjectives.complete && primaryReadyToExtract();
  }
  function primaryReadyToExtract() {
    if (fieldStory) return fieldStory.complete;
    if (foundry.enabled) return foundry.complete;
    if (mission.mode === 'elimination')
      return (
        !enemies.some((enemy) => !enemy.dead) &&
        (!reinforcements.active || reinforcements.pending === 0)
      );
    if (mission.mode === 'defence')
      return (
        (!mission.challenge || beaconChallengeComplete) &&
        (mission.duration
          ? defenceElapsed >= mission.duration
          : wave === mission.waves &&
            !enemies.some((enemy) => !enemy.dead) &&
            reinforcements.pending === 0)
      );
    return (
      relays.every((relay) => !relay.active) &&
      commander &&
      !enemies.some((enemy) => (enemy.kind === 'boss' || enemy.objectiveBoss) && !enemy.dead)
    );
  }
  let nextObjective = null;
  function updateMarkers() {
    if (arenaMode) {
      markers.forEach((m) => (m.hidden = true));
      const target = enemies
        .filter((e) => !e.dead)
        .sort(
          (a, b) =>
            a.root.position.distanceTo(actor.root.position) -
            b.root.position.distanceTo(actor.root.position)
        )[0];
      nextObjective = target
        ? {
            position: target.root.position,
            name: target.name || enemyNames[target.variant || target.kind] || 'HOSTILE',
            height: target.arenaGiant ? target.arenaGiant.state.beast.height : 3,
          }
        : null;
      return;
    }
    if (bossBattle) {
      markers.forEach((m) => (m.hidden = true));
      const opponent = enemies.find((e) => !e.dead);
      nextObjective = opponent
        ? { position: opponent.root.position, name: opponent.name, height: 3 }
        : null;
      return;
    }
    const targets = !['defence', 'elimination'].includes(mission.mode)
      ? relays
          .filter((r) => r.active && battleObjectives.available(r))
          .map((r, i) => ({
            position: r.group.position,
            name: r.name.toUpperCase(),
            height: 5.4,
          }))
      : [
          {
            position: uplink.position,
            name: storyDeployment ? mission.label.toUpperCase() : 'REPUBLIC UPLINK',
            height: 4.5,
          },
        ];
    const fieldTarget = storyTrail.target();
    if (fieldTarget) targets.splice(0, targets.length, fieldTarget);
    if (mission.mode === 'elimination') {
      targets.length = 0;
      const nearest = enemies
        .filter((e) => !e.dead)
        .sort(
          (a, b) =>
            a.root.position.distanceTo(actor.root.position) -
            b.root.position.distanceTo(actor.root.position)
        )[0];
      if (nearest)
        targets.push({ position: nearest.root.position, name: 'CLEAR THE APPROACH', height: 3 });
    }
    if (tutorialLesson?.checks.some(([key]) => key === 'interact'))
      targets.splice(0, targets.length, {
        position: relays[0].group.position,
        name: 'TRAINING TERMINAL · HOLD F',
        height: 4,
      });
    if (fieldStory) {
      const signal = fieldStory.signal();
      targets.splice(0, targets.length, {
        ...signal,
        position: new THREE.Vector3(signal.position.x, signal.position.y || 0, signal.position.z),
      });
    }
    if (frontlineBattle) targets.splice(0, targets.length, ...frontlineBattle.signals);
    if (!targets.length) {
      const boss = enemies.find(
        (e) => !e.dead && (e.objectiveBoss || e.kind === 'boss' || e.operationLeader)
      );
      if (boss)
        targets.push({ position: boss.root.position, name: 'DEFEAT THE COMMANDER', height: 3 });
    }
    const rescueTarget = tutorial.target();
    if (rescueTarget) targets.splice(0, targets.length, rescueTarget);
    const finalTarget = battleObjectives.target();
    if (finalTarget) targets.splice(0, targets.length, finalTarget);
    const foundryTarget = foundry.target();
    if (foundryTarget) targets.splice(0, targets.length, foundryTarget);
    const operationTarget = squadOperation.target(false);
    if (operationTarget) targets.splice(0, targets.length, operationTarget);
    const sortieTarget = sortie.target();
    if (sortieTarget) targets.splice(0, targets.length, sortieTarget);
    const liftTarget = targets[0] && frontier.liftFor(targets[0].position, actor.root.position);
    if (liftTarget) targets.unshift(liftTarget);
    if (!frontlineRun && readyToExtract() && !sortieTarget && !operationTarget)
      targets.splice(0, targets.length, {
        position: new THREE.Vector3(layout.exit[0], 0, layout.exit[1]),
        name: 'EXTRACTION',
        height: 7,
      });
    if (liftTarget) liftTarget.routeStep = true;
    const nearest = nextRequiredTarget(targets, actor.root.position);
    nextObjective = nearest;
    markers.forEach((element, i) => {
      const target = targets[i];
      if (!target) {
        element.hidden = true;
        return;
      }
      const position = target.position.clone().add(new THREE.Vector3(0, target.height, 0));
      const point = projectWaypoint(position, camera, innerWidth, innerHeight);
      if (Math.abs(point.x - innerWidth / 2) < 340) {
        for (const id of ['interaction-timer', 'encounter-health']) {
          const panel = document.getElementById(id);
          if (panel && !panel.hidden)
            point.y = Math.max(point.y, panel.getBoundingClientRect().bottom + 45);
        }
      }
      const height = target.position.y - actor.root.position.y;
      const floorHint =
        Math.abs(height) > 2
          ? ` · ${height > 0 ? '↑ ABOVE' : '↓ BELOW'} ${Math.round(Math.abs(height))}m`
          : '';
      element.hidden = target !== nearest;
      element.classList.toggle('edge', point.edge);
      element.classList.toggle('primary-waypoint', target === nearest);
      element.style.setProperty('--waypoint-angle', `${point.angle}rad`);
      element.style.left = `${point.x}px`;
      element.style.top = `${point.y}px`;
      element.textContent = `${target.name} · ${Math.round(actor.root.position.distanceTo(target.position))}m${floorHint}`;
      element.title = 'Follow the marker; use service lifts for objectives on upper floors.';
    });
  }
  let fieldWorld = null,
    sideRoutes = null,
    precisionEncounter = null,
    fieldHospital = null,
    engineeringYard = null,
    breachingYard = null,
    frontlineBattle = null,
    frontlineField = null;
  let markerClock = 0;
  const playerCameraFade = createCameraFade();
  addEventListener('pagehide', () => playerCameraFade.dispose(), { once: true });
  const cameraTarget = new THREE.Vector3(),
    desiredCamera = new THREE.Vector3();
  const terrainMeshes = [];
  scene.traverse((o) => {
    if (o.isMesh) terrainMeshes.push(o);
  });
  // Only static geometry is used to prevent the camera or shots crossing cover.
  const collisionMeshes = terrainMeshes.filter(
    (o) => !o.userData.noCombatCollision && !isDescendant(o, actor.root)
  );
  function visible(object) {
    for (let p = object; p; p = p.parent) if (!p.visible) return false;
    return true;
  }
  const staticMeshes = () => [
    ...collisionMeshes.filter(visible),
    ...(sortie?.meshes || []),
    ...(frontier?.meshes || []),
    ...(foundry?.meshes || []),
    ...(squadOperation?.meshes || []),
    ...(sideRoutes?.meshes || []),
    ...(precisionEncounter?.meshes || []).filter(visible),
    ...(fieldHospital?.meshes || []).filter(visible),
    ...(engineeringYard?.meshes || []).filter(visible),
    ...(breachingYard?.meshes || []).filter(visible),
    ...(fieldWorld?.meshes || []).filter(visible),
  ];
  const ambient = createAmbientLife(scene, currentPlanet, terrain, obstacles, layout, {
    wildlifeOnly: currentPlanet.frontierPack || currentPlanet.noResidents,
  });
  if (arenaMode)
    ambient.civilians.forEach((c) => {
      c.root.visible = false;
      c.collider.disabled = true;
    });
  const aftermath = createBattlefieldAftermath(scene, terrain);
  const arrivalScene = createMissionArrival(scene, camera, currentPlanet, layout, {
    camera: (target, desired) => constrainCamera(target, desired, staticMeshes(), raycaster),
  });
  const moments = createMissionMoments(camera, {
    camera: (target, desired) => constrainCamera(target, desired, staticMeshes(), raycaster),
    airborne: () => Math.abs(actor.root.position.y) > 0.2,
    clearInput() {
      keys.clear();
      mouseDown = aiming = false;
    },
    done() {
      keys.clear();
      mouseDown = aiming = false;
    },
  });
  const missionEnding = createMissionEnding(scene, camera, currentPlanet, terrain, {
    direction: (p, target) => navigator.direction(p, target),
    safe: (x, z) => !obstacles.some((o) => !o.ambient && overlapsBody(o, x, z, 0.4, 0, 2)),
    camera: (target, desired) => constrainCamera(target, desired, staticMeshes(), raycaster),
    done: () => {
      $('result').hidden = false;
    },
  });
  function clearShot(from, to) {
    const origin = from.clone().add(new THREE.Vector3(0, 1.4, 0)),
      target = to.clone().add(new THREE.Vector3(0, 1.4, 0));
    const direction = target.clone().sub(origin);
    raycaster.set(origin, direction.clone().normalize());
    raycaster.far = direction.length();
    const blocked = raycaster
      .intersectObjects(staticMeshes(), false)
      .some((h) => h.distance > 0.35);
    raycaster.far = Infinity;
    return !blocked;
  }
  function freeArrival(point) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const radius = attempt * 0.18,
        angle = attempt * 2.4,
        x = point.x + Math.cos(angle) * radius,
        z = point.z + Math.sin(angle) * radius;
      if (!blocked(x, z, 0.6) && terrain.floorAt(x, z, 0.6) !== null)
        return new THREE.Vector3(x, frontier?.heightAt(x, z) || 0, z);
    }
    return actor.root.position.clone();
  }
  function supportAt(position) {
    let floor = terrain.floorAt(position.x, position.z);
    if (floor === null) return null;
    for (const o of obstacles)
      if (
        obstacleActive(o) &&
        o.h <= position.y + 0.02 &&
        Math.abs(position.x - o.x) < o.w &&
        Math.abs(position.z - o.z) < o.d
      )
        floor = Math.max(floor, o.h);
    return floor;
  }
  const squadWheel = $('squad-wheel-3d');
  const squad = createSquad(scene, {
    key: (code) => controls.key(code),
    difficulty: () => (frontlineRun ? 'easy' : difficulty.id),
    casualty: recordSquadLoss,
    losses: () => checkpoint?.squadLosses || [],
    player: () => actor.root.position,
    heading: () => yaw,
    floor: supportAt,
    arrival: freeArrival,
    dispose: releaseActor,
    move(root, dx, dz) {
      if (root.position.y > 4) {
        const next = root.position.clone().add(new THREE.Vector3(dx, 0, dz)),
          support = supportAt(next);
        if (support === null || support < root.position.y - 1.5) return;
      }
      move(root, dx, dz);
    },
    direction: (p, t) => navigator.direction(p, t),
    clear: clearShot,
    fire(origin, target, friendly, damage) {
      const rally =
        hero === 'tarfful' && roarTime > 0 && origin.distanceTo(actor.root.position) <= 12;
      return fireBolt(origin, target, friendly, damage * (rally ? 1.35 : 1));
    },
    damage: damageEnemy,
    notice: combatNotice,
    heal(amount) {
      if (hp >= maxHp) return false;
      hp = Math.min(maxHp, hp + amount);
      return true;
    },
    canFire: () => !tutorialLesson || tutorialIndex !== 3 || tutorial.has('focus'),
  });
  const saber = createSaberCombat({
    scene,
    hero: () => hero,
    enemies: () => enemies,
    player: () => actor.root.position,
    actor: () => actor,
    notice: combatNotice,
    pulse,
    clear: clearShot,
    effect: (effect) => effects.push(effect),
  });
  const enemyTactics = createEnemyTactics(obstacles, {
    safe: (p) => !blocked(p.x, p.z, 0.6) && terrain.floorAt(p.x, p.z, 0.6) !== null,
    clear: clearShot,
    direction: (p, t) => navigator.direction(p, t),
  });
  const targeting = createBattleTargeting(camera, {
    player: () => actor.root.position,
    enemies: () => enemies,
    clear: clearShot,
    notice: combatNotice,
  });
  const coordination = createBattleCoordination({
    clear: clearShot,
    safe: (p) => !blocked(p.x, p.z, 0.7, p.y) && terrain.floorAt(p.x, p.z, 0.7) !== null,
    direction: (p, t) => navigator.direction(p, t),
  });
  function missionText(title, detail) {
    $('objective').textContent = title;
    $('status').textContent = detail;
  }
  const reinforcements = createReinforcements({
    player: () => actor.root.position,
    failureRoster: () =>
      mission.enemyFaction === 'republic'
        ? ['clone-trooper', 'clone-arc', 'clone-commando']
        : currentPlanet.foes.filter((kind) => !kind.startsWith('boss-')),
    points: () => layout.encounters,
    living: () => enemies.filter((e) => !e.dead),
    safe: (p) => !blocked(p.x, p.z, 0.7, p.y) && terrain.floorAt(p.x, p.z, 0.7) !== null,
    arrival: freeArrival,
    spawn,
    transport: deploymentTransports.arrive,
    visible: (p) => clearShot(actor.root.position, p),
    notice: combatNotice,
    warn(point, life) {
      const ring = mesh(
        new THREE.TorusGeometry(1.2, 0.05, 5, 28),
        new THREE.MeshBasicMaterial({ color: '#ffbb74', transparent: true, opacity: 0.8 }),
        scene,
        point.x,
        point.y + 0.1,
        point.z
      );
      ring.rotation.x = Math.PI / 2;
      effects.push({ mesh: ring, life, max: life, size: 1, warning: true });
      combatNotice('HOSTILE ARRIVAL · AMBER SIGNAL');
    },
  });
  const frontier = createFrontierBattlefield(
    scene,
    arenaMode ? { ...currentPlanet, id: 'arena' } : currentPlanet,
    layout,
    obstacles,
    relays,
    {
      safe: (x, z, height = 0) =>
        !blocked(x, z, 0.8, height) && terrain.floorAt(x, z, 0.8) !== null,
      player: () => actor.root.position,
      enemies: () => enemies,
      damage: damageEnemy,
      destroyed(prop) {
        aftermath.destroyed(prop);
        ambient.noise(prop.position, prop.type === 'barrel' ? 35 : 15);
      },
      fire: fireBolt,
      harm,
      pulse,
      notice: combatNotice,
      liftArrived(lift, height) {
        if (squad.order !== 'follow') return;
        const platform = frontier.platforms.find(
          (p) =>
            p.height === height && Math.hypot(p.x - lift.position.x, p.z - lift.position.z) < 15
        );
        for (const [i, unit] of squad.members.entries())
          if (
            !unit.down &&
            Math.hypot(
              unit.root.position.x - lift.position.x,
              unit.root.position.z - lift.position.z
            ) < 10
          ) {
            const x = platform ? platform.x + (i - 1) * 3 : lift.position.x + (i - 1) * 1.2,
              z = platform ? platform.z + 3 : lift.position.z;
            if (!blocked(x, z, 0.5, height)) unit.root.position.set(x, height, z);
          }
      },
      ride(x, y, z) {
        actor.root.position.set(x, y, z);
        velocityY = 0;
      },
      routes: () => {
        navigator.clear();
        tacticalMap.refresh();
      },
      challenge: beginFieldChallenge,
      reinforcements: (won) => reinforcements.challenge(won),
    }
  );
  const battleAtmosphere = createBattleAtmosphere(scene, currentPlanet.id);
  const foundry = createFoundryMission(
    scene,
    !bossBattle && !mission.field && currentPlanet.id === 'geonosis-foundry',
    terrain,
    obstacles,
    {
      spawn,
      difficulty: () => difficulty.id,
      move,
      direction: (p, target) => navigator.direction(p, target),
      heal(amount, cap) {
        if (hp < maxHp * cap) hp = Math.min(maxHp * cap, hp + amount);
      },
      rescue() {
        const name = 'Furnace Nine medic';
        if (checkpoint?.squadLosses?.includes(`rescued:${name}`)) return;
        if (!squad.members.some((unit) => unit.name === name))
          squad.recruit('clone-medic', name, freeArrival(new THREE.Vector3(-13, 0, 3)));
        hp = Math.min(maxHp, hp + maxHp * 0.2);
        energy = Math.min(100, energy + 20);
        ammo = hero === 'crosshair' ? 5 : 24;
        for (const unit of squad.members) {
          if (
            unit.root.position.y < 0 ||
            terrain.floorAt(unit.root.position.x, unit.root.position.z) === null
          )
            continue;
          if (!unit.down && !unit.dead) unit.hp = Math.min(unit.maxHp, unit.hp + 45);
        }
      },
      cameraReset() {
        camera.position.copy(actor.root.position).add(new THREE.Vector3(0.4, 2.7, 6.4));
        updateCamera(1);
      },
      ride(x, y, z) {
        actor.root.position.set(x, y, z);
        velocityY = 0;
      },
      enemies: () => enemies,
      harm,
      damage: damageEnemy,
      text: missionText,
      notice: combatNotice,
      radio: battleAtmosphere.radio,
      pulse,
      finish,
      prompt: (text) => {
        $('prompt').textContent = text;
      },
      challenge: beginFieldChallenge,
      routes() {
        navigator.clear();
        tacticalMap.refresh();
      },
      warn(point, life, onExpire) {
        const warning = mesh(
          new THREE.TorusGeometry(3, 0.065, 6, 40),
          new THREE.MeshBasicMaterial({ color: '#ffab58', transparent: true }),
          scene,
          point.x,
          0.1,
          point.z
        );
        warning.rotation.x = Math.PI / 2;
        effects.push({ mesh: warning, life, max: life, size: 1, warning: true, onExpire });
      },
    }
  );
  const battleObjectives = createBattleObjectives(
    currentPlanet.id,
    !mission.field &&
      !frontlineRun &&
      !huntRun &&
      !tutorialLesson &&
      !mission.boss &&
      !foundry.enabled &&
      !['story-barriss-1', 'story-tech-1', 'story-wrecker-1'].includes(storyChapter?.id),
    relays,
    uplink,
    mission.mode,
    {
      reinforce: (count, near) => reinforcements.schedule(count, near, 2),
      finalStage() {
        if (currentPlanet.id === 'venator') for (let i = 0; i < 4; i++) frontier.objective();
      },
      radio: battleAtmosphere.radio,
      text: missionText,
      prompt: (text) => {
        $('prompt').textContent = text;
      },
      pulse,
    }
  );
  const sortie = createSortie(scene, layout, obstacles, {
    hero: () => hero,
    spendEnergy(amount) {
      if (energy < amount) return false;
      energy -= amount;
      return true;
    },
    challenge: beginFieldChallenge,
    quietBreach: () => reinforcements.challenge(true),
    notice: combatNotice,
    text: missionText,
    prompt: (text) => ($('prompt').textContent = text),
    pulse,
    harm,
    finish,
    routesChanged: () => {
      navigator.clear();
      tacticalMap.refresh();
    },
    operationStarted() {
      operationStartedAt = elapsed;
    },
    arrival: freeArrival,
    objectivesVisible(show) {
      for (const relay of relays)
        relay.group.visible = show && !['defence', 'elimination'].includes(mission.mode);
      uplink.visible = show && mission.mode === 'defence';
    },
    reinforce(i) {
      if (i === 0 || i === 3) reinforcements.schedule(reinforcements.rules.objective, null, 2);
    },
    debris(point) {
      spawnDebris(point);
    },
  });
  const squadOperation = createSquadOperation(
    scene,
    arenaMode ? 'arena' : currentPlanet.id,
    layout,
    {
      hero: () => hero,
      player: () => actor.root.position,
      excluded: () => !!tutorialLesson || !!mission.boss || !!mission.field,
      playing: () => state === 'playing',
      difficulty: () => difficulty.id,
      aimPoint,
      damage: damageEnemy,
      pulse,
      trainSpeed: (speed) => frontier.setTrainSpeed(speed),
      escortHealth: () => Math.round(180 * Math.sqrt(difficulty.health)),
      specialist: (role) => squad.members.some((u) => !u.down && u.variant === role),
      direction: (p, target) => navigator.direction(p, target),
      move,
      clear: clearShot,
      arrival: freeArrival,
      spawn,
      enemies: () => enemies,
      dispose: releaseActor,
      enlist: (unit) => squad.enlist(unit),
      squadLost: (id) => checkpoint?.squadLosses?.includes(id),
      obstacle: (collider) => obstacles.push(collider),
      routes: () => navigator.clear(),
      notice: combatNotice,
      text: missionText,
      prompt: (text) => {
        $('prompt').textContent = text;
      },
      radio: (text) => battleAtmosphere.radio('SQUAD CONTROL', text),
      finish,
      challenge: beginFieldChallenge,
      checkpoint: () => {
        checkpointDelay = 0.8;
      },
    }
  );
  const tutorial = createTutorial({
    text: missionText,
    prompt: (text) => ($('prompt').textContent = text),
    terminal: () => relays[0],
    partner: () => squad.members[0],
    clear: clearShot,
    downPartner: (unit) => squad.harm(unit, unit.maxHp),
    challenge: beginFieldChallenge,
    finish,
  });
  let challengeTarget = null,
    beaconChallengeComplete = false;
  let fieldBypass = null;
  function resolveFieldChallenge(won, reason) {
    if (reason === 'field-bypass') {
      const origin = actor.root.position.clone(),
        guards = [];
      fieldBypass = { target: challengeTarget, origin, guards };
      challengeTarget = null;
      state = 'playing';
      keys.clear();
      mouseDown = aiming = false;
      const kind = mission.enemyFaction === 'republic' ? 'clone-trooper' : 'droid';
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3,
          point = freeArrival(
            origin.clone().add(new THREE.Vector3(Math.sin(a) * 16, 0, Math.cos(a) * 16))
          );
        guards.push(spawn(point.x, point.z, kind));
      }
      combatNotice('FIELD DEFENCE · CLEAR THE GUARDS, THEN RETURN HERE');
      requestPointer();
      return;
    }

    const target = challengeTarget;
    challengeTarget = null;
    state = 'playing';
    keys.clear();
    mouseDown = aiming = false;
    if (won) {
      voices.emit('objective');
      tutorial.event('interact');
      if (!target?.fieldProp && !target?.sortieBreach && !target?.squadOperation && !tutorialLesson)
        reinforcements.challenge(true);
      if (target?.squadOperation) squadOperation.completeChallenge(true);
      else if (target?.sortieBreach) sortie.completeBreach(true);
      else if (target?.foundryConsole) foundry.completeChallenge(true);
      else if (target?.fieldProp) frontier.complete(target, true);
      else if (target === 'beacon') beaconChallengeComplete = true;
      else if (target && !target.fieldProp) {
        target.challengeComplete = true;
        target.forceComplete = true;
        target.progress = mission.seconds;
      }
    } else {
      if (target?.squadOperation) squadOperation.completeChallenge(false, reason);
      if (target?.sortieBreach) sortie.completeBreach(false);
      if (target && target !== 'beacon' && !target.fieldProp) target.progress = 0;
      if (reason !== 'abort' && !tutorialLesson) {
        hp *= 0.5;
        hurt = Math.max(hurt, 0.5);
        regenDelay = Math.max(regenDelay, regenerationDelay);
        reinforcements.failureAmbush();
      }
    }
    combatNotice(
      won
        ? target?.squadOperation
          ? 'OPERATION CONTROLS RESTORED · NEXT STAGE AVAILABLE'
          : target?.fieldProp
            ? 'TERRAIN CONTROL SECURED · SUPPORT ONLINE'
            : tutorialLesson
              ? 'FIELD OBJECTIVE COMPLETE'
              : 'FIELD OBJECTIVE COMPLETE · RESPONSE DISRUPTED'
        : reason === 'abort'
          ? 'OBJECTIVE UNFINISHED'
          : tutorialLesson
            ? 'FIELD CHALLENGE FAILED · TRY AGAIN'
            : 'CHALLENGE FAILED · 50% CURRENT HEALTH LOST · AMBUSH INBOUND'
    );
    if (state === 'playing') requestPointer();
  }
  const investigation = createInvestigationPanel({
    open() {
      state = 'investigation';
      keys.clear();
      mouseDown = aiming = false;
      document.exitPointerLock?.();
    },
    close() {
      state = 'playing';
      keys.clear();
      mouseDown = aiming = false;
      requestPointer();
    },
    notice: combatNotice,
  });
  const fieldChallenges = createFieldChallenges(resolveFieldChallenge);
  function beginFieldChallenge(target, type) {
    if (state !== 'playing' || fieldBypass) return;
    challengeTarget = target;
    voices.sound.interact();
    state = 'challenge';
    keys.clear();
    mouseDown = aiming = false;
    document.exitPointerLock?.();
    const token = [
      ...`${currentPlanet.id}:${typeof target === 'string' ? target : relays.indexOf(target)}:${layout.variant}`,
    ].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);
    fieldChallenges.open(type, token, {
      difficulty: difficulty.id,
      hero,
      enemyFaction: mission.enemyFaction,
      training: !!tutorialLesson,
      allowBypass: !tutorialLesson,
    });
  }
  function storyDestination() {
    const progress = loadChronicle(localStorage).value;
    if (progress.resolve === 0) return 'index.html?new=1&mode=story';
    const next = heroChapters(hero).find((c) => !progress.completed.includes(c.id));
    return next ? campaignURL(getMission(next.id)) : `story-complete.html?hero=${hero}`;
  }
  function isDescendant(object, parent) {
    for (let p = object; p; p = p.parent) if (p === parent) return true;
    return false;
  }
  function releaseActor(unit) {
    unit.friendlyTag?.dispose();
    unit.engineeringProbeVisuals?.dispose();
    unit.regrowthVisuals?.dispose();
    unit.soresuVisuals?.dispose();
    unit.arenaGiant?.dispose();
    unit.artDisposed = true;
    unit.authoredArt?.release();
    unit.skin?.skeleton.dispose();
    scene.remove(unit.root);
    const geometries = new Set(),
      materials = new Set();
    unit.root.traverse((object) => {
      if (object.isMesh && !object.userData.sharedArt) {
        geometries.add(object.geometry);
        materials.add(object.material);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    const textures = new Set();
    for (const surface of materials) {
      for (const value of Object.values(surface)) if (value?.isTexture) textures.add(value);
      surface.dispose();
    }
    for (const texture of textures) texture.dispose();
  }
  let nextGiant, warmup;
  function cancelWarmup() {
    if (warmup != null) {
      if (window.requestIdleCallback) window.cancelIdleCallback(warmup);
      else clearTimeout(warmup);
      warmup = null;
    }
    if (nextGiant) {
      nextGiant.depth.dispose();
      releaseActor(nextGiant.rig);
      nextGiant = null;
    }
  }
  addEventListener('pagehide', cancelWarmup);
  function clearTransient() {
    cancelWarmup();
    cancelBladeDuel();
    bladeDuelCooldown = 0;
    tacticalScan.reset();
    clearCharacterDance(actor);
    for (const e of enemies) if (!e.arenaGiant) clearCharacterDance(e);
    cloneWarsAbilities.reset();
    actor.chokeUntil = 0;
    actor.hunterKnifePhase = null;
    actor.wreckingPhase = null;
    roarTime = 0;
    actor.rallying = false;
    attackBuffer = null;
    targeting.reset();
    combatPresentation.reset();
    coordination.reset();
    impacts.reset();
    meleeContact.reset();
    squad.reset(hero, false);
    sortie.reset(false, mission, []);
    navigator.clear();
    for (const enemy of enemies) releaseActor(enemy);
    for (const bolt of bolts) {
      scene.remove(bolt.mesh);
      bolt.mesh.geometry.dispose();
      bolt.mesh.material.dispose();
    }
    for (const effect of effects) {
      scene.remove(effect.mesh);
      if (effect.hiddenPart) effect.hiddenPart.visible = true;
      if (effect.owner) effect.owner.weapon.visible = true;
      effect.mesh.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) object.material.dispose();
      });
    }
    enemies.length = bolts.length = effects.length = 0;
  }
  function placeAtSpawn() {
    const [x, z] = layout.spawn;
    const safe = (a, b) =>
      terrain.floorAt(a, b, 1) !== null &&
      !blocked(a, b, 0.6, 0) &&
      Math.hypot(a - layout.exit[0], b - layout.exit[1]) >= 12;
    let destination = safe(x, z) ? [x, z] : null;
    // Keep retries and mirrored layouts on a clear, supported part of the landing deck.
    for (let radius = 1; !destination && radius <= 12; radius++) {
      for (let angle = -Math.PI / 2; angle < Math.PI * 1.5; angle += Math.PI / 8) {
        const a = x + Math.cos(angle) * radius,
          b = z + Math.sin(angle) * radius;
        if (safe(a, b)) {
          destination = [a, b];
          break;
        }
      }
    }
    if (!destination) throw new Error('No safe landing point is available for this map.');
    actor.root.position.set(destination[0], terrain.floorAt(...destination), destination[1]);
  }
  function select(next) {
    hero =
      frontlineRun?.config.hero ||
      huntRun?.config.hero ||
      bossBattle?.hero ||
      tutorialLesson?.hero ||
      ((isStoryRequest || isFreeplayRequest) && storyChapter ? storyChapter.hero : next);
    if (foundry.enabled && !['anakin', 'rex'].includes(hero)) hero = 'anakin';
    profile = heroes[hero];
    $('theatre-eyebrow').textContent =
      `${profile.era ? profile.era.toUpperCase() : hero === 'jango' ? (isStoryRequest ? 'PRE-WAR · JANGO FETT' : 'SIMULATION · JANGO FETT') : hero === 'plagueis' ? 'WHAT IF' : hero === 'vader' ? 'IMPERIAL ARCHIVE' : 'CLONE WARS'} / ${currentPlanet.name.toUpperCase()}`;
    mission = frontlineRun
      ? frontlineMission()
      : huntRun
        ? huntMission(huntContract)
        : arenaMode
          ? arenaMission()
          : bossBattle
            ? bossMission(bossBattle)
            : tutorialLesson
              ? tutorialMission()
              : storyDeployment
                ? { ...storyDeployment }
                : operation(currentPlanet, hero);
    relays.forEach((relay) => {
      relay.group.visible = !['defence', 'elimination'].includes(mission.mode);
    });
    uplink.visible = mission.mode === 'defence';
    releaseActor(actor);
    actor = createActor(hero, scene, { artManifest });
    placeAtSpawn();
    document.querySelectorAll('[data-hero]').forEach((button) => {
      const selected = button.dataset.hero === hero;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    setCharacterSelectionName();
    if (huntRun) {
      $('theatre-eyebrow').textContent = `HUNT / ${currentPlanet.name.toUpperCase()}`;
      $('live-planet').textContent = `${currentPlanet.name.toUpperCase()} / HUNT SURVEY`;
    }
    $('deploy').textContent = `Deploy as ${profile.short} →`;
    $('ability-detail').textContent =
      profile.abilityDescription ||
      `E — ${profile.ability}: costs ${profile.cost} energy; ${profile.cooldown}-second cooldown.`;
    if (bossBattle && hero === 'sidious')
      $('ability-detail').textContent =
        'Unleash a powerful saber whirlwind. Bosses survive the first strike.';
    renderHeroLoadout($('ability-detail'), hero, { blasterMode: actor.blasterMode });
    if (bossBattle) {
      document.title = `Boss Battle · ${mission.title}`;
      $('live-planet').textContent = `BOSS BATTLE / ${currentPlanet.name.toUpperCase()}`;
      $('theatre-eyebrow').textContent =
        `SHIPBOARD SIMULATOR / ${currentPlanet.name.toUpperCase()}`;
      document.querySelectorAll('[data-hero]').forEach((button) => {
        button.disabled = true;
        button.hidden = button.dataset.hero !== hero;
      });
      $('planet-select').disabled = $('combat-difficulty').disabled = true;
      $('roster-intro').textContent = 'BOSS BATTLE / SHIPBOARD SIMULATOR';
      $('deployment-note').textContent =
        'No fleet upgrades, story rewards or permanent casualties. Records are separate from the campaign.';
      $('briefing').querySelector('h1').textContent = 'Boss Battle';
      $('enemy-intel').textContent =
        `${heroes[bossBattle.enemy].name}: ${heroes[bossBattle.enemy].style}. Signature: ${heroes[bossBattle.enemy].ability}. Move clear of the warnings and attack during recovery.`;
      $('mission-copy').textContent =
        `${mission.title}. ${difficulty.name} difficulty. Best of ${bossBattle.rounds}. Both fighters reset between rounds. ${bossBattle.arena === 'calm' ? 'Classic arena' : bossBattle.arena + ' arena hazards'}. Open edges remain fatal.`;
    }
    let completed = false;
    try {
      completed = !!JSON.parse(localStorage.getItem('outer-rim-3d-record') || '{}')[
        `${currentPlanet.id}:${hero}`
      ];
    } catch {}
    $('mission-title').textContent = `${mission.title}${completed ? ' · COMPLETED' : ''}`;
    $('mission-copy').textContent =
      `${mission.briefing || currentPlanet.story} ${mission.mode === 'defence' ? `Hold the uplink through ${mission.waves} waves; hold F nearby to repair.` : mission.mode === 'elimination' ? 'Defeat the marked hostiles, using the boss recovery windows when present.' : `${mission.verb} at three marked locations${mission.mode === 'assault' ? `, then defeat the ${mission.enemyFaction === 'republic' ? 'Republic commando captain' : 'MagnaGuard commander'}` : ''}.`}${mission.deadline ? ` Complete the operation within ${Math.round(mission.deadline / 60)} minutes.` : ''}${mission.boss ? ' Completing the playable phase preserves the stated story outcome.' : ' Then extract to the gunship.'}${terrain.elevated ? ' Open edges are fatal. Follow the deck lights and connecting bridges; Force users can double jump.' : ''} ${profile.name}: ${profile.ability} (E). ${currentPlanet.hazard ? 'Environmental hazards show an amber warning ring before activating. Move clear; guarding does not stop them.' : ''}`;
    if (bossBattle)
      $('mission-copy').textContent =
        `${mission.title}. ${difficulty.name} difficulty. Best of ${bossBattle.rounds}. Both fighters reset between rounds. ${bossBattle.arena === 'calm' ? 'Classic arena' : bossBattle.arena + ' arena hazards'}. Open edges remain fatal.`;
    if (isStoryRequest) {
      const storyPath = heroChapters(hero),
        storyIndex = storyPath.findIndex((c) => c.id === storyChapter?.id);
      $('mission-title').textContent =
        `${storyIndex >= 0 ? `${storyIndex + 1} / ${storyPath.length} · ` : ''}${storyChapter?.title || 'Unavailable chapter'}`;
      $('mission-copy').textContent =
        storyError ||
        `${storyChapter.briefing} 3D objective: ${mission.label}. ${storyState?.interrupted ? 'The previous deployment was interrupted and recorded. ' : ''}Story progress and consequences use the same campaign save; defeat never resets completed progress. Leaving or refreshing after deployment records a defeat.`;
      $('deploy').disabled = !!storyError;
      document.querySelectorAll('[data-hero]').forEach((button) => {
        button.disabled = true;
        button.hidden = button.dataset.hero !== hero;
      });
    }
    if (isFreeplayRequest) {
      $('mission-title').textContent = storyChapter?.title || 'Unavailable mission';
      $('mission-copy').textContent = storyChapter
        ? `${storyChapter.briefing} Objective: ${mission.label}. ${difficulty.name} difficulty. Freeplay leaves your campaign untouched.`
        : 'Choose a valid mission from the Freeplay library.';
      $('deploy').disabled = !storyDeployment;
      document.querySelectorAll('[data-hero]').forEach((button) => {
        button.disabled = true;
        button.hidden = button.dataset.hero !== hero;
      });
    }
    if (!storyError && !tutorialLesson)
      renderMissionBriefing($('mission-copy'), {
        mission: { ...mission, rounds: bossBattle?.rounds },
        context: storyChapter?.briefing || mission.briefing || currentPlanet.story,
        arena: arenaMode,
        duel: !!bossBattle,
        elevated: terrain.elevated,
        hazard: !!currentPlanet.hazard,
      });
    $('deployment-note').textContent = isFreeplayRequest
      ? 'Freeplay: replay freely. Campaign progress, lives and consequences are untouched.'
      : isStoryRequest
        ? 'This chapter updates the same story chronicle. Named losses and completed chapters remain permanent.'
        : `${hero === 'plagueis' ? 'Plagueis is a separate What If continuity. ' : ''}Standalone simulator: these results do not advance the story campaign.`;
    if (squadOperation.eligible() && !storyError) {
      $('mission-title').textContent = squadOperations[currentPlanet.id].title;
      $('mission-copy').textContent =
        squadOperations[currentPlanet.id].intro +
        ' Four connected stages. Hold F to rescue stranded clones into your squad. 1 rally, 2 hold position, 3 focus the enemy in your sights.';
    }
    const tips = {
      droideka: 'Hit rolling forms or disrupt shields.',
      rocket: 'Leave red impact circles.',
      stap: 'Hover riders strafe and cross gaps.',
      spider: 'Move out of targeting circles.',
    };
    for (const kind of mission.foes || currentPlanet.foes)
      if (enemyVariants[kind]) tips[kind] = enemyVariants[kind].tip;
    if (foundry.enabled && !storyError) {
      $('mission-title').textContent = isStoryRequest
        ? '1 / 4 · A path through the foundry'
        : 'Furnace Nine · cinematic operation';
      $('mission-copy').textContent =
        'An original Clone Wars operation with Anakin and Rex. Breach the loading yard, slice the press controls, cross the collapsing gantry, break the MagnaGuard’s guard and reach the gunship. Hold F at marked consoles. Finish three light strikes to pressure enemy guard; move the mouse left, right or up while guarding to match staff attacks. Press Enter to skip the opening scene.';
      document
        .querySelectorAll('[data-hero]')
        .forEach((b) => (b.hidden = !['anakin', 'rex'].includes(b.dataset.hero)));
    }
    $('enemy-intel').textContent =
      `Enemy intel: ${[...new Set(mission.foes || currentPlanet.foes)].map((kind) => enemyNames[kind]).join(' · ')}. ${(
        mission.foes || currentPlanet.foes
      )
        .map((kind) => tips[kind] || '')
        .filter(Boolean)
        .join(' ')}`;
    if (arenaMode) {
      $('mission-title').textContent = 'Arena · endless survival';
      $('mission-copy').textContent =
        'Survive troops, rivals and Kaiju. Pick one of three perks every three waves. Esc pauses. Story saves and credits are separate.';
      if (practiceMode) {
        $('mission-title').textContent = 'Combat practice';
        $('mission-copy').textContent =
          'A safe simulator with repeat targets and live combat diagnostics. No campaign or Arena records change.';
      }
      $('deploy').textContent = `${practiceMode ? 'Practise' : 'Enter Arena'} as ${profile.name} →`;
      if (arenaRun) arenaRun.reapply();
    }
    if (frontlineRun) {
      $('theatre-eyebrow').textContent =
        frontlineStoryContext?.mode === 'story'
          ? 'FLEET STORY / FRONTLINE ASSAULT'
          : 'FRONTLINE ASSAULT / SIMULATION';
      $('live-planet').textContent = `${currentPlanet.name.toUpperCase()} / FRONTLINE ASSAULT`;
      $('mission-copy').textContent =
        frontlineById(frontlineRun.config.operation).description +
        ' Capture by standing in the cleared zone. Stay alongside the carrier; hold F to repair with energy and limited field supplies. Secured sectors survive defeat.';
    }
  }
  let checkpoint = null,
    checkpointKey = '',
    checkpointDelay = 0,
    saberPending = false,
    currentStrike = null,
    attackBuffer = null;
  const groundCamera = createGroundCamera();
  let cameraLabelTimer;
  function showCameraLabel(text) {
    const label = $('camera-label');
    label.textContent = text;
    label.hidden = false;
    clearTimeout(cameraLabelTimer);
    cameraLabelTimer = setTimeout(() => (label.hidden = true), 1550);
  }
  let shoulderSide = 1;
  function checkpointContext() {
    return {
      build: '6.16',
      planet: currentPlanet.id,
      hero,
      difficulty: difficulty.id,
      chapter: storyChapter?.id || mission.title,
      route: battleParams.get('route') || '',
      mode: isStoryRequest ? 'story' : 'freeplay',
      campaignId:
        fleetDeployment?.pending.id ||
        (isStoryRequest ? loadChronicle(localStorage).value?.campaignId : null),
      geometry: JSON.stringify([
        layout.spawn,
        layout.nodes,
        layout.covers,
        frontier.props.map((p) => [p.type, ...p.position.toArray()]),
      ]),
    };
  }
  function offerCheckpoint() {
    checkpoint =
      requestedFrontline || huntRun || arenaMode || tutorialLesson || mission.boss || storyError
        ? null
        : readBattleCheckpoint(checkpointContext(), frontier.props.length);
    $('resume-checkpoint').hidden = !checkpoint;
    $('deploy').textContent = checkpoint
      ? 'Start mission from beginning'
      : `Deploy as ${profile.short} →`;
    controls.refreshHints($('briefing'));
    $('checkpoint-note').textContent = checkpoint
      ? `Checkpoint: ${checkpoint.foundry?.stage || 'current operation'}. ${checkpointPolicy}`
      : '';
  }
  function recordSquadLoss(unit) {
    if (tutorialLesson || huntRun || frontlineRun) return;
    if (checkpoint)
      checkpoint.squadLosses = [...new Set([...(checkpoint.squadLosses || []), unit.squadId])];
    recordBattleSquadLoss(checkpointContext(), unit.squadId);
  }
  function saveCheckpoint() {
    if (arenaMode || huntRun || frontlineRun) return false;
    if (
      tutorialLesson ||
      (sortie.active && !['operations', 'escape'].includes(sortie.phase)) ||
      mission.boss ||
      frontier.riding ||
      actor.root.position.y < 0 ||
      velocityY !== 0
    )
      return false;
    storyTrail.checkpoint();
    checkpoint = {
      position: actor.root.position.toArray(),
      yaw,
      elapsed,
      operationStartedAt,
      hp,
      energy,
      ammo,
      kills,
      uplinkHP,
      defenceElapsed,
      wave,
      waveDelay,
      commander,
      beaconChallengeComplete,
      stats: { ...combatStats },
      relays: relays.map((r) => ({
        active: r.active,
        progress: r.progress,
        challengeComplete: r.challengeComplete,
      })),
      enemies: enemies
        .filter((e) => !e.dead)
        .map((e) => ({
          kind: e.variant || e.kind,
          position: e.root.position.toArray(),
          hp: e.hp,
          maxHp: e.maxHp,
          shield: e.shield,
          objectiveBoss: e.objectiveBoss,
          foundryUnit: e.foundryUnit,
          foundryDefender: e.foundryDefender,
          foundryBoss: e.foundryBoss,
          operationUnit: !!e.operationUnit,
          operationLeader: !!e.operationLeader,
          operationTarget: e.operationTarget || null,
          trailAlerted: !!e.trailAlerted,
          trailYaw: e.trailYaw || 0,
          legDamage: e.legDamage || 0,
          armDamage: e.armDamage || 0,
        })),
      commandos: commandos.snapshot(),
      squadLosses: checkpoint?.squadLosses || [],
      squad: squad.members.map((u) => ({
        squadId: u.squadId,
        dead: !!u.dead,
        bleedout: u.bleedout,
        kind: u.variant || u.kind,
        name: u.name,
        maxHp: u.maxHp,
        hp: u.hp,
        down: u.down,
        position: u.root.position.toArray(),
      })),
      frontier: frontier.snapshot(),
      sortie: sortie.snapshot(),
      reinforcements: reinforcements.snapshot(),
      objectives: battleObjectives.snapshot(),
      foundry: foundry.snapshot(),
      squadOperation: squadOperation.snapshot(),
      ambient: ambient.snapshot(),
      aftermath: aftermath.snapshot(),
      medicalPacks: medicalPacks.snapshot(),
      fieldStory: fieldStory?.snapshot(),
    };
    const params = new URLSearchParams(location.search);
    params.set('hero', hero);
    params.set('planet', currentPlanet.id);
    params.set('combatDifficulty', difficulty.id);
    const persisted = writeBattleCheckpoint(
      checkpointContext(),
      checkpoint,
      `${profile.name} · ${mission.title}`,
      `geonosis.html?${params}`
    );
    combatNotice(
      persisted
        ? 'CHECKPOINT SAVED · SAFE TO RETURN LATER'
        : 'CHECKPOINT IN MEMORY · BROWSER STORAGE UNAVAILABLE'
    );
    return true;
  }
  function restoreCheckpoint(saved) {
    safeTrail.length = 0;
    lastSafeSample = 0;
    clearTransient();
    frontier.restore(saved.frontier);
    sortie.reset(
      !!storyChapter?.storyMain &&
        !mission.field &&
        !mission.boss &&
        !foundry.enabled &&
        !hunterTracking.enabled &&
        !squadOperation.eligible(),
      mission,
      []
    );
    squad.reset(
      frontlineRun ? (sideFor(hero) === 'light' ? 'rex' : 'dooku') : hero,
      hero !== 'commandos' &&
        !profile.era &&
        !hunterTracking.enabled &&
        !mission.boss &&
        (!tutorialLesson || tutorialIndex === 3 || tutorialLesson.rescue),
      foundry.enabled ? (hero === 'rex' ? 'anakin' : 'rex') : null,
      tutorialLesson?.rescue || squadOperation.eligible() ? 1 : 3
    );
    ({
      yaw,
      elapsed,
      operationStartedAt,
      kills,
      uplinkHP,
      defenceElapsed,
      wave,
      waveDelay,
      commander,
      beaconChallengeComplete,
    } = saved);
    hp = Math.max(saved.hp, maxHp * 0.5);
    energy = Math.max(saved.energy, 50);
    ammo = hero === 'crosshair' ? 5 : 24;
    combatStats = { ...saved.stats };
    actor.root.position.fromArray(saved.position);
    velocityY = jumps = 0;
    saved.relays.forEach((data, i) => {
      Object.assign(relays[i], data);
      relays[i].core.material.emissive.set(data.active ? '#24b9e2' : '#282a29');
      relays[i].ring.material.emissive.set(data.active ? '#24b9e2' : '#282a29');
    });
    aerialRescue.restored();
    fieldHospital.restored();
    engineeringYard.restored();
    breachingYard.restored();
    precisionEncounter?.restored();
    for (const data of saved.enemies) {
      const e = spawn(data.position[0], data.position[2], data.kind);
      // Old snapshots may predate new scenery; retain the validated arrival if their position is embedded.
      if (
        !blocked(data.position[0], data.position[2], 0.55, data.position[1]) &&
        !precisionEncounter?.spawnBlocked(data.position[0], data.position[2])
      )
        e.root.position.fromArray(data.position);
      Object.assign(e, {
        hp: data.hp,
        maxHp: data.maxHp,
        shield: data.shield,
        objectiveBoss: data.objectiveBoss,
        foundryUnit: data.foundryUnit,
        foundryDefender: data.foundryDefender,
        foundryBoss: data.foundryBoss,
        operationUnit: !!data.operationUnit,
        operationLeader: !!data.operationLeader,
        operationTarget: data.operationTarget || null,
        trailAlerted: !!data.trailAlerted,
        trailYaw: Number.isFinite(data.trailYaw) ? data.trailYaw : Math.PI,
        legDamage: data.legDamage || 0,
        armDamage: data.armDamage || 0,
        legImpaired: (data.legDamage || 0) > data.maxHp * 0.22,
        armImpaired: (data.armDamage || 0) > data.maxHp * 0.22,
      });
    }
    saved.squad.forEach((data, i) => {
      const u =
        squad.members[i] ||
        (squadOperation.eligible() || foundry.enabled
          ? squad.recruit(
              [
                'clone-heavy',
                'clone-engineer',
                'clone-medic',
                'clone-marksman',
                'clone-trooper',
              ].includes(data.kind)
                ? data.kind
                : 'clone-trooper',
              data.name || `Rescued trooper ${i}`,
              new THREE.Vector3().fromArray(data.position),
              true
            )
          : null);
      if (!u) return;
      squad.restoreMember(u, data, saved.squadLosses || []);
    });
    frontier.restore(saved.frontier);
    sortie.restore(saved.sortie);
    reinforcements.restore(saved.reinforcements);
    hunterTracking.restored();
    storyTrail.restored();
    battleObjectives.restore(saved.objectives);
    fieldStory?.reset(saved.fieldStory);
    foundry.restore(saved.foundry);
    squadOperation.restore(saved.squadOperation);
    ambient.restore(saved.ambient);
    aftermath.reset();
    aftermath.restore(saved.aftermath);
    medicalPacks.restore(saved.medicalPacks);
    const preferred = foundry.enabled ? foundry.checkpointAnchor() : actor.root.position.clone();
    const fallback = new THREE.Vector3(layout.spawn[0], 0, layout.spawn[1]);
    const landingRules = {
      enemies: () => enemies,
      supported: (p) => {
        const height = supportAt(p);
        return height !== null && Math.abs(height - p.y) < 0.15;
      },
      blocked: (p) => blocked(p.x, p.z, 0.65, p.y),
    };
    const landing = findCheckpointLanding(preferred, fallback, landingRules);
    actor.root.position.copy(landing);
    squad.members.forEach((unit, i) => {
      if (!unit.down)
        unit.root.position.copy(
          findCheckpointLanding(
            landing.clone().add(new THREE.Vector3(i % 2 ? -2.5 : 2.5, 0, 2 + i)),
            landing,
            landingRules
          )
        );
    });
    resumeProtection = 2.5;
    enemies.forEach((e) => (e.cooldown = Math.max(e.cooldown, 2.5)));
    updateCamera(1);
    battleAtmosphere.radio(
      'FIELD CONTROL',
      'Checkpoint restored. Cleared objectives and destroyed cover remain cleared.'
    );
    navigator.clear();
  }
  function checkpointUpdate(dt) {
    if (huntRun || frontlineRun) return;
    if (
      tutorialLesson ||
      (sortie.active && !['operations', 'escape'].includes(sortie.phase)) ||
      mission.boss ||
      foundry.cinematic ||
      (sortie.active && !['operations', 'escape'].includes(sortie.phase))
    )
      return;
    const completedTasks = `${squadOperation.stage}:${squadOperation.rescued}:${ambient.rescued}:${relays.filter((r) => !r.active).length}:${beaconChallengeComplete}:${battleObjectives.complete}:${foundry.stage}:${foundry.supportKey}`;
    if (voiceObjectiveKey !== null && voiceObjectiveKey !== completedTasks)
      voices.emit('objective');
    voiceObjectiveKey = completedTasks;
    const fieldCheckpoint = fieldStory?.snapshot();
    const fieldKey = fieldCheckpoint
      ? `:${fieldCheckpoint.wave}:${fieldCheckpoint.carrying}:${fieldCheckpoint.captured.join('')}:${fieldCheckpoint.started}:${fieldCheckpoint.complete}:${Math.floor(fieldCheckpoint.escort[2] / 15)}`
      : '';
    const key =
      fieldKey +
      `${squadOperation.stage}:${squadOperation.rescued}:${ambient.rescued}:${sortie.phase}:${relays.filter((r) => !r.active).length}:${beaconChallengeComplete}:${wave}:${battleObjectives.complete}:${foundry.stage}:${foundry.supportKey}`;
    if (key !== checkpointKey) {
      checkpointKey = key;
      checkpointDelay = 0.8;
    }
    if (checkpointDelay > 0) {
      checkpointDelay = Math.max(0, checkpointDelay - dt);
      if (!checkpointDelay && !saveCheckpoint()) checkpointDelay = 0.25;
    }
  }
  function start(fromCheckpoint = false) {
    if (requestedFrontline) {
      let current;
      try {
        current = frontlineLaunch(shipParams, localStorage);
      } catch {}
      if (frontlineError || !current) {
        $('mission-copy').textContent =
          'This operation was replaced or completed. Return to the war room.';
        $('deploy').disabled = true;
        return;
      }
      frontlineRun = current;
    }
    if (requestedHunt) {
      let current = null;
      try {
        current = huntLaunch(shipParams, localStorage, 'trail');
      } catch {}
      if (huntError || !current) {
        $('mission-copy').textContent =
          'Standalone Hunt has been retired. Tracking assignments now appear in the character story archives.';
        $('deploy').disabled = true;
        return;
      }
      huntRun = current;
    }
    if (bossBattle) {
      if (duelMatch.snapshot().complete) duelMatch.reset();
      duelMatch.start();
      duelCountdown = performanceDurations.arrival;
    }
    const saved = fromCheckpoint === true ? checkpoint : null;
    if (!saved && !bossBattle && !arenaMode && !huntRun && !frontlineRun) {
      checkpoint = null;
      clearBattleCheckpoint(checkpointContext());
    }
    checkpointKey = '';
    checkpointDelay = 0;
    saberPending = false;
    currentStrike = null;
    saber.reset();
    resumeProtection = 0;
    if (isStoryRequest) {
      try {
        if (storyRunActive) {
          finishStory(false, { time: elapsed, hp, stats: combatStats }, 'withdrawal');
          storyRunActive = false;
        }
        const context = beginStory();
        heroLevel = context.level;
        storyRunActive = true;
      } catch (error) {
        state = 'menu';
        document.exitPointerLock?.();
        $('briefing').hidden = false;
        $('pause-panel').hidden = true;
        $('result').hidden = true;
        $('mission-copy').textContent = error.message;
        $('deploy').disabled = true;
        return;
      }
    }
    combatStats = {
      shots: 0,
      hits: 0,
      damageTaken: 0,
      parries: 0,
      blasterHits: 0,
      precisionHits: 0,
    };

    clearTransient();
    moments.reset();
    arrivalScene.reset();
    missionEnding.reset();
    aftermath.reset();
    frontier.reset();
    ambient.reset();
    if (arenaMode)
      ambient.civilians.forEach((c) => {
        c.root.visible = false;
        c.collider.disabled = true;
      });
    aerialRescue.reset();
    fieldHospital.reset();
    storyTrail.reset();
    precisionEncounter?.reset();
    tacticalScan.reset();
    battleObjectives.reset();
    battleAtmosphere.reset();
    battleDirection.reset();
    coordination.reset();
    deploymentTransports.reset();
    jetTime = evadeTime = 0;
    tutorial.reset();
    actor.motionPose = null;
    beaconChallengeComplete = false;
    navigator.clear();
    hazards.reset();
    bossArena?.reset();
    worldFeatures.reset();
    tacticalMap.refresh();
    fieldWard = powerBoost = concealment = lureTime = shelterTime = 0;
    shelterPosition = null;
    fieldPosition = null;
    lurePoint = null;
    select(hero);
    if (hero === 'vizsla') setVizslaWeapon(actor, false);
    safeTrail.length = 0;
    lastSafeSample = 0;
    stillness.reset(actor.root.position);
    $('unstuck-hint').hidden = true;
    maxHp = Math.round(
      ((profile.health || 100) + heroLevel * 8) *
        difficulty.health *
        shipBonuses.health *
        (storyDeployment?.powerFantasy && !arenaMode && !bossBattle ? 4 : 1)
    );
    hp = maxHp;
    regenDelay = grievousDefense = sidiousSpin = defenceElapsed = 0;
    energy = uplinkHP = 100;
    $('health').max = maxHp;
    ammo = hero === 'crosshair' ? 5 : 24;
    reload = cooldown = ability = attack = elapsed = musicAlert = 0;
    sprinting = false;
    locomotionSpeed = 0;
    operationStartedAt = 0;
    velocityY = 0;
    ward = parryWindow = parryRecovery = 0;
    if (actor.hat) actor.hat.visible = true;
    jumps = 0;
    coyote = 0.12;
    jumpBuffer = 0;
    recoil = 0;
    yaw = layout.heading;
    actor.root.rotation.y = yaw;
    pitch = 0.12;
    fieldBypass = null;
    interactionTap = false;
    wave = 0;
    waveDelay = 2;
    commander = false;
    kills = 0;
    mouseDown = aiming = false;
    for (const relay of relays) {
      relay.active = true;
      relay.progress = 0;
      relay.challengeComplete = false;
      relay.group.visible = !['defence', 'elimination'].includes(mission.mode);
      relay.core.material.emissive.set('#24b9e2');
      relay.ring.material.emissive.set('#24b9e2');
    }
    engineeringYard.reset();
    breachingYard.reset();
    uplink.visible = mission.mode === 'defence';
    $('briefing').hidden = $('pause-panel').hidden = $('result').hidden = true;
    $('hud').hidden = false;
    state = 'playing';
    voices.reset(hero);
    sceneVoices.reset();
    signatureEvent = null;
    signatureVisuals.update(null);
    voiceObjectiveKey = null;
    musicOutcome = null;
    voices.emit('arrival');
    $('hazard-status').textContent = '';
    keys.clear();
    reinforcements.reset(
      difficulty.id,
      mission.foes || currentPlanet.foes,
      !mission.field &&
        !frontlineRun &&
        !arenaMode &&
        !tutorialLesson &&
        !mission.boss &&
        !foundry.enabled &&
        !hunterTracking.enabled &&
        !squadOperation.eligible(),
      {
        mode: mission.mode,
        count: mission.count,
        duration: mission.duration,
        approach: !!storyChapter?.storyMain,
      }
    );
    if (!arenaMode && (tutorialLesson || mission.boss)) {
      for (let i = 0; i < (mission.count ?? 6); i++) {
        const point = layout.encounters[(i * 3) % layout.encounters.length];
        spawn(
          ...point,
          (mission.foes || currentPlanet.foes)[i % (mission.foes || currentPlanet.foes).length]
        );
      }
    }
    if (tutorialLesson) {
      enemies.forEach((enemy, i) => {
        let point = null;
        for (let attempt = 0; attempt < 100; attempt++) {
          const angle = layout.heading + Math.sin(attempt * 2.4) * 1.5,
            radius = 5 + i * 1.5 + (attempt % 5);
          const candidate = actor.root.position
            .clone()
            .add(new THREE.Vector3(-Math.sin(angle) * radius, 0, -Math.cos(angle) * radius));
          if (
            !blocked(candidate.x, candidate.z, 0.8) &&
            terrain.floorAt(candidate.x, candidate.z, 0.8) !== null &&
            clearShot(actor.root.position, candidate)
          ) {
            point = candidate;
            break;
          }
        }
        enemy.root.position.copy(
          point || freeArrival(actor.root.position.clone().add(new THREE.Vector3(0, 0, -5)))
        );
      });
      relays[0].group.visible = tutorialLesson.checks.some(([key]) => key === 'interact');
    }
    sortie.reset(
      !!storyChapter?.storyMain &&
        !mission.field &&
        !mission.boss &&
        !foundry.enabled &&
        !hunterTracking.enabled &&
        !squadOperation.eligible(),
      mission,
      enemies
    );
    squad.reset(
      frontlineRun ? (sideFor(hero) === 'light' ? 'rex' : 'dooku') : hero,
      hero !== 'commandos' &&
        !profile.era &&
        !hunterTracking.enabled &&
        !mission.boss &&
        (!tutorialLesson || tutorialIndex === 3 || tutorialLesson.rescue),
      foundry.enabled ? (hero === 'rex' ? 'anakin' : 'rex') : null,
      tutorialLesson?.rescue || squadOperation.eligible() ? 1 : 3
    );
    if (tutorialLesson?.rescue) squad.command('Digit2');
    foundry.reset();
    squadOperation.reset();
    if (squadOperation.active) {
      for (const relay of relays) relay.group.visible = false;
      uplink.visible = false;
    }
    if (foundry.enabled) {
      for (const relay of relays) relay.group.visible = false;
      uplink.visible = false;
    }
    medicalPacks.reset();
    medicalCheckpointPending = false;
    if (saved) restoreCheckpoint(saved);
    if (!saved && !bossBattle && !arenaMode) {
      $('hud').hidden = true;
      sortie.openingVisible(false);
      arrivalScene.start({
        hero: actor,
        preparationOnly: !!tutorialLesson || foundry.enabled,
        allies: squad.members,
        title: squadOperation.active ? squadOperation.title : mission.title,
        separatist:
          mission.enemyFaction === 'republic' ||
          [
            'maul',
            'ventress',
            'savage',
            'plagueis',
            'sidious',
            'dooku',
            'grievous',
            'jango',
            'cadbane',
            'talzin',
            'embo',
          ].includes(hero),
        onDone() {
          keys.clear();
          mouseDown = aiming = false;
          sortie.completeArrival();
          $('hud').hidden = false;
          updateCamera(1);
        },
      });
    }
    requestPointer();
    camera.position.copy(actor.root.position).add(new THREE.Vector3(0.4, 2.7, 6.4));
    updateCamera(1);
    if (bossBattle) {
      updateDuelHUD();
      $('objective').textContent =
        `Round ${duelMatch.snapshot().scores.reduce((a, b) => a + b, 0) + 1} · ${mission.title}`;
      $('status').textContent = `${currentPlanet.name} · ${difficulty.name} · Prepare to duel`;
    }
    commandos.reset(hero === 'commandos');
    if (saved) commandos.restore(saved.commandos);
    if (arenaRun) {
      let restored = null;
      if (!practiceMode && shipParams.has('resumeArena')) {
        try {
          const pending = readArenaSuspension(localStorage);
          if (
            pending &&
            pending.id === shipParams.get('resumeArena') &&
            pending.config.hero === hero &&
            pending.config.map === currentPlanet.id &&
            pending.config.difficulty === difficulty.id &&
            pending.config.modifier === arenaEncounter.id &&
            pending.expedition === arenaExpedition
          )
            restored = takeArenaSuspension(localStorage, pending.id);
        } catch {}
      }
      bacta?.reset();
      arenaRun.reset(restored);
    }
    specialistMissions.reset(
      hero,
      !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null,
      mission.mode
    );
    if (huntRun) {
      huntRun.clues.forEach((found, i) => {
        relays[i].active = !found;
        relays[i].challengeComplete = true;
      });
      elapsed = huntRun.trace.seconds;
      kills = huntRun.trace.kills;
      combatStats.damageTaken = huntRun.trace.damage;
    }
    if (frontlineRun) {
      elapsed = frontlineRun.trace.seconds;
      kills = frontlineRun.trace.kills;
      combatStats.damageTaken = frontlineRun.trace.damage;
      const op = frontlineById(frontlineRun.config.operation),
        spot =
          frontlineRun.stage === 0
            ? layout.spawn
            : frontlineRun.stage === 1
              ? op.post
              : op.path.at(-1);
      actor.root.position.set(spot[0], 0, spot[1] + (frontlineRun.stage ? 5 : 0));
      if (frontlineRun.stage > 0) arrivalScene.skip();
      frontlineBattle.start(frontlineRun);
      navigator.clear();
      updateCamera(1);
    }
    if (fieldStory) {
      for (const r of relays) r.group.visible = false;
      uplink.visible = false;
      if (!saved) fieldStory.reset();
    }
    if (!saved) hunterTracking.reset();
    if (state === 'playing') update(0);
  }
  function requestPointer() {
    if (globalThis.navigator.userActivation && !globalThis.navigator.userActivation.isActive) {
      canvas.focus();
      return;
    }
    const result = canvas.requestPointerLock?.();
    result?.catch?.(() => {
      $('prompt').textContent = 'Click the battlefield to capture the mouse.';
    });
  }
  const showBattlePause = createBattlePause($('pause-panel'));
  function practiceSetupURL() {
    return (
      'hero-guide.html?' +
      new URLSearchParams({
        hero,
        planet: currentPlanet.id,
        drill: practiceDrill,
        practiceTarget,
        practiceLive: practiceLive ? '1' : '0',
      })
    );
  }
  function pause() {
    squadWheel.hidden = true;
    if (huntRun) {
      let notes = document.getElementById('hunt-pause-notes');
      if (!notes) {
        notes = document.createElement('details');
        notes.id = 'hunt-pause-notes';
        $('pause-controls').append(notes);
      }
      notes.replaceChildren();
      const summary = document.createElement('summary');
      summary.textContent = `Survey notes · ${huntRun.clues.filter(Boolean).length}/3`;
      notes.append(summary);
      huntRun.clues.forEach((found, i) => {
        if (found) {
          const p = document.createElement('p');
          p.textContent = huntContract.findings[i];
          notes.append(p);
        }
      });
    }
    $('current-controls').textContent = heroControlHints(hero, { blasterMode: actor.blasterMode });
    if (state !== 'playing') return;
    state = 'paused';
    bladeDuelUI.update(bladeDuel, 'player', true);
    jumpBuffer = 0;
    attackBuffer = null;
    keys.clear();
    mouseDown = aiming = false;
    $('pause-difficulty').value = difficulty.id;
    updatePauseSettings($('pause-panel'), true, false);
    showBattlePause(hero, {
      blasterMode: actor.blasterMode,
      cooldown: profile.cooldown * shipBonuses.cooldown,
      remaining: ability,
      energy,
    });
    controls.refreshHints($('pause-panel'));
    document.exitPointerLock?.();
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    escapeToggleUntil = performance.now() + 300;
    controls.cancel();
    $('pause-panel').hidden = true;
    requestPointer();
  }
  function finish(won, reason) {
    if (arenaRun && state === 'playing') {
      cancelWarmup();
      const cleared = arenaRun.finish();
      if (!practiceMode)
        reason = `Arena ended · ${cleared} waves cleared · ${kills} enemies defeated. ${reason}`;
    }
    if (state !== 'playing') return;
    if (bossBattle) {
      finishDuel(won, reason);
      return;
    }
    try {
      assertPlayerSession();
    } catch (error) {
      pause();
      $('pause-error').textContent = error.message;
      $('resume').disabled = $('restart').disabled = true;
      return;
    }
    if (frontlineRun) {
      if (won && crossModeStory) {
        try {
          crossModeSettled = completeStoryMode('frontline', frontlineRun, localStorage);
        } catch (error) {
          pause();
          $('pause-error').textContent = error.message;
          return;
        }
      }
      if (!won && !persistFrontline(frontlineBattle.stage, true)) return;
      frontlineBattle.stop();
    }
    moments.skip();
    if (
      won &&
      !frontlineRun &&
      !huntRun &&
      !arenaMode &&
      !tutorialLesson &&
      !isStoryRequest &&
      !isFreeplayRequest
    ) {
      try {
        const record = JSON.parse(localStorage.getItem('outer-rim-3d-record') || '{}');
        record[`${currentPlanet.id}:${hero}`] = {
          title: mission.title,
          kills,
          seconds: Math.round(elapsed),
        };
        localStorage.setItem('outer-rim-3d-record', JSON.stringify(record));
      } catch {
        /* Storage can be disabled; the mission still completes. */
      }
    }
    let storyResult = null;
    if (isStoryRequest) {
      try {
        storyResult = finishStory(
          won,
          {
            hp: Math.max(0, hp),
            time: elapsed,
            kills,
            stats: combatStats,
            maxHp,
            beacon: { hp: uplinkHP },
          },
          won ? undefined : hp <= 0 ? 'vitality' : uplinkHP <= 0 ? 'objective' : 'deadline'
        );
        storyRunActive = false;
      } catch (error) {
        reason = error.message;
      }
    }
    if (won) {
      checkpoint = null;
      if (!huntRun && !frontlineRun) clearBattleCheckpoint(checkpointContext());
    }
    if (won && tutorialLesson) tutorial.finish();
    state = 'ended';
    musicOutcome = won ? 'victory' : 'defeat';
    voices.emit(won ? 'win' : 'fail');
    mouseDown = aiming = false;
    document.exitPointerLock?.();
    renderBattleDebrief($('battle-debrief'), {
      practice: practiceMode,
      arena: arenaRun?.summary(),
      stats: combatStats,
      elapsed,
      kills,
      hp,
      maxHp,
      objectives: squadOperation.active
        ? squadOperation.stage + (won ? 1 : 0)
        : foundry.enabled
          ? foundry.completedStages + (won ? 1 : 0)
          : mission.mode === 'defence'
            ? beaconChallengeComplete || baseReadyToExtract()
              ? 1
              : 0
            : mission.mode === 'elimination'
              ? baseReadyToExtract()
                ? 1
                : 0
              : relays.filter((r) => !r.active).length,
      support: foundry.enabled ? foundry.snapshot().support : null,
      squad: squad.members,
      consequences: [
        squadOperation.report,
        squadOperation.active
          ? `${squadOperation.title}: ${squadOperation.rescued} stranded clones joined the squad.`
          : null,
        ambient.rescued
          ? `${ambient.rescued} non-combatants secured; their supplies supported the squad.`
          : null,
        sortie.breachOutcome
          ? `${sortie.breachOutcome.label}: ${sortie.breachOutcome.quiet ? 'alarm bypassed; reserves disrupted' : 'alarm triggered; reinforcements called'}.`
          : null,
        foundry.enabled && foundry.snapshot().support?.relay
          ? 'Foundry communications jammed.'
          : null,
        foundry.enabled && foundry.snapshot().support?.power
          ? 'Guardian power feed disabled.'
          : null,
        won && mission.mode === 'sabotage' ? 'Facility control systems disabled.' : null,
      ].filter(Boolean),
      won,
    });
    $('result').hidden = false;
    $('result').dataset.won = String(won);
    $('result').querySelector('a').hidden = !won || practiceMode || !!tutorialLesson;
    $('retry').textContent = !won && checkpoint ? 'Retry from checkpoint →' : 'Play again →';
    if (isFreeplayRequest) $('choose').textContent = 'Choose another mission →';
    $('result-label').textContent = won ? 'OPERATION COMPLETE' : 'OPERATION LOST';
    $('result-title').textContent = won ? 'Objective secured.' : 'The line has fallen.';
    $('result-copy').textContent =
      `${reason} ${kills} enemies neutralised · ${Math.floor(elapsed / 60)}m ${Math.floor(elapsed % 60)}s. Retry freely or choose the other mission.`;
    if (isFreeplayRequest && won) {
      $('result-copy').textContent = [
        storyChapter.routeOutcome,
        storyChapter.victory,
        'Freeplay complete. Your campaign is unchanged.',
      ]
        .filter(Boolean)
        .join(' ');
    }
    if (frontlineRun) {
      $('result-label').textContent = won ? 'FRONT SECURED' : 'SECTOR RETRY';
      $('result-title').textContent = frontlineById(frontlineRun.config.operation).name;
      $('result-copy').textContent =
        `${reason} ${frontlineRun.stage}/3 sectors secured · ${kills} enemies defeated · ${Math.round(elapsed)}s. ${crossModeStory ? (won && crossModeSettled ? (crossModeSettled.mode === 'story' ? 'The fleet story has advanced.' : 'Freeplay assignment complete.') : 'The fleet assignment awaits completion. Secured sectors are retained.') : 'Story progress is unchanged.'}`;
      $('retry').textContent = won ? 'Choose another operation' : 'Retry this sector';
      $('choose').textContent = crossModeStory ? 'Return to briefing' : 'Back to setup';
    }
    if (tutorialLesson) {
      $('result-label').textContent = won ? 'LESSON COMPLETE' : 'TRAINING RETRY';
      $('result-title').textContent = won ? tutorialLesson.title : 'Try the exercise again';
      $('result-copy').textContent = won
        ? tutorialIndex === tutorialLessons.length - 1
          ? 'Field training complete. Return to the menu or practise this lesson again. Your story save is unchanged.'
          : 'Continue to the next character and planet, or practise this lesson again. Your story save is unchanged.'
        : `${tutorialLesson.rescue ? reason + ' ' : ''}Training has unlimited retries. You can also skip a lesson from the pause menu.`;
      $('choose').textContent =
        tutorialIndex < tutorialLessons.length - 1 ? 'Next lesson →' : 'Finish training →';
    }
    if (isStoryRequest) {
      $('result-label').textContent = storyResult
        ? won
          ? 'CHAPTER SEALED'
          : 'MISSION FAILED'
        : 'RESULT NOT SAVED';
      $('result-copy').textContent = storyResult?.narrative || reason;
      $('retry').hidden = !storyResult?.canRetry;
      $('choose').textContent = won ? 'Continue the story →' : 'Return to campaign';
      if (!won && checkpoint && storyResult?.canRetry)
        $('result-copy').textContent +=
          ` Retry from ${checkpoint.foundry?.stage || 'your last checkpoint'}. ${checkpointPolicy}`;
    }
    if (hubSide) {
      try {
        if (shipParams.has('fleet')) {
          const result = settleFleetMission(
            won,
            undefined,
            undefined,
            squad.members.filter((unit) => unit.dead).map((unit) => unit.name)
          );
          if (!result) {
            $('result-label').textContent = 'FLEET SAVE CHANGED';
            $('result-copy').textContent =
              'This deployment was replaced or settled in another tab. No duplicate reward was applied. Return to the menu for your current fleet status.';
          }
          if (result?.mode === 'story') {
            const fleet = loadFleet();
            $('result-label').textContent = won
              ? 'FLEET CHAPTER COMPLETE'
              : 'MISSION FAILED · PROGRESS SAVED';
            $('result-title').textContent = won ? 'Chapter complete.' : 'Regroup and try again.';
            $('result-copy').textContent = won
              ? `${reason} The fleet story has advanced. Return to Story for the next character’s chapter.`
              : `${reason} Your completed fleet chapters are saved. Retry this mission or return to the menu; you can change difficulty at any time.`;
          }
        } else if (isStoryRequest && storyResult) recordCharacterReturn(storyChapter.id, hero, won);
      } catch {
        $('result-copy').textContent +=
          ' Fleet progress could not be saved. Keep this tab open and enable browser storage.';
      }
      $('choose').textContent = 'Back to menu';
      if (shipParams.has('fleet')) {
        $('retry').hidden = won || !canRetryFleetMission();
      }
    }
    if (!won) {
      $('retry').textContent = 'Retry level';
      $('choose').textContent = 'Back to menu';
    }
    if (arenaMode) {
      $('result-label').textContent = practiceMode
        ? 'PRACTICE COMPLETE'
        : arenaExpedition
          ? 'EXPEDITION / ' + (won ? 'COMPLETE' : 'ENDED')
          : 'ARENA / RUN COMPLETE';
      $('result-title').textContent = practiceMode
        ? drills[practiceDrill].name
        : `${arenaRun.cleared} waves cleared`;
      $('result-copy').textContent = practiceMode
        ? reason
        : `${reason} Your best run is saved. This run's upgrades reset on retry; story progress is unchanged.`;
      $('retry').textContent = practiceMode ? 'Repeat drill →' : 'New Arena run →';
      $('choose').textContent = modelLab ? 'Back to menu' : 'Change hero / setup';
      if (modelLab) {
        $('result-label').textContent = 'MODEL LAB';
        $('result-title').textContent = won ? 'Duel won' : 'Duel ended';
        $('retry').textContent = 'Replay duel →';
      }
    }
    if (huntRun) {
      const board = $('result').querySelector('a');
      board.hidden = false;
      board.href = shipReturnURL(huntBoardURL(), hero);
      board.textContent = 'View character field assignments';
      $('retry').hidden = won;
      $('choose').classList.add('primary');
      $('result-label').textContent = won ? 'SURVEY COMPLETE' : 'SURVEY INTERRUPTED';
      $('result-title').textContent = won ? 'The lair is located.' : 'Regroup at the rendezvous.';
      $('choose').textContent = won ? 'Enter the lair →' : 'Return to Hunt board';
      $('result-copy').textContent = won
        ? 'All three fresh signs are recorded. Meet your partner for the full lair battle.'
        : 'Examined signs remain recorded. Resume the survey from the Hunt board.';
      if (won)
        try {
          huntRun = enterHuntLair(localStorage, huntRun.id, {
            seconds: elapsed,
            damage: combatStats.damageTaken,
            kills,
          });
        } catch (error) {
          $('result-label').textContent = 'SURVEY NOT SAVED';
          $('result-copy').textContent = error.message;
          $('choose').textContent = 'Return to Hunt board';
        }
    }
    if (won && !tutorialLesson && !arenaMode) {
      squadOperation.celebrate();
      keys.clear();
      $('result').hidden = true;
      $('hud').hidden = true;
      for (const relay of relays) {
        relay.core.material.emissive.set('#20352f');
        relay.ring.material.emissive.set('#20352f');
      }
      missionEnding.start({
        allies: [...squad.members, ...(squadOperation.escort ? [squadOperation.escort] : [])],
        civilians: ambient.civilians,
        player: actor,
        separatist: mission.enemyFaction === 'republic',
        shutdown: mission.mode === 'sabotage',
      });
    }
  }
  document.querySelectorAll('[data-hero]').forEach((button) =>
    button.addEventListener('click', () => {
      select(button.dataset.hero);
      offerCheckpoint();
    })
  );
  $('deploy').onclick = start;
  $('resume-checkpoint').onclick = () => start(true);
  $('retry').onclick = () => {
    if (frontlineRun) {
      if (frontlineRun.stage === 3) location.href = shipReturnURL(frontlineBoardURL(), hero);
      else start();
      return;
    }
    if (practiceMode) {
      start();
      return;
    }
    if (!shipParams.has('fleet')) {
      start(true);
      return;
    }
    try {
      location.href = retryFleetMission(
        { easy: 'story', medium: 'standard', hard: 'master', nightmare: 'nightmare' }[difficulty.id]
      );
    } catch (error) {
      $('result-copy').textContent = error.message;
      $('retry').hidden = !canRetryFleetMission();
    }
  };
  $('restart').onclick = () => {
    if (frontlineRun) {
      if (frontlineBattle.save()) start();
      return;
    }
    if (bossBattle) {
      duelMatch.reset();
      start();
      return;
    }
    start();
  };
  $('return-ship').onclick = () => {
    if (state !== 'paused') return;
    if (frontlineRun) {
      const saved = frontlineBattle.save();
      if (saved) location.href = 'index.html';
      return;
    }
    if (practiceMode) {
      location.href = 'index.html';
      return;
    }
    if (!bossBattle && !tutorialLesson) {
      saveCheckpoint();
      state = 'playing';
      finish(false, 'Returned to the menu before completing the operation.');
    }
    if (state === 'paused' && !bossBattle && !tutorialLesson) return;
    location.href = 'index.html';
  };
  $('resume').onclick = resume;
  $('pause').onclick = pause;
  $('skip-lesson').hidden = !tutorialLesson;
  $('skip-lesson').onclick = () => {
    location.href = tutorialURL(tutorialIndex + 1);
  };
  $('choose').onclick = () => {
    if (frontlineRun) {
      location.href = shipReturnURL(frontlineBoardURL(), hero);
      return;
    }
    if (huntRun) {
      location.href =
        huntRun.stage === 'lair' ? huntLairURL(huntRun) : shipReturnURL(huntBoardURL(), hero);
      return;
    }
    if (practiceMode) {
      location.href = modelLab ? 'index.html' : practiceSetupURL();
      return;
    }
    if (arenaMode) {
      location.href = shipReturnURL(
        arenaSetupURL(hero, currentPlanet.id, difficulty.id, true, arenaEncounter.id),
        hero
      );
      return;
    }
    if (bossBattle) {
      location.href = duelMenuURL();
      return;
    }
    if (hubSide || $('result').dataset.won === 'false') {
      location.href = 'index.html';
      return;
    }
    if (tutorialLesson) {
      location.href = tutorialURL(tutorialIndex + 1);
      return;
    }
    if (isFreeplayRequest) {
      location.href = 'freeplay.html';
      return;
    }
    if (isStoryRequest) {
      location.href = storyDestination();
      return;
    }
    state = 'menu';
    clearTransient();
    $('result').hidden = $('hud').hidden = true;
    $('briefing').hidden = false;
  };
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (missionEnding.active && ['Enter', 'Escape', 'Space'].includes(event.code)) {
      event.preventDefault();
      missionEnding.skip();
      return;
    }
    if (event.code === 'Enter' && moments.active && state === 'playing') {
      event.preventDefault();
      moments.skip();
      return;
    }
    if (event.code === 'Enter' && arrivalScene.active && state === 'playing') {
      event.preventDefault();
      arrivalScene.skip();
      return;
    }
    if (event.code === 'Enter' && foundry.cinematic && state === 'playing') {
      event.preventDefault();
      foundry.skip();
      return;
    }
    const code = event.gamepad ? event.code : controls.code(event.code);
    if (code && state === 'playing') event.preventDefault();
    if (event.code === 'Escape') {
      if (event.repeat) {
        event.preventDefault();
        return;
      }
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      return;
    }
    if (state !== 'playing' || foundry.cinematic || arrivalScene.active || moments.active) return;
    if (!code) return;
    keys.add(code);
    if (event.repeat) return;
    if (code === 'KeyF') interactionTap = true;
    if (code === 'KeyM') {
      tacticalMap.toggle();
      tutorial.event('map');
    }
    if (code === 'KeyJ' && squad.active) {
      squadWheel.hidden = !squadWheel.hidden;
      const choices = ['Rally', 'Hold', 'Focus', 'Flank'];
      [...squadWheel.children].forEach(
        (item, i) => (item.textContent = controls.key('Digit' + (i + 1)) + ' · ' + choices[i])
      );
    }
    if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(code)) {
      squadWheel.hidden = true;
      const target = aimedEnemy();
      squad.command(code, target);
      if (code !== 'Digit4' && (code !== 'Digit3' || target))
        tutorial.event({ Digit1: 'rally', Digit2: 'hold', Digit3: 'focus' }[code]);
    }
    if (code === 'Space' && !tryJump()) jumpBuffer = 0.14;
    if (code === 'KeyR' && !meleeEquipped()) beginReload();
    if (code === 'KeyE') useAbility();
    if (code === 'KeyP') resetPlayerPosition();

    if (code === 'KeyT' && !keys.has('KeyF'))
      targeting.toggle(yaw, isSaberHero(hero) && !(hero === 'vizsla' && actor.blasterMode));
    if (code === 'KeyC') {
      const name = groundCamera.cycle();
      showCameraLabel(
        name + ' camera' + (aiming || targeting.target ? ' · after aim or lock' : '')
      );
    }
    if (code === 'KeyV') {
      shoulderSide *= -1;
      showCameraLabel(shoulderSide > 0 ? 'Right shoulder' : 'Left shoulder');
    }
  });
  addEventListener('keyup', (event) => {
    const code = event.gamepad ? event.code : controls.code(event.code);
    keys.delete(code);
    if (code === 'Space' && velocityY > 3.5 && !(hasFloatJump(hero) && jumps === 2))
      velocityY = Math.max(3.5, velocityY * 0.65);
  });
  function meleeEquipped() {
    return (profile.force || profile.melee) && !(hero === 'vizsla' && actor.blasterMode);
  }
  const specialistMissions = createSpecialistMissions(scene, {
    relays,
    members: () => commandos.members,
    position: () => actor.root.position,
    available: (r) => battleObjectives.available(r),
  });
  addEventListener('pagehide', () => specialistMissions.dispose(), { once: true });
  if (!arenaMode && !bossBattle && !tutorialLesson && !mission.boss) {
    sideRoutes = createMapSideRoutes(scene, currentPlanet, terrain, obstacles, layout, {
      vantage: !['assault', 'elimination'].includes(mission.mode),
      addVantage: (x, z, h) => frontier.addVantage(x, z, h),
    });
    navigator.clear();
    addEventListener('pagehide', () => sideRoutes.dispose(), { once: true });
  }
  const huntSigns = createHuntSigns(relays, storyTrailProfile || huntContract, obstacles);
  if (storyTrailProfile) relays.forEach((r, i) => (r.name = storyTrailProfile.clues[i]));
  addEventListener('pagehide', () => huntSigns.dispose(), { once: true });
  fieldHospital = createFieldHospital(
    scene,
    relays,
    obstacles,
    !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null,
    releaseActor
  );
  addEventListener('pagehide', () => fieldHospital.dispose(), { once: true });
  engineeringYard = createEngineeringYard(
    scene,
    relays,
    obstacles,
    !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null,
    { complete: completeRelay, notice: combatNotice, sound: () => combatSound.play('decode') }
  );
  addEventListener('pagehide', () => engineeringYard.dispose(), { once: true });
  breachingYard = createBreachingYard(
    scene,
    relays,
    obstacles,
    !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null,
    {
      complete: completeRelay,
      release: releaseActor,
      sound: (point) => {
        combatSound.play('explosion', point);
        ambient.gunfire(point);
      },
    }
  );
  addEventListener('pagehide', () => breachingYard.dispose(), { once: true });
  const storyTrail = createStoryTrailMission(
    scene,
    relays,
    storyTrailProfile ? storyChapter?.id : null,
    {
      enemies: () => enemies,
      spawn,
      complete: completeRelay,
      available: (r) => battleObjectives.available(r),
      notice: combatNotice,
      sound: (type) => combatSound.play(type),
      release: releaseActor,
      safe: (p) => !blocked(p.x, p.z, 0.5, p.y) && terrain.floorAt(p.x, p.z, 0.5) !== null,
    }
  );
  addEventListener('pagehide', () => storyTrail.dispose(), { once: true });
  function medicalTarget() {
    return triageTarget(
      actor,
      [...fieldHospital.patients, ...storyTrail.patients, ...squad.members],
      (a, b) =>
        clearDamageLine(
          a.clone().add(new THREE.Vector3(0, 1.4, 0)),
          b.clone().add(new THREE.Vector3(0, 1.4, 0))
        ),
      { hp, maxHp }
    );
  }
  const hunterTracking = createHunterTracking(
    scene,
    relays,
    huntRun ? 'hunt' : !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null,
    {
      storyTrail: !!storyTrailProfile,
      trail: storyTrailProfile?.trail || huntContract?.trail,
      findings: storyTrailProfile?.findings || huntContract?.findings,
      start: new THREE.Vector3(layout.spawn[0], 0, layout.spawn[1]),
      player: () => actor.root.position,
      enemies: () => enemies,
      spawn,
      safe: (p) => !blocked(p.x, p.z, 0.55, p.y) && terrain.floorAt(p.x, p.z, 0.55) !== null,
      direction: (from, to) => navigator.direction(from, to),
      clear: clearShot,
      notice: combatNotice,
    }
  );
  addEventListener('pagehide', () => hunterTracking.dispose(), { once: true });
  precisionEncounter = createPrecisionEncounter(
    scene,
    relays,
    obstacles,
    frontier,
    !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null
  );
  addEventListener('pagehide', () => precisionEncounter.dispose(), { once: true });
  const aerialRescue = createAerialRescue(
    scene,
    relays,
    frontier,
    !arenaMode && !bossBattle && !tutorialLesson ? storyChapter?.id : null
  );
  addEventListener('pagehide', () => aerialRescue.dispose(), { once: true });
  const medicalPacks = createStoryMedicalPacks(scene, {
    enabled: () => isStoryRequest && !tutorialLesson && !bossBattle && !foundry.enabled,
    spawn: () => layout.spawn,
    exit: () => layout.exit,
    floor: (x, z) => terrain.floorAt(x, z, 1),
    safe: (x, z, y) => !blocked(x, z, 1, y, playerHeight()),
    heal: () => {
      hp = Math.min(maxHp, hp + 30);
      combatNotice('MEDICAL CACHE · +30 HP');
      medicalCheckpointPending = true;
    },
  });
  let medicalCheckpointPending = false;
  const stillness = createStillnessTracker();
  const safeTrail = [];
  let lastSafeSample = 0;
  function resetPlayerPosition() {
    if (keys.has('KeyF') || bossBattle || fieldChallenges.active || hp <= 0) return;
    const origin = actor.root.position.clone();
    const destination = findUnstuckPosition(origin, {
      history: safeTrail,
      floor: (x, z) => terrain.floorAt(x, z, 0.65),
      blocked: (x, z, y) =>
        blocked(x, z, 0.75, y, playerHeight()) ||
        enemies.some(
          (e) =>
            !e.dead &&
            Math.hypot(e.root.position.x - x, e.root.position.z - z) <
              (e.arenaGiant ? e.arenaGiant.radius * 0.65 + 0.8 : 1.5)
        ),
      clear: (a, b) => {
        const distance = Math.hypot(b.x - a.x, b.z - a.z);
        for (let i = 1; i <= Math.ceil(distance / 0.25); i++) {
          const t = i / Math.ceil(distance / 0.25),
            x = a.x + (b.x - a.x) * t,
            z = a.z + (b.z - a.z) * t,
            y = a.y + (b.y - a.y) * t;
          const supported = terrain.floorAt(x, z, 0.5);
          if (supported === null || Math.abs(supported - y) > 0.65) return false;
          if (
            obstacles.some(
              (o) =>
                obstacleActive(o) &&
                !overlapsBody(o, a.x, a.z, 0.45, a.y, playerHeight()) &&
                overlapsBody(o, x, z, 0.45, y, playerHeight())
            )
          )
            return false;
        }
        return true;
      },
    });
    if (!destination) {
      combatNotice('NO NEARBY SAFE GROUND · move toward an open route and try P again');
      return;
    }
    actor.root.position.set(
      destination.x,
      terrain.floorAt(destination.x, destination.z),
      destination.z
    );
    velocityY = jumps = jumpBuffer = evadeTime = jetTime = 0;
    actor.flipElapsed = null;
    poseJumpFlip(actor.flipPivot, null);
    stillness.reset(actor.root.position);
    $('unstuck-hint').hidden = true;
    updateCamera(1);
    combatNotice('POSITION RESET · progress and health preserved');
  }
  function tryJump() {
    if (bladeDuel) return;
    if (bossBattle && duelCountdown > 0) return false;
    if (keys.has('KeyF') || jumps >= jumpLimit(hero, profile.force)) return false;
    velocityY = jumpSpeed(hero, profile.force, jumps + 1);
    jumps++;
    tutorial.event(jumps === 2 ? 'double' : 'jump');
    coyote = 0;
    jumpBuffer = 0;
    if (jumps === 2) {
      const direction = controllerMovement(
        Number(keys.has('KeyD')) - Number(keys.has('KeyA')),
        Number(keys.has('KeyS')) - Number(keys.has('KeyW'))
      );
      const pose = secondJumpPresentation(hero, { x: direction.x, z: direction.z });
      actor.flipElapsed = pose.elapsed;
      actor.flipAxis = pose.axis;
      pulse(actor.root.position.clone(), '#91d7ff', 1.5);
    }
    return true;
  }
  function combatNotice(text) {
    // Combat controllers retain this callback; centre-screen text warnings are retired.
  }

  addEventListener('blur', pause);
  document.addEventListener('pointerlockchange', () => {
    $('pause').hidden = !!document.pointerLockElement;
    if (
      !document.pointerLockElement &&
      state === 'playing' &&
      !bladeDuel &&
      performance.now() >= escapeToggleUntil
    )
      pause();
  });
  canvas.addEventListener(
    'wheel',
    (event) => {
      if (
        state !== 'playing' ||
        !targeting.target ||
        keys.has('KeyF') ||
        event.ctrlKey ||
        event.metaKey
      )
        return;
      event.preventDefault();
      targeting.cycle(yaw, event.deltaY);
    },
    { passive: false }
  );
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('mousedown', (event) => {
    if (state === 'playing' && moments.active) {
      moments.skip();
      return;
    }
    if (state === 'playing' && arrivalScene.active) {
      arrivalScene.skip();
      return;
    }
    if (state !== 'playing' || foundry.cinematic || arrivalScene.active || moments.active) return;
    if (document.pointerLockElement !== canvas && !event.gamepad) {
      requestPointer();
      return;
    }
    if (event.button === 0) {
      mouseDown = true;
      requestAttack();
    }
    if (event.button === 2) {
      if (
        !aiming &&
        canSaberGuard(hero, actor.blasterMode) &&
        parryRecovery <= 0 &&
        !keys.has('KeyF')
      ) {
        parryWindow = 0.22;
        parryRecovery = 0.45;
      }
      aiming = true;
    }
  });
  addEventListener('mouseup', (event) => {
    if (event.button === 0) mouseDown = false;
    if (event.button === 2) aiming = false;
  });
  addEventListener('mousemove', (event) => {
    if (
      state !== 'playing' ||
      arrivalScene.active ||
      (document.pointerLockElement !== canvas && !event.gamepad)
    )
      return;
    if (aiming && actor.blade) saber.mouse(event.movementX, event.movementY);
    if (!targeting.target)
      yaw -= event.movementX * 0.0025 * (event.gamepad ? 1 : preferences.sensitivity);
    pitch = THREE.MathUtils.clamp(
      pitch +
        event.movementY *
          0.002 *
          (event.gamepad ? 1 : preferences.sensitivity) *
          (!event.gamepad && preferences.invertY ? -1 : 1),
      -0.45,
      0.85
    );
  });
  function spawn(x, z, kind = 'droid') {
    const arenaHero =
      (arenaMode || frontlineRun) && kind.startsWith('arena-hero-') ? kind.slice(11) : null;
    const enemy = arenaHero
      ? prepareDuel(createActor(arenaHero, scene, { artManifest }), arenaHero)
      : bossBattle && kind === `boss-duel-${bossBattle.enemy}`
        ? prepareDuel(createActor(bossBattle.enemy, scene), bossBattle.enemy)
        : createActor(kind, scene);
    // Reinforcement routes may overlap a theatre's cover. Find a free arrival point.
    const arrivalBlocked = (a, b, r) => blocked(a, b, r) || precisionEncounter?.spawnBlocked(a, b);
    let arrivalX = x,
      arrivalZ = z;
    for (
      let attempt = 0;
      (arrivalBlocked(arrivalX, arrivalZ, 0.7) ||
        terrain.floorAt(arrivalX, arrivalZ, 0.6) === null) &&
      attempt < 80;
      attempt++
    ) {
      const angle = attempt * 2.4,
        radius = 1 + attempt * 0.3;
      arrivalX = THREE.MathUtils.clamp(x + Math.cos(angle) * radius, -47, 47);
      arrivalZ = THREE.MathUtils.clamp(z + Math.sin(angle) * radius, -51, 41);
    }
    if (
      terrain.floorAt(arrivalX, arrivalZ, 0.4) === null ||
      arrivalBlocked(arrivalX, arrivalZ, 0.6)
    ) {
      [arrivalX, arrivalZ] =
        layout.encounters.find(
          ([a, b]) => terrain.floorAt(a, b, 0.6) !== null && !arrivalBlocked(a, b, 0.7)
        ) || layout.spawn;
    }
    if (!modelLab && (bossBattle || arenaMode || frontlineRun) && enemy.duelHero) {
      [arrivalX, arrivalZ] =
        layout.duelSpawns?.[1] ||
        findDuelSpawn(actor.root.position, layout.heading, terrain.floorAt, blocked, (point) =>
          clearShot(actor.root.position, new THREE.Vector3(point.x, 0, point.z))
        );
    }
    enemy.root.position.set(arrivalX, 0, arrivalZ);
    if (enemy.duelHero)
      enemy.root.rotation.y = Math.atan2(
        arrivalX - actor.root.position.x,
        arrivalZ - actor.root.position.z
      );
    enemyTactics.prepare(enemy);
    equipEnemyReadability(enemy);
    if (tutorialLesson) {
      enemy.hp = Math.min(enemy.hp, enemy.objectiveBoss ? 420 : 55);
      enemy.training = true;
    }
    enemy.hp *= bossBattle && !enemy.duelHero ? 0.65 : difficulty.enemyHealth;
    enemy.maxHp = enemy.hp;
    enemy.cooldown = 1 + Math.random();
    enemies.push(enemy);
    return enemy;
  }
  function aimedEnemy() {
    const point = aimPoint();
    return enemies
      .filter((e) => !e.dead && clearShot(actor.root.position, e.root.position))
      .sort(
        (a, b) =>
          a.root.position.distanceToSquared(point) - b.root.position.distanceToSquared(point)
      )
      .find((e) => e.root.position.distanceTo(point) < 3);
  }
  function spawnDebris(position, source = null) {
    const chunk = source
      ? source.clone(true)
      : mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), material('#6c665c'), scene);
    if (source) {
      source.updateWorldMatrix(true, false);
      source.getWorldPosition(chunk.position);
      source.getWorldQuaternion(chunk.quaternion);
      source.getWorldScale(chunk.scale);
      scene.add(chunk);
      chunk.traverse((o) => {
        if (o.geometry) o.geometry = o.geometry.clone();
        if (o.material)
          o.material = Array.isArray(o.material)
            ? o.material.map((m) => m.clone())
            : o.material.clone();
      });
    } else chunk.position.copy(position).y += 0.5 * 19 * 1.5 ** 2 + 3 * 1.5;
    effects.push({
      mesh: chunk,
      life: source ? 1.5 : 2,
      max: source ? 1.5 : 2,
      size: 1,
      fixed: true,
      debris: true,
      velocity: new THREE.Vector3(Math.random() * 2 - 1, source ? 3 : -3, Math.random() * 2 - 1),
    });
  }
  function pulse(position, color, size = 1) {
    const vertices = [];
    for (let i = 0; i < 20; i++) {
      const direction = new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.35,
        Math.random() - 0.5
      ).normalize();
      vertices.push(
        direction.x * 0.45,
        direction.y * 0.45,
        direction.z * 0.45,
        direction.x,
        direction.y,
        direction.z
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const object = new THREE.LineSegments(
      geometry,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );
    object.position.copy(position);
    scene.add(object);
    const life = size < 0.4 ? 0.12 : 0.4;
    effects.push({ mesh: object, life, max: life, size });
  }
  const soundCaptions = createSoundCaptions();
  const offscreenThreats = createOffscreenThreats();
  const arenaAttackSchedule = createArenaAttackSchedule();
  const impacts = createImpactEffects(scene);
  addEventListener('pagehide', () => impacts.dispose(), { once: true });
  const meleeContact = createMeleeContact(scene);
  addEventListener('pagehide', () => meleeContact.dispose(), { once: true });
  const combatPresentation = createCombatPresentation(scene, camera, staticMeshes);
  const commandos = createCommandoSquad(scene, {
    player: () => actor,
    yaw: () => yaw,
    active: () => hero === 'commandos' && state === 'playing',
    safe: (x, z) => !blocked(x, z, 0.55) && terrain.floorAt(x, z, 0.55) !== null,
    fire: fireBolt,
    dispose: releaseActor,
  });
  addEventListener('pagehide', () => commandos.dispose(), { once: true });
  const tacticalScan = createTacticalScan(scene);
  addEventListener('pagehide', () => tacticalScan.dispose(), { once: true });
  const cloneWarsAbilities = createCloneWarsAbilities({
    scan: (targets) =>
      tacticalScan.start([
        ...targets,
        ...relays.filter((r) => r.active && r.group.position.distanceTo(actor.root.position) < 24),
      ]),
    reviveCommandos: () => {
      combatSound.play('revive');
      return commandos.revive();
    },
    ricochet: () => combatSound.play('ricochet'),
    launch: () => {
      velocityY = Math.max(velocityY, 9);
      jumps = 1;
    },
    throwAim: aimPoint,
    throwClear: (a, b) => {
      if (!wreckingCorridorClear(a, b, obstacles)) return false;
      const delta = new THREE.Vector3().subVectors(b, a),
        length = delta.length();
      if (length < 0.0001) return true;
      raycaster.set(a, delta.divideScalar(length));
      raycaster.far = length + 0.01;
      const hit = raycaster
        .intersectObjects(staticMeshes(), false)
        .some((h) => h.distance > 0.01 && h.distance <= length + 0.01);
      raycaster.far = Infinity;
      return !hit;
    },
    breach: (point) => breachingYard.strike(point),
    throwFrame: (a) => {
      if (signatureEvent?.hero === 'wrecker') {
        signatureEvent.rockPoint = a.point;
        signatureEvent.rockAge = a.elapsed;
        signatureEvent.rockHit = a.hit;
      }
    },
    supportDuration: () => 5 + (arenaRun?.bonuses.supportTime || 0),
    engineer: () =>
      frontlineBattle?.repairWithProbe(actor.root.position, (a, b) =>
        clearDamageLine(
          a.clone().add(new THREE.Vector3(0, 1.4, 0)),
          b.clone().add(new THREE.Vector3(0, 1.4, 0))
        )
      ) ||
      engineeringYard.assist(actor.root.position, (a, b) =>
        clearDamageLine(
          a.clone().add(new THREE.Vector3(0, 1.4, 0)),
          b.clone().add(new THREE.Vector3(0, 2.7, 0))
        )
      ),
    probeShot: (target, precise = false) => {
      if (signatureEvent) {
        recordAbilityOutcome(signatureEvent, {
          success: true,
          target: target.clone().add(new THREE.Vector3(0, precise ? 0 : 1.2, 0)),
        });
        signatureEvent.probePulseAt = signatureEvent.elapsed;
      }
      combatSound.play('lightning', target);
    },
    triage: () => {
      const target = medicalTarget();
      if (!target) return null;
      const amount = target.self ? Math.min(maxHp - hp, target.amount) : applyAllyTriage(target);
      if (target.self) hp += amount;
      if (amount > 0) {
        const relay = fieldHospital.relayFor(target.unit);
        if (relay?.active) completeRelay(relay);
        combatSound.play('heal');
      }
      return amount > 0
        ? {
            success: true,
            target: target.unit.root.position,
            targetActor: target.unit,
            name: target.self ? 'SELF' : target.unit.name || 'ALLY',
          }
        : null;
    },
    maxHealth: () => maxHp,
    recentlyHurt: () => regenDelay > Math.max(0, regenerationDelay - 2),
    regrowSound: () => combatSound.play('regrow'),
    aimedShot: (targets) => {
      if (signatureEvent) {
        signatureEvent.shotTargets = targets;
        if (targets[0]) signatureEvent.target = targets[0];
        signatureEvent.origin = {
          x: actor.root.position.x,
          y: actor.root.position.y,
          z: actor.root.position.z,
        };
        signatureEvent.shotElapsed = 0;
        if (hero === 'crosshair') {
          let length = 0,
            previous = actor.root.position.clone().add(new THREE.Vector3(0, 1.35, 0));
          for (const target of targets) {
            length += previous.distanceTo(target);
            previous = target;
          }
          signatureEvent.duration = Math.max(signatureEvent.duration, length / 150 + 0.15);
        }
        combatSound.play('blaster');
      }
    },
    feedback: (result) => recordAbilityOutcome(signatureEvent, result),
    swapWeapon: () => {
      saberPending = false;
      attackBuffer = null;
      attack = 0;
      setVizslaWeapon(actor, !actor.blasterMode);
      aiming = false;
      targeting.reset();
      combatNotice(
        actor.blasterMode
          ? 'BLASTER EQUIPPED · R RELOAD · E DARKSABER'
          : 'DARKSABER EQUIPPED · E BLASTER'
      );
    },
    meditate: (dt) => {
      for (const u of squad.members)
        if (!u.down && !u.dead && u.root.position.distanceTo(actor.root.position) < 14) {
          u.cooldown = Math.max(0, u.cooldown - dt * 0.4);
          u.stun = Math.max(0, (u.stun || 0) - dt);
        }
    },
    actor: () => actor,
    enemies: () => enemies,
    yaw: () => yaw,
    forward: () => new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)),
    clear: (a, b) =>
      clearDamageLine(
        a.clone().add(new THREE.Vector3(0, 1.4, 0)),
        b.clone().add(new THREE.Vector3(0, 1.4, 0))
      ),
    damage: (e, n, options) =>
      damageEnemy(e, n * (hero === 'echo' ? arenaRun?.bonuses.supportDamage || 1 : 1), options),
    rocket: (target, life) => {
      actor.root.updateMatrixWorld(true);
      const origin = actor.weapon
        ? actor.weapon.getWorldPosition(new THREE.Vector3())
        : actor.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
      effects.push(createCodyRocket(scene, origin, target, life));
    },
    explosion: (point) => {
      combatSound.play('explosion', point);
      impacts.blast(point, 1.1);
    },
    exert: (amount) => {
      hp = Math.max(1, hp - amount);
    },
    divert: (point, seconds) => {
      concealment = seconds;
      lurePoint = point;
      lureTime = seconds;
    },
    pulse,
    notice: combatNotice,
    heal: (amount) => {
      hp = Math.min(maxHp, hp + amount);
    },
    energy: (amount) => {
      energy = Math.min(100, energy + amount);
    },
    gunfire: (origin) => {
      ambient.gunfire(origin);
      hunterTracking.noise(origin);
    },
  });
  const bacta =
    arenaMode && !practiceMode ? createBactaDrop(scene, terrain.floorAt, blocked) : null;
  const arenaArrivalHistory = [];
  const arenaRun = arenaMode
    ? (practiceMode ? createCombatPractice : createSurvivalArena)({
        suspendRun: (data) => {
          assertPlayerSession();
          storeArenaSuspension(localStorage, {
            ...data,
            version: 1,
            id: crypto.randomUUID(),
            config: {
              hero,
              map: currentPlanet.id,
              difficulty: difficulty.id,
              modifier: arenaEncounter.id,
            },
            expedition: arenaExpedition,
            player: {
              hp,
              energy,
              ammo,
              ability,
              reload,
              elapsed,
              kills,
              stats: { ...combatStats },
              squad: commandos.snapshot(),
            },
          });
        },
        suspendExit: () => {
          state = 'arena-suspended';
          location.href = 'index.html';
        },
        restorePlayer: (saved) => {
          hp = Math.max(1, Math.min(maxHp, saved.hp));
          energy = saved.energy;
          ammo = Math.min(profile.magazine || 24, saved.ammo);
          ability = saved.ability;
          reload = saved.reload;
          elapsed = saved.elapsed;
          kills = saved.kills;
          combatStats = { ...saved.stats };
          commandos.restore(saved.squad);
        },
        expedition: arenaExpedition,
        complete: () => finish(true, 'Expedition complete. Gorog and its escort defeated.'),
        practice: {
          hero,
          planet: currentPlanet.id,
          target: practiceTarget,
          live: practiceLive,
          drill: practiceDrill,
          labRivals: modelLab ? labRivals : null,
        },
        completePractice: (result) => finish(true, result),
        practicePoint: (lateral = 0) => {
          const distance = modelLab
            ? 6
            : practiceTarget === 'rival' || practiceTarget === 'duelist'
              ? 5
              : 9;
          return freeArrival(
            actor.root.position
              .clone()
              .add(
                new THREE.Vector3(
                  -Math.sin(yaw) * distance + Math.cos(yaw) * lateral,
                  0,
                  -Math.cos(yaw) * distance - Math.sin(yaw) * lateral
                )
              )
          );
        },
        stats: () => combatStats,
        resetStats: () => {
          combatStats = {
            shots: 0,
            hits: 0,
            blasterHits: 0,
            precisionHits: 0,
            parries: 0,
            damageTaken: 0,
          };
        },
        family: () => arenaHeroFamily(hero),
        allowed: (perk) => arenaPerkAllowed(hero, perk),
        difficulty: () => difficulty.id,
        rosters: arenaRosters,
        player: () => actor.root.position,
        time: () => elapsed,
        kills: () => kills,
        assertSession: assertPlayerSession,
        modifier: () => arenaEncounter.id,
        key: () =>
          arenaRecordKey(hero, currentPlanet.id, difficulty.id, arenaEncounter.id, arenaExpedition),
        living: () => enemies.filter((e) => !e.dead),
        notice: combatNotice,
        prepareGiant(id) {
          const beast = kaijus.find((b) => b.id === id);
          const defer = (task) =>
            window.requestIdleCallback
              ? window.requestIdleCallback(task, { timeout: 750 })
              : setTimeout(task, 60);
          warmup = defer(() => {
            nextGiant = prepareArenaGiant(beast, scene, camera);
            warmup = defer(() => {
              warmup = null;
              warmGiantGraphics(
                nextGiant.rig,
                scene,
                camera,
                renderer,
                preferences.quality === 'high'
              );
            });
          });
        },
        clearRound: () => {
          arenaAttackSchedule.reset();
          clearTransient();
          relays.forEach((r) => (r.group.visible = false));
          uplink.visible = false;
          extraction.visible = false;
          ambient.civilians.forEach((c) => {
            c.root.visible = false;
            c.collider.disabled = true;
          });
        },
        recover: (health, power) => {
          hp = Math.min(maxHp, hp + health);
          energy = Math.min(100, energy + power);
        },
        apply: (b, prior, id) => {
          const base = heroes[hero];
          profile = {
            ...base,
            speed: base.speed * b.speed,
            cost: base.cost * b.cost,
            cooldown: base.cooldown * b.cooldown,
            swing: base.swing * b.haste,
            ...(base.fireInterval ? { fireInterval: base.fireInterval * b.haste } : {}),
          };
          if (id === 'reset') {
            maxHp = Math.round(((base.health || 100) + heroLevel * 8) * difficulty.health);
            hp = maxHp;
          } else {
            maxHp += b.health - prior.health;
            hp = Math.min(maxHp, hp + b.health - prior.health);
          }
          if (id === 'recovery') hp = Math.min(maxHp, hp + 35);
          if (id === 'reserve') energy = 100;
          if (id === 'lifeline') {
            hp = maxHp;
            energy = 100;
            ability = 0;
          }
          if (id === 'supplies') {
            reload = 0;
            ammo = profile.magazine || 24;
            hp = Math.min(maxHp, hp + 18);
            energy = Math.min(100, energy + 25);
          }
          commandos.setTraining(b.supportHealth, b.supportDamage);
          $('health').max = maxHp;
        },
        reload: () => {
          ammo = profile.magazine || 24;
          reload = 0;
          combatSound.play('reload');
          combatNotice('SALVAGED MAGAZINE · RELOADED');
        },
        suspend: () => {
          combatSound.play('order');
          voices.emit('objective');
          state = 'arena-upgrade';
          keys.clear();
          mouseDown = aiming = false;
          document.exitPointerLock?.();
        },
        resume: () => {
          state = 'playing';
          previous = performance.now();
          requestPointer();
        },
        arrival: (member) => {
          const radius =
            member.type === 'kaiju' ? kaijus.find((b) => b.id === member.id)?.bodyRadius || 1 : 1;
          const point = chooseArenaArrival(
            layout,
            [actor.root.position],
            enemies.filter((e) => !e.dead).map((e) => e.root.position),
            (p) => !blocked(p.x, p.z, radius) && terrain.floorAt(p.x, p.z, radius) !== null,
            arenaArrivalHistory
          );
          return point
            ? new THREE.Vector3(point.x, 0, point.z)
            : freeArrival(new THREE.Vector3(0, 0, -30));
        },
        warn: (p) => {
          pulse(p.clone().add(new THREE.Vector3(0, 0.1, 0)), '#e9bc79', 2);
          combatNotice('ARENA · HOSTILE ARRIVAL IN TWO SECONDS');
        },
        spawn: (member, p, plan) => {
          const e =
            member.type === 'kaiju'
              ? {}
              : spawn(p.x, p.z, member.type === 'hero' ? 'arena-hero-' + member.id : member.id);
          if (member.type === 'kaiju') {
            const prepared = nextGiant?.rig.beast.id === member.id ? nextGiant : null;
            if (prepared) nextGiant = null;
            cancelWarmup();
            const beast = kaijus.find((b) => b.id === member.id);
            const giant = createArenaGiant(scene, beast, hero, p, {
              prepared,
              camera,
              constrain: (point) => clampArenaPosition(currentPlanet.id, point, beast.bodyRadius),
              supported: (point) =>
                terrain.floorAt(point.x, point.z, Math.min(4, beast.bodyRadius)) !== null,
              player: () => ({
                position: actor.root.position,
                velocity: velocityY,
                guard: aiming && canSaberGuard(hero, actor.blasterMode),
              }),
              harm,
            });
            Object.assign(e, {
              root: giant.rig.root,
              body: giant.rig.body,
              head: giant.rig.head,
              skin: null,
              arms: [],
              legs: [],
              arenaGiant: giant,
              kind: 'arena-kaiju',
              variant: 'arena-kaiju-' + beast.id,
              name: beast.name,
              objectiveBoss: true,
              hp: arenaKaijuHealth(beast),
              shield: 0,
              duelGuard: false,
              dead: false,
            });
            enemyTactics.prepare(e);
            enemies.push(e);
          }
          e.hp *= plan.health * (member.type === 'hero' ? 0.75 : 1);
          e.maxHp = e.hp;
          e.cooldown = 3;
          e.arenaWave = plan.wave;
        },
      })
    : null;
  let crossModeSettled = false;
  const crossModeStory = frontlineStoryContext;
  fieldWorld =
    mission.field &&
    ['waves', 'escort', 'flag', 'capture', 'assault', 'factory', 'supplies'].includes(
      mission.field.kind
    )
      ? createStoryFieldWorld(scene, mission.field, layout, obstacles, () => navigator.clear())
      : null;
  if (fieldWorld?.escort)
    fieldWorld.escort.hp = fieldWorld.escort.maxHp = Math.round(
      (mission.field?.pilotHealth || 300) * Math.sqrt(difficulty.health)
    );
  const fieldStory = createStoryField(mission.field, layout, {
    escort: fieldWorld?.escort,
    enemies: () => enemies,
    direction: (from, to) => navigator.direction(from, new THREE.Vector3(to.x, to.y || 0, to.z)),
    move,
    present: (value) => fieldWorld?.present(value, actor.root.position, time),
    finish,
    checkpoint: () => saveCheckpoint(),
    spendEnergy(amount) {
      if (energy < amount) return false;
      energy -= amount;
      return true;
    },
    generatorDisabled: (center) => {
      const position = new THREE.Vector3(center.x, 2.2, center.z);
      pulse(position, '#9bddff', 4);
      combatSound.play('explosion', position);
    },
    production: (center) => {
      const position = new THREE.Vector3(center.x, 1.3, center.z + 1.2);
      pulse(position, '#ffba64', 1.2);
      combatSound.play('reload', position);
    },
    objective: () => {
      voices.emit('objective');
      combatSound.play('order');
    },
    spawn(count, center, stage) {
      if (['assault', 'factory', 'supplies'].includes(mission.field?.kind)) {
        const dead = enemies.filter((e) => e.dead);
        for (const e of dead.slice(0, Math.max(0, dead.length - 6))) {
          releaseActor(e);
          enemies.splice(enemies.indexOf(e), 1);
        }
      }
      const wanted = Math.round(
        count * ({ easy: 0.8, medium: 1, hard: 1.2, nightmare: 1.4 }[difficulty.id] || 1)
      );
      for (let i = 0; i < wanted && enemies.filter((e) => !e.dead).length < 18; i++) {
        let p = freeArrival(
          new THREE.Vector3(
            center.x + Math.sin(i * 2.4) * (5 + (i % 3)),
            0,
            center.z + Math.cos(i * 2.4) * (5 + (i % 3))
          )
        );
        if (mission.field?.kind === 'factory') {
          p.set(center.x + i * 0.8, 0, center.z + 1.8);
          if (p.distanceTo(actor.root.position) < 3.5)
            p.x += actor.root.position.x >= p.x ? -4.5 : 4.5;
          p = freeArrival(p);
        }
        if (mission.field?.kind === 'assault') {
          const bounds = [
            [2, 28],
            [-23, -2],
            [-49, -27],
          ][Math.min(2, Math.floor(stage / 4))];
          p.z = THREE.MathUtils.clamp(p.z, ...bounds);
          if (p.distanceTo(actor.root.position) < 4) {
            p.x = actor.root.position.x >= 0 ? -12 : 12;
          }
          p = freeArrival(p);
        }
        const roster = mission.foes || currentPlanet.foes;
        const foe = roster[(i + stage) % roster.length];
        const e = spawn(p.x, p.z, foe);
        e.cooldown = Math.max(e.cooldown, 2);
      }
    },
  });
  if (fieldWorld) addEventListener('pagehide', () => fieldWorld.dispose(), { once: true });
  function harmFieldEscort(amount) {
    if (fieldWorld?.escort && state === 'playing')
      fieldWorld.escort.hp = Math.max(0, fieldWorld.escort.hp - amount * difficulty.incoming);
  }
  function persistFrontline(stage, defeat = false) {
    try {
      frontlineRun = saveFrontline(
        localStorage,
        frontlineRun.id,
        stage,
        { seconds: elapsed, kills, damage: combatStats.damageTaken },
        { defeat, side: sideFor(hero) }
      );
      return true;
    } catch (error) {
      pause();
      $('pause-error').textContent = error.message;
      $('resume').disabled = $('restart').disabled = true;
      document.exitPointerLock?.();
      return false;
    }
  }
  if (frontlineRun) {
    const op = frontlineById(frontlineRun.config.operation);
    frontlineField = createFrontlineField(scene, op, relays, obstacles, sideFor(hero));
    frontlineField.stage(frontlineRun.stage);
    frontlineField.moveCarrier({ x: op.path[0][0], z: op.path[0][1] }, 0);
    frontlineBattle = createFrontlineBattle(frontlineRun.config, frontlineField, {
      player: () => actor.root.position,
      enemies: () => enemies,
      save: persistFrontline,
      notice: combatNotice,
      spawn: (x, z, stage) => {
        const kinds =
          sideFor(hero) === 'light'
            ? ['droid', 'heavy', 'commando', 'repair']
            : ['clone-trooper', 'clone-heavy', 'clone-marksman', 'clone-medic'];
        const e = spawn(x, z, kinds[(Math.abs(Math.round(x + z)) + stage) % kinds.length]);
        e.cooldown = Math.max(e.cooldown, 2);
        return e;
      },
      captain: ([x, z], id) => {
        const index =
            Math.max(
              0,
              frontlineOperations.findIndex((o) => o.id === id)
            ) % 3,
          enemy = (
            sideFor(hero) === 'light'
              ? ['grievous', 'ventress', 'durge']
              : ['obiwan', 'rex', 'anakin']
          )[index];
        return spawn(x, z, 'arena-hero-' + enemy);
      },
      repairEnergy: (amount) => {
        const paid = Math.min(energy, amount);
        energy -= paid;
        return paid;
      },
      repairCue: () =>
        combatSound.play('decode', frontlineField.carrier.root.position, 'Carrier repair'),
      resupply: () => {
        hp = Math.min(maxHp, hp + maxHp * 0.2);
        energy = Math.min(100, energy + 35);
        ammo = profile.magazine || 24;
        voices.emit('objective');
        combatSound.play('heal');
      },
      complete: () =>
        finish(true, 'The forward post, supply route and command position are secured.'),
      fail: (reason) => finish(false, reason),
    });
    addEventListener('pagehide', () => frontlineField.dispose(), { once: true });
  }
  if (practiceMode) {
    document.body.classList.add('practice-mode');
    $('restart').textContent = modelLab ? 'Restart duel' : 'Restart drill';
  }
  if (practiceMode && !modelLab) {
    const end = document.createElement('button');
    end.textContent = 'View practice report';
    end.onclick = () => {
      if (state !== 'paused') return;
      $('pause-panel').hidden = true;
      state = 'playing';
      finish(false, 'Session ended. Story and Arena records are unchanged.');
    };
    $('pause-actions').prepend(end);
  }
  if (arenaMode && !modelLab) {
    const setupLink = document.createElement('a');
    setupLink.href = practiceMode
      ? practiceSetupURL()
      : shipReturnURL(
          arenaSetupURL(hero, currentPlanet.id, difficulty.id, true, arenaEncounter.id),
          hero
        );
    setupLink.textContent = practiceMode ? 'Change practice drill' : 'Change hero / Arena setup';
    setupLink.className = 'secondary';
    $('pause-actions').prepend(setupLink);
    $('mission-title').textContent = 'Arena · endless survival';
    $('mission-copy').textContent =
      `Survive varied waves and pick one of three perks every three waves. ${arenaEncounter.text} Your story saves and credits are separate.`;
    for (const id of ['planet-select', 'resume-checkpoint']) {
      const el = $(id);
      if (el) el.hidden = true;
    }
    if (practiceMode) {
      $('mission-title').textContent = 'Combat practice';
      $('mission-copy').textContent =
        'A safe simulator with repeat targets and live combat diagnostics. No campaign or Arena records change.';
    }
    $('deploy').textContent = `${practiceMode ? 'Practise' : 'Enter Arena'} as ${profile.name} →`;
  }
  function damageEnemy(enemy, amount, options = {}) {
    if (enemy.dead || (bladeDuel && !options.duelFinisher)) return;
    if (options.primary && tryBladeDuel(enemy)) return;
    const duelAmount = amount;
    if (!options.duelFinisher) {
      if (enemy.variant === 'republic-vanguard') enemy.shieldDelay = 5;
      if (state === 'playing') musicAlert = 5;
      amount *= arenaRun ? arenaRun.outgoing(enemy) : 1;
      amount *= keys.has('KeyF') ? 1 : cloneWarsAbilities.outgoingScale(enemy);
      if (enemy.saberManaged && !options.guardResolved && enemy.duelGuard)
        saber.chipGuard(enemy, amount * 0.6);
      amount *=
        (mission.powerFantasy ? 2.6 : 1) *
        difficulty.damage *
        shipBonuses.damage *
        (powerBoost > 0 ? 1.35 : 1);
      if (enemy.duelHero === 'obiwan' && enemy.duelBuff > 0) return;
      if (
        enemy.duelBuff > 0 &&
        ['malgus', 'bastila', 'quigon', 'sifodyas', 'marr'].includes(enemy.duelHero)
      )
        amount *= heroAbilitySpecs[enemy.duelHero].mitigation;
      amount = capBossPowerDamage(enemy, amount, options.power);
      combatStats.hits++;
      enemyTactics.hit(enemy);
      if (
        !options.guardResolved &&
        enemy.objectiveBoss &&
        enemy.duelGuard &&
        enemy.castTime <= 0 &&
        enemy.recovery <= 0
      ) {
        const toward = actor.root.position.clone().sub(enemy.root.position).normalize(),
          facing = new THREE.Vector3(
            -Math.sin(enemy.root.rotation.y),
            0,
            -Math.cos(enemy.root.rotation.y)
          );
        if (facing.dot(toward) > 0.15) {
          amount *= 0.2;
          options = { ...options, blocked: true };
          enemy.riposte = true;
        }
      }
      if (enemy.shield > 0 && eraShieldBlocks(enemy, options.origin || actor.root.position)) {
        enemy.shield = Math.max(0, enemy.shield - amount);
        hitTime = 0.12;
        combatSound.play('guard');
        if (enemy.shield <= 0) combatNotice('SHIELD DISRUPTED');
        enemy.shieldDelay = 5;
        combatPresentation.hit(enemy, true);
        pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)), '#72a9ff', 1.5);
        return;
      }
      if (enemy.variant === 'fallen-anakin' && enemy.counterguard) {
        amount *= 0.25;
        options = { ...options, blocked: true };
      }
      if (enemy.castTime > 0 && !enemy.objectiveBoss && enemy.variant !== 'fallen-anakin') {
        enemy.castTime = 0;
        enemy.cooldown = Math.max(enemy.cooldown, 1.1);
      }
      enemy.impactPose = 0.22;
      enemy.impactSide = -(enemy.impactSide || 1);
      reactToDamage(enemy, amount, options, actor.root.position);
      if (
        bossBattle &&
        enemy.duelBuff > 0 &&
        ['aayla', 'quinlan', 'saesee', 'cadbane'].includes(enemy.duelHero)
      ) {
        amount *= 0.6;
      }
      if (bossBattle && enemy.duelHero === 'grievous' && enemy.duelBuff > 0 && amount < 10000) {
        amount *= whirlingDefenceMitigation;
      }
    } else amount = duelAmount;
    combatSound.play(options.blocked ? 'guard' : 'enemy-hit');
    arenaRun?.recordHit(enemy, amount);
    if (
      enemy.duelHero === 'durge' &&
      enemy.regrowTime > 0 &&
      pressureRegrowth(enemy.regrowth, Math.min(enemy.hp, amount), enemy.maxHp)
    ) {
      enemy.regrowTime = 0;
      enemy.castTime = 0;
      enemy.duelGuard = false;
      enemy.recovery = Math.max(enemy.recovery, 1.2);
      combatNotice('DURGE · REGENERATION BROKEN');
      combatSound.play('guard', enemy.root.position, 'Regrowth interrupted');
    }
    enemy.hp -= amount;
    if (
      !enemy.objectiveBoss &&
      !enemy.lostPart &&
      enemy.hp > 0 &&
      enemy.hp < enemy.maxHp * 0.4 &&
      ['droid', 'security', 'heavy'].includes(enemy.kind) &&
      enemy.arms?.[0]
    ) {
      enemy.lostPart = true;
      spawnDebris(enemy.root.position, enemy.arms[0]);
      enemy.arms[0].visible = false;
      enemy.cooldown += 0.4;
    }
    enemy.stun = Math.max(
      enemy.stun || 0,
      options.noStagger || (enemy.objectiveBoss && enemy.castTime > 0) || options.blocked ? 0 : 0.18
    );
    hitTime = 0.12;
    if (enemy.hp <= 0) {
      enemy.dead = true;
      if (enemyVariants[enemy.variant]?.grapple) interruptEraEnemy(enemy);
      enemy.soresuVisuals?.update(null);
      voices.emit('kill');
      sceneVoices.casualty(enemy, actor.root.position);
      aftermath.wreck(enemy);
      ambient.noise(enemy.root.position, 12);
      enemy.deathTime = 1.4;
      kills++;
      if (arenaRun) {
        arenaRun.defeated();
        bacta?.offer(enemy.root.position);
        energy = Math.min(100, energy + arenaRun.bonuses.siphon);
        hp = Math.min(maxHp, hp + arenaRun.bonuses.vitality);
      }
      if (enemy.objectiveBoss) battleDirection.impact(1.5);
      enemyTactics.casualty(enemy, enemies);
      combatNotice(`${(enemyNames[enemy.variant || enemy.kind] || enemy.kind).toUpperCase()} DOWN`);
      const point = enemy.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      if (['droid', 'security', 'heavy', 'droideka'].includes(enemy.kind))
        impacts.blast(point, 0.43);
      else impacts.hit(point, '#ffc777');
      if (kills % 3 === 0) {
        energy = Math.min(100, energy + 15);
      }
    }
    combatPresentation.hit(enemy);
  }
  function harm(amount, source, bypassGuard = false, projectile = false, duelFinisher = false) {
    if (bladeDuel && !duelFinisher) return 'absorbed';
    if (!duelFinisher && !projectile && !bypassGuard && source) {
      const enemy = enemies.find((e) => e.root.position === source);
      if (enemy && tryBladeDuel(enemy)) return 'absorbed';
    }
    if (duelFinisher) {
      combatStats.damageTaken += Math.min(hp, amount);
      voices.damage(Math.min(hp, amount), maxHp);
      hp = Math.max(0, hp - amount);
      hurt = 0.5;
      regenDelay = regenerationDelay;
      if (hp <= 0) finish(false, `${profile.short} lost the blade duel.`);
      return;
    }
    if (state !== 'playing') return;
    if (resumeProtection > 0) return 'absorbed';
    if (state === 'playing' && amount > 0) musicAlert = 5;
    if (arenaRun) amount = arenaRun.incoming(amount);
    regenDelay = regenerationDelay;
    if (hero === 'obiwan' && ward > 0 && !keys.has('KeyF')) {
      combatSound.play('parry', source);
      pulse(actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '#9de8ff', 0.8);
      combatStats.parries++;
      arenaRun?.parry();
      return 'parried';
    }
    if (hero === 'cadbane' && evadeTime > 0 && !bypassGuard) {
      combatNotice('ROCKET-BOOT EVASION');
      return 'absorbed';
    }
    if (!bypassGuard && !keys.has('KeyF')) {
      amount = cloneWarsAbilities.mitigate(amount * cloneWarsAbilities.incomingScale());
      if (amount <= 0) return 'absorbed';
    }
    if (hero === 'tarfful' && roarTime > 0 && !bypassGuard) amount *= 0.6;
    if (grievousDefense > 0) {
      combatNotice('WHIRLING DEFENCE · HEAVILY PROTECTED');
      amount *= whirlingDefenceMitigation;
    }
    if (
      !bypassGuard &&
      shelterTime > 0 &&
      shelterPosition &&
      actor.root.position.distanceTo(shelterPosition) < 5
    ) {
      energy = Math.min(100, energy + amount * 0.25);
      combatNotice('FORCE SHELTER · ABSORBED');
      return 'absorbed';
    }

    if (
      !bypassGuard &&
      hero === 'embo' &&
      aiming &&
      actor.hat?.visible &&
      !keys.has('KeyF') &&
      energy > 0
    ) {
      const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const incoming = source.clone().sub(actor.root.position).normalize();
      if (facing.dot(incoming) > 0.4) {
        const stopped = Math.min(amount * 0.65, energy / 0.6);
        energy -= stopped * 0.6;
        amount -= stopped;
        combatNotice('HAT GUARD');
      }
    }
    const guarding =
      canSaberGuard(hero, actor.blasterMode) &&
      (projectile || (attack <= 0.05 && saber.canGuard && energy > 1)) &&
      (aiming || ward > 0) &&
      !keys.has('KeyF');
    const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const toward = source.clone().sub(actor.root.position).normalize();
    const guardResult =
      !bypassGuard && guarding && withinSaberGuard(yaw, actor.root.position, source)
        ? projectile
          ? { broken: false, perfect: parryWindow > 0 }
          : saber.defend(amount, source, parryWindow)
        : null;
    if (guardResult && !guardResult.broken) {
      energy = Math.max(
        0,
        energy - amount * (hero === 'obiwan' ? 0.25 : 0.6) * (arenaRun?.bonuses.guard || 1)
      );
      const perfect = guardResult.perfect;
      if (perfect) {
        arenaRun?.parry();
        combatStats.parries++;
        energy = Math.min(100, energy + 8);
        for (const enemy of enemies) {
          if (
            !enemy.dead &&
            enemy.root.position.distanceTo(source) < 1.5 &&
            source.distanceTo(actor.root.position) < 4
          ) {
            enemy.stun = Math.max(enemy.stun, 1.2);
            if (enemy.objectiveBoss) {
              enemy.castTime = 0;
              enemy.recovery = 2;
              enemy.duelGuard = false;
            }
            if (enemy.variant === 'fallen-anakin') {
              enemy.counterguard = false;
              enemy.stanceTime = 3;
              enemy.castTime = 0;
            }
            enemy.cooldown = Math.max(enemy.cooldown, 1.5);
          }
        }
      }
      combatSound.play(perfect ? 'parry' : 'guard');
      combatNotice(perfect ? 'PERFECT PARRY' : 'GUARDED');
      pulse(actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), '#65d6ff', 0.8);
      return perfect ? 'parried' : 'guarded';
    }
    const sourceAngle = Math.atan2(toward.x, -toward.z) + yaw;
    $('incoming-direction').style.transform = `translate(-50%,-50%) rotate(${sourceAngle}rad)`;
    amount *=
      difficulty.incoming *
      (fieldWard > 0 && fieldPosition && actor.root.position.distanceTo(fieldPosition) < 4.5
        ? 0.3
        : 1);
    amount = arenaRun?.safeguard(amount, hp) ?? amount;
    combatStats.damageTaken += Math.min(Math.max(0, hp), amount);
    voices.damage(Math.min(Math.max(0, hp), amount), maxHp);
    if (amount > 0) {
      combatSound.play('hit');
      musicAlert = 5;
    }
    if (cloneWarsAbilities.hurt(Math.min(hp, amount)) && signatureEvent?.hero === 'durge') {
      signatureEvent.regrowthBroken = true;
      signatureEvent.duration = Math.min(signatureEvent.duration, signatureEvent.elapsed + 0.8);
      combatSound.play('guard', actor.root.position, 'Regrowth interrupted');
    }
    hp -= amount;
    battleDirection.impact(0.7);
    regenDelay = regenerationDelay;
    hurt = 0.5;
    if (hp <= 0)
      finish(
        false,
        hero === 'rex'
          ? 'Rex was overwhelmed before extraction.'
          : `${profile.short} was overwhelmed on ${currentPlanet.name}.`
      );
  }
  function beginReload() {
    if (!meleeEquipped() && reload <= 0 && ammo < (hero === 'crosshair' ? 5 : 24)) {
      combatSound.play('reload');
      reload = 1.65 * (arenaRun?.bonuses.reload || 1);
      tutorial.event('reload');
      attack = 0;
    }
  }
  function aimPoint() {
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const objects = staticMeshes();
    for (const enemy of enemies)
      if (!enemy.dead)
        enemy.root.traverse((o) => {
          if (o.isMesh && !o.userData.noCombatCollision) objects.push(o);
        });
    const hits = raycaster.intersectObjects(objects, false).filter((hit) => hit.distance > 1);
    const fuse =
      hero === 'crosshair' && aiming
        ? specialistMissions.intercept(
            { playerShot: true, scoped: true },
            raycaster.ray,
            hits[0]?.distance || 120
          )
        : null;
    return fuse?.point ?? hits[0]?.point ?? raycaster.ray.at(120, new THREE.Vector3());
  }
  function fireBolt(
    origin,
    target,
    friendly = false,
    damage = friendly ? 26 : 8,
    tint = null,
    weapon = null
  ) {
    if (!friendly && !tint)
      tint = enemyVariants[weapon]?.shotColor || (weapon === 'geonosian' ? '#68ed78' : null);
    if (!friendly && origin.distanceTo(actor.root.position) < 35)
      combatSound.play('enemy-shot', origin, null, weapon);
    ambient.gunfire(origin);
    hunterTracking.noise(origin);
    sceneVoices.alarm(origin, ambient.civilians);
    impacts.muzzle(origin, tint || (friendly ? '#8edcff' : '#ffb378'));
    const direction = target.clone().sub(origin).normalize();
    const object = mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.9, 6),
      new THREE.MeshBasicMaterial({ color: tint || (friendly ? '#78caff' : '#ff5739') }),
      scene,
      ...origin.toArray()
    );
    object.castShadow = object.receiveShadow = false;
    object.material.color.multiplyScalar(3.4);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
    const bolt = {
      mesh: object,
      direction,
      origin: origin.clone(),
      friendly,
      life: 2.5,
      damage,
      speed: friendly ? 95 : 32,
    };
    bolts.push(bolt);
    return bolt;
  }
  function requestAttack() {
    if (keys.has('KeyF') || reload > 0) return;
    if (actor.blade && (cooldown > 0 || saberPending || attack > 0.08)) {
      attackBuffer = { remaining: 0.32 };
      return;
    }
    attackNow();
  }
  function attackNow() {
    if (bladeDuel) return;
    combatSound.weapon = hero;
    if (
      hero === 'wrecker' &&
      cloneWarsAbilities.presentation()?.hero === 'wrecker' &&
      cloneWarsAbilities.presentation().elapsed < 0.65
    )
      return;
    if (bossBattle && duelCountdown > 0) return;
    if (cooldown > 0 || keys.has('KeyF') || reload > 0) return;
    if (
      (profile.weapon === 'ichor' && energy < 4) ||
      (profile.weapon === 'lightning' && energy < 2)
    ) {
      voices.emit('energy');
      return;
    }
    if (profile.weapon === 'ichor') {
      if (energy < 4) return;
      combatSound.play(
        profile.weapon === 'lightning'
          ? 'lightning'
          : profile.weapon === 'ichor'
            ? 'magic'
            : meleeEquipped()
              ? hero === 'durge'
                ? 'tendril'
                : 'saber'
              : hero === 'crosshair'
                ? 'sniper'
                : 'blaster'
      );
      voices.emit('attack');
      energy -= 4;
      cooldown = profile.swing;
      attack = 0.25;
      actor.root.rotation.y = yaw;
      const origin = actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0));
      const orb = fireBolt(
        origin,
        aimPoint(),
        true,
        profile.damage * (1 + heroLevel * 0.1),
        profile.color
      );
      orb.mesh.geometry.dispose();
      orb.mesh.geometry = new THREE.SphereGeometry(0.2, 12, 8);
      orb.mesh.material.color.set(profile.color);
      orb.speed = 37;
      orb.life = 1.6;
      orb.playerShot = true;
      combatStats.shots++;
      return;
    }
    if (profile.weapon === 'lightning') {
      if (energy < 2) return;
      combatSound.play(
        profile.weapon === 'lightning'
          ? 'lightning'
          : profile.weapon === 'ichor'
            ? 'magic'
            : meleeEquipped()
              ? hero === 'durge'
                ? 'tendril'
                : 'saber'
              : hero === 'crosshair'
                ? 'sniper'
                : 'blaster'
      );
      voices.emit('attack');
      energy -= 2;
      cooldown = profile.swing;
      attack = 0.2;
      lightningStrike(profile.damage * (1 + heroLevel * 0.1), profile.lightningRange, false);
      return;
    }
    if (meleeEquipped()) {
      if (saberPending || attack > 0.08) return;
      attackBuffer = null;
      currentStrike = saber.begin();
      if (!currentStrike) return;
      combatSound.play(
        profile.weapon === 'lightning'
          ? 'lightning'
          : profile.weapon === 'ichor'
            ? 'magic'
            : meleeEquipped()
              ? hero === 'durge'
                ? 'tendril'
                : 'saber'
              : hero === 'crosshair'
                ? 'sniper'
                : 'blaster'
      );
      voices.emit('attack');
      actor.artHeavy = currentStrike.heavy;
      actor.artChain = currentStrike.chain;
      if (arenaRun) {
        currentStrike.duration *= arenaRun.bonuses.haste;
        currentStrike.impactAt *= arenaRun.bonuses.haste;
      }
      cooldown = Math.max(profile.swing, currentStrike.duration + 0.03);
      attack = currentStrike.duration;
      actor.combo = ((actor.combo || 0) + 1) % 3;
      saberPending = true;
      actor.root.rotation.y = yaw;
      const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      pulse(
        actor.root.position
          .clone()
          .addScaledVector(facing, 1.8)
          .add(new THREE.Vector3(0, 1.5, 0)),
        profile.color,
        0.65
      );
    } else {
      if (ammo <= 0) {
        beginReload();
        return;
      }
      combatSound.play(
        profile.weapon === 'lightning'
          ? 'lightning'
          : profile.weapon === 'ichor'
            ? 'magic'
            : meleeEquipped()
              ? hero === 'durge'
                ? 'tendril'
                : 'saber'
              : hero === 'crosshair'
                ? 'sniper'
                : 'blaster'
      );
      voices.emit('attack');
      ammo--;
      combatStats.shots++;
      cooldown = profile.fireInterval ?? (aiming ? 0.16 : 0.23) * (arenaRun?.bonuses.haste || 1);
      attack = 0.15;
      const firingWeapon =
        actor.offhand && ['cadbane', 'jango', 'rex', 'bokatan'].includes(hero) && ammo % 2
          ? actor.offhand
          : actor.weapon;
      actor.firingHand = firingWeapon === actor.offhand ? 0 : 1;
      firingWeapon.updateWorldMatrix(true, false);
      const origin = firingWeapon.localToWorld(new THREE.Vector3(0, 0.04, -0.58));
      const chest = actor.root.position.clone().add(new THREE.Vector3(0, 1.4, 0));
      raycaster.set(chest, origin.clone().sub(chest).normalize());
      raycaster.far = chest.distanceTo(origin);
      const muzzleWall = raycaster.intersectObjects(staticMeshes(), false)[0];
      raycaster.far = Infinity;
      if (muzzleWall) origin.copy(chest);
      const target = aimPoint();
      if (!aiming)
        target.add(new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.2, 0));
      const shot = fireBolt(
        origin,
        target,
        true,
        (hero === 'vizsla' && actor.blasterMode ? 26 : profile.damage) *
          (1 + heroLevel * 0.1) *
          (hero === 'tarfful' && roarTime > 0 ? 1.5 : 1) *
          (aiming && ammo === (profile.magazine || 24) - 1
            ? 1 + (arenaRun?.bonuses.steady || 0)
            : 1)
      );
      shot.playerShot = true;
      shot.scoped = hero === 'crosshair' && aiming;
      commandos.fire(target);
      recoil = Math.min(0.04, recoil + (aiming ? 0.012 : 0.022));
    }
  }
  function clearDamageLine(source, end) {
    const line = end.clone().sub(source),
      distance = line.length();
    if (distance < 0.01) return true;
    raycaster.set(source, line.normalize());
    raycaster.far = distance;
    const covered = raycaster
      .intersectObjects(staticMeshes(), false)
      .some((hit) => hit.distance > 0.2 && hit.distance < distance - 0.3);
    raycaster.far = Infinity;
    return !covered;
  }
  const lightningStream = createLightningStream(scene);
  addEventListener('pagehide', () => lightningStream.dispose(), { once: true });
  function lightningStrike(...args) {
    return groundLightning(...args);
  }

  function throwSaber() {
    const origin = actor.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)),
      target = aimPoint(),
      delta = target.clone().sub(origin);
    if (delta.length() > 15) target.copy(origin).addScaledVector(delta.normalize(), 15);
    const group = new THREE.Group();
    scene.add(group);
    group.position.copy(origin);
    mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.5, 10),
      material('#b6b9bc', { metalness: 0.8 }),
      group
    );
    for (const sign of [-1, 1])
      mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 1.6, 10),
        material('#ffd8d1', { emissive: profile.color, emissiveIntensity: 4 }),
        group,
        0,
        sign * 1.05,
        0
      );
    const owner = actor;
    owner.weapon.visible = false;
    effects.push({
      mesh: group,
      life: 1.1,
      max: 1.1,
      size: 1,
      thrown: true,
      origin,
      target,
      hits: new Set(),
      owner,
    });
  }
  function useAbility() {
    if (bladeDuel) return;
    if (bossBattle && duelCountdown > 0) return;
    if (keys.has('KeyF') || ability > 0) return;
    if (hero === 'barriss' && !medicalTarget()) {
      combatNotice('TRIAGE · NO WOUNDED ALLY IN REACH');
      return;
    }
    if (hero === 'commandos' && !commandos.members.some((m) => m.down)) {
      combatNotice('DELTA · ALL TROOPERS STANDING');
      return;
    }
    if (energy < profile.cost) {
      voices.emit('energy');
      return;
    }
    if (hero === 'yoda' && hp >= maxHp) {
      combatNotice('FORCE HEAL · HEALTH ALREADY FULL');
      return;
    }
    const abilitySound =
      {
        probe: 'order',
        triage: 'heal',
        heal: 'heal',
        shield: 'shield',
        choke: 'force',
        storm: 'lightning',
        lightning: 'lightning',
        siphon: 'lightning',
        ion: 'lightning',
        snare: 'magic',
        jet: 'dash',
        dash: 'dash',
        push: 'dash',
        pull: 'force',
        wave: 'force',
        rocket: 'rocket',
        grenade: 'reload',
        spin: 'saber',
        sweep: 'saber',
        strike: 'saber',
        saber: 'saber',
      }[heroAbilitySpecs[hero]?.kind] || 'order';
    combatSound.play(abilitySound);
    voices.emit('ability');
    energy -= profile.cost;
    if (hero !== 'obiwan') tutorial.event('ability');
    ability = profile.cooldown * shipBonuses.cooldown;
    characterAbilityGesture(actor, time, 1.1);
    const origin = actor.root.position.clone();
    const signatureSpec = heroAbilitySpecs[hero];
    signatureEvent = {
      hero,
      projectileOwned: ['cody', 'rex', 'padme', 'embo', 'maul'].includes(hero),
      origin: origin.clone(),
      yaw: actor.root.rotation.y,
      target: aimPoint(),
      elapsed: 0,
      duration: Math.max(signatureSpec?.kind === 'heal' ? 2.4 : 1.2, signatureSpec?.duration || 0),
      radius: signatureSpec?.radius || signatureSpec?.range || 4,
    };
    if (cloneWarsAbilities.activate(hero)) {
      signatureEvent.duration = Math.max(
        signatureEvent.duration,
        cloneWarsAbilities.presentation()?.remaining || 0
      );
      placeAbilityVisual(signatureEvent, cloneWarsAbilities.presentation());
      return;
    }
    if (hero === 'tarfful') {
      roarTime = 6;
      for (const enemy of enemies) {
        if (
          !enemy.dead &&
          !enemy.objectiveBoss &&
          enemy.kind !== 'boss' &&
          !enemy.variant?.startsWith('boss-') &&
          enemy.root.position.distanceTo(origin) < 8 &&
          clearDamageLine(
            origin.clone().add(new THREE.Vector3(0, 1.5, 0)),
            enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))
          )
        )
          enemy.stun = Math.max(enemy.stun || 0, 1.2);
      }
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), profile.color, 8);
      combatNotice('CHIEFTAIN’S ROAR · SIX-SECOND RALLY · SQUAD RANGE 12 M');
      return;
    }
    if (hero === 'vader') {
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      let hits = 0;
      for (const enemy of enemies) {
        const delta = enemy.root.position.clone().sub(origin),
          distance = delta.length();
        if (
          enemy.dead ||
          distance > 18 ||
          distance < 0.2 ||
          forward.dot(delta.normalize()) < 0.65 ||
          !clearDamageLine(
            origin.clone().add(new THREE.Vector3(0, 1.4, 0)),
            enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0))
          )
        )
          continue;
        damageEnemy(enemy, 100, { noStagger: true });
        if (
          !enemy.dead &&
          !enemy.objectiveBoss &&
          enemy.kind !== 'boss' &&
          !enemy.variant?.startsWith('boss-') &&
          !enemy.root.userData.flying
        ) {
          enemy.forceChoke = { remaining: 3, baseY: enemy.root.position.y };
          enemy.forceMotion = null;
        }
        pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), '#da686f', 0.65);
        hits++;
      }
      if (hits) actor.chokeUntil = time + 3;
      if (!hits)
        recordAbilityOutcome(signatureEvent, {
          success: false,
          reason: 'NO VISIBLE ENEMY IN CHOKE RANGE',
        });
      combatNotice(`FORCE CHOKE · ${hits} TARGETS${hits ? '' : ' · AIM AT VISIBLE ENEMIES'}`);
      return;
    }
    if (hero === 'talzin') {
      const target = aimPoint(),
        delta = target.clone().sub(origin);
      delta.y = 0;
      if (delta.length() > 18) target.copy(origin).addScaledVector(delta.normalize(), 18);
      const floor = terrain.floorAt(target.x, target.z);
      if (floor === null || blocked(target.x, target.z, 0.5, floor)) {
        energy += profile.cost;
        ability = 0;
        combatNotice('SPIRIT SNARE · AIM AT SOLID GROUND');
        return;
      }
      target.y = floor + 0.06;
      const ring = mesh(
        new THREE.RingGeometry(4.7, 5, 48),
        new THREE.MeshBasicMaterial({
          color: '#77ed91',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7,
        }),
        scene,
        ...target.toArray()
      );
      ring.rotation.x = -Math.PI / 2;
      effects.push({ mesh: ring, life: 5, max: 5, size: 1, fixed: true, spiritSnare: true });
      combatNotice('SPIRIT SNARE · FIVE-SECOND MAGICK FIELD');
      return;
    }
    if (hero === 'embo') {
      const target = aimPoint(),
        start = origin.clone().add(new THREE.Vector3(0, 1.5, 0)),
        delta = target.clone().sub(start);
      if (delta.length() > 20) target.copy(start).addScaledVector(delta.normalize(), 20);
      raycaster.set(start, target.clone().sub(start).normalize());
      raycaster.far = start.distanceTo(target);
      const wall = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.4);
      raycaster.far = Infinity;
      if (wall) target.copy(wall.point).addScaledVector(raycaster.ray.direction, -0.4);
      const hat = mesh(
        new THREE.CylinderGeometry(0.7, 0.75, 0.09, 28),
        material('#a2af9c', { metalness: 0.7 }),
        scene,
        ...start.toArray()
      );
      if (actor.hat) actor.hat.visible = false;
      effects.push({
        mesh: hat,
        life: 1.1,
        max: 1.1,
        size: 1,
        thrown: true,
        origin: start,
        target,
        hits: new Set(),
        owner: actor,
        hiddenPart: actor.hat,
        damage: 85,
        hat: true,
      });
      combatNotice('HAT THROW · DEFENCE RETURNS WITH THE HAT');
      return;
    }
    if (hero === 'yoda') {
      const restored = Math.min(maxHp - hp, maxHp * 0.2);
      hp += restored;
      pulse(origin.clone().add(new THREE.Vector3(0, 0.7, 0)), '#a4ed8d', 2.5);
      combatNotice(`FORCE HEAL · +${Math.round(restored)} HEALTH`);
      return;
    }
    if (hero === 'jango') {
      jetTime = 6;
      combatNotice('JETPACK ONLINE · HOLD SPACE TO CLIMB');
      return;
    }
    if (hero === 'cadbane') {
      const x = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
        z = (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0);
      const direction = new THREE.Vector3(
        x * Math.cos(yaw) + (x || z ? z : -1) * Math.sin(yaw),
        0,
        -x * Math.sin(yaw) + (x || z ? z : -1) * Math.cos(yaw)
      ).normalize();
      rocketDirection.copy(direction);
      velocityY = 11;
      evadeTime = 1;
      combatNotice('ROCKET BOOTS · ONE-SECOND AERIAL BOOST');
      return;
    }
    if (hero === 'savage') {
      for (const enemy of enemies) {
        const d = enemy.root.position.clone().sub(origin),
          range = d.length();
        if (!enemy.dead && range < 8) {
          enemy.shield = 0;
          enemy.shieldDelay = 6;
          damageEnemy(enemy, 105);
          enemy.stun = 1.5;
          d.y = 0;
          d.normalize();
          enemy.forceMotion = { velocity: d.multiplyScalar(14), remaining: 0.5, allowFall: true };
        }
      }
      pulse(origin, '#ffb34f', 8);
      combatNotice('SEISMIC FURY · SHIELDS SHATTERED');
      return;
    }
    if (hero === 'sidious') {
      sidiousSpin = 1;
      actor.spinning = true;
      actor.weapon.visible = true;
      let hits = 0;
      for (const enemy of enemies)
        if (
          !enemy.dead &&
          enemy.root.position.distanceTo(origin) < 8 &&
          clearDamageLine(
            origin.clone().add(new THREE.Vector3(0, 1.2, 0)),
            enemy.root.position.clone().add(new THREE.Vector3(0, 1.2, 0))
          )
        ) {
          enemy.shield = 0;
          damageEnemy(enemy, 1000000, { power: 'sidious' });
          hits++;
        }
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), '#ff6470', 8);
      combatNotice(
        bossBattle ? 'SITH WHIRLWIND · BOSS DAMAGED' : `SITH WHIRLWIND · ${hits} TARGETS HIT`
      );
      return;
    }
    if (hero === 'grievous') {
      grievousDefense = 6;
      actor.defending = true;
      combatNotice('WHIRLING DEFENSE · 6 SECONDS INVULNERABLE');
      return;
    }
    if (hero === 'plo') {
      lightningStrike(95, 18, true, '#ffe26b');
      combatNotice('FORCE JUDGMENT · FORWARD YELLOW LIGHTNING');
      return;
    }
    if (hero === 'maul') {
      throwSaber();
      combatNotice('SABER THROW');
      return;
    }
    if (hero === 'dooku') {
      attack = 0.3;
      lightningStrike(
        profile.lightningDamage * (1 + heroLevel * 0.1),
        profile.lightningRange,
        true
      );
      combatNotice('FORCE LIGHTNING');
      return;
    }
    if (hero === 'ventress' || hero === 'plagueis') {
      let hits = 0;
      const radius = hero === 'plagueis' ? 6 : 3.5;
      for (const enemy of enemies)
        if (!enemy.dead && enemy.root.position.distanceTo(actor.root.position) < radius) {
          damageEnemy(enemy, hero === 'plagueis' ? 50 : 65);
          enemy.stun = 1;
          hits++;
        }
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), profile.color, radius);
      if (hero === 'plagueis') {
        const ring = mesh(
          new THREE.TorusGeometry(1, 0.035, 8, 48),
          new THREE.MeshBasicMaterial({ color: profile.color, transparent: true, opacity: 0.7 }),
          scene,
          origin.x,
          0.08 + origin.y,
          origin.z
        );
        ring.rotation.x = Math.PI / 2;
        effects.push({ mesh: ring, life: 0.8, max: 0.8, size: radius });
      }
      combatNotice(
        `${profile.ability.toUpperCase()} · ${hits} HIT${hits === 0 ? ' · MOVE CLOSER' : ''}`
      );
      return;
    }
    if (hero === 'obiwan') {
      ward = 6;
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), '#9de8ff', 2);
      tutorial.event('ability');
      return;
    }
    if (hero === 'anakin') {
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      let affected = 0;
      for (const enemy of enemies) {
        const delta = enemy.root.position.clone().sub(origin);
        delta.y = 0;
        const distance = delta.length();
        if (
          enemy.dead ||
          distance < 0.2 ||
          distance > (hero === 'obiwan' ? 13 : 18) ||
          forward.dot(delta.clone().normalize()) < 0.15
        )
          continue;
        const direction = delta.normalize();
        const travel = hero === 'obiwan' ? 13 : Math.max(0, distance - 2.5);
        if (hero === 'anakin') direction.negate();
        enemy.shield = 0;
        enemy.shieldDelay = 6;
        damageEnemy(enemy, hero === 'obiwan' ? 35 : 20);
        enemy.stun = 1.25;
        enemy.forceMotion = {
          velocity: direction.multiplyScalar(travel / 0.55),
          remaining: 0.55,
          allowFall: hero === 'obiwan',
        };
        affected++;
      }
      pulse(origin.clone().add(new THREE.Vector3(0, 1, 0)), '#b5e7ff', hero === 'obiwan' ? 13 : 18);
      if (affected > 0) tutorial.event('ability');
      combatNotice(`${profile.ability.toUpperCase()} · ${affected} TARGETS`);
      return;
    }
    if (hero === 'ahsoka') {
      const side = keys.has('KeyA') ? -1 : keys.has('KeyD') ? 1 : 0;
      const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
      const direction = side
        ? new THREE.Vector3(Math.cos(yaw) * side, 0, -Math.sin(yaw) * side)
        : forward;
      for (let i = 0; i < 12; i++) move(actor.root, direction.x * 0.35, direction.z * 0.35);
      velocityY = Math.max(velocityY, 5);
      jumps = Math.max(1, jumps);
      ward = 0.45;
      for (const enemy of enemies)
        if (!enemy.dead && enemy.root.position.distanceTo(actor.root.position) < 3)
          damageEnemy(enemy, 45);
      pulse(actor.root.position.clone().add(new THREE.Vector3(0, 1, 0)), '#a8fca4', 2);
      combatNotice('ACROBATIC CROSSING');
      return;
    }
    {
      const target = aimPoint();
      const delta = target.clone().sub(origin);
      if (delta.length() > 22) target.copy(origin).add(delta.normalize().multiplyScalar(22));
      target.y = 0.4;
      const grenade = mesh(
        new THREE.SphereGeometry(0.16, 8, 6),
        material('#72a49a', { emissive: '#48aaba' }),
        scene,
        ...origin
          .clone()
          .add(new THREE.Vector3(0, 1.5, 0))
          .toArray()
      );
      effects.push({
        mesh: grenade,
        life: 0.85,
        max: 0.85,
        size: 1,
        grenade: true,
        origin: grenade.position.clone(),
        target,
        stunGrenade: hero === 'padme',
      });
    }
  }
  function obstacleActive(obstacle) {
    return (
      !obstacle.disabled &&
      (!obstacle.relay ||
        relays.some(
          (r) =>
            r.group.visible &&
            Math.abs(r.group.position.x - obstacle.x) < 0.1 &&
            Math.abs(r.group.position.z - obstacle.z) < 0.1
        )) &&
      (!obstacle.uplink || uplink.visible)
    );
  }
  function playerHeight() {
    return hero === 'tarfful'
      ? 2.8
      : hero === 'yoda'
        ? 1.3
        : hero === 'grievous'
          ? 2.9
          : hero === 'savage'
            ? 2.8
            : 2.4;
  }
  function blocked(x, z, r = 0.5, height = 0, bodyHeight = 2.4) {
    return (
      (arenaMode || isArenaOnlyMap(currentPlanet.id)
        ? !arenaContains(currentPlanet.id, x, z, r)
        : Math.abs(x) > 49 || z < -54 || z > 43) ||
      obstacles.some((o) => obstacleActive(o) && overlapsBody(o, x, z, r, height, bodyHeight))
    );
  }
  function move(root, dx, dz, allowFall = false) {
    // A moving escort can overlap a stationary player. Permit escape from its footprint.
    const carrierEscape = (x, z) =>
      root === actor.root &&
      (arenaMode || isArenaOnlyMap(currentPlanet.id)
        ? arenaContains(currentPlanet.id, x, z, 0.45)
        : Math.abs(x) <= 49 && z >= -54 && z <= 43) &&
      leavingEscortOverlap(
        root.position,
        { x, z },
        obstacles,
        (carrier) =>
          !obstacles.some(
            (o) =>
              o !== carrier &&
              obstacleActive(o) &&
              overlapsBody(o, x, z, 0.45, root.position.y, playerHeight())
          )
      );
    const safe = (x, z) =>
      (!blocked(x, z, 0.45, root.position.y, root === actor.root ? playerHeight() : 2.4) ||
        carrierEscape(x, z)) &&
      (root === actor.root ||
        root.userData.flying ||
        allowFall ||
        terrain.floorAt(x, z, 0.35) !== null);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.25));
    for (let i = 0; i < steps; i++) {
      if (safe(root.position.x + dx / steps, root.position.z)) root.position.x += dx / steps;
      if (safe(root.position.x, root.position.z + dz / steps)) root.position.z += dz / steps;
    }
  }
  function updateCamera(dt) {
    scopedView = hero === 'crosshair' && aiming && state === 'playing' && !keys.has('KeyF');
    sniperScope.update(scopedView);
    if (foundry.frame(camera, dt)) return;
    const p = actor.root.position;
    const focus = targeting.target;
    const overShoulder = !focus && !meleeEquipped() && !hasGuardSaber(hero);
    const view = groundCamera.current(focus || aiming);
    const distance = focus
      ? Math.min(8.5, 6.4 + focus.root.position.distanceTo(p) * 0.08)
      : overShoulder
        ? aiming
          ? 4
          : view.rifle
        : view.melee;
    cameraTarget.set(p.x, p.y + (hero === 'yoda' ? 1.05 : 1.7), p.z);
    const shoulder = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(
      shoulderSide *
        (overShoulder && !aiming ? view.offset : meleeEquipped() ? view.meleeOffset : 0.7)
    );
    desiredCamera
      .set(
        Math.sin(yaw) * distance,
        view.height + Math.sin(pitch) * distance,
        Math.cos(yaw) * distance
      )
      .add(cameraTarget)
      .add(shoulder);
    if (scopedView)
      desiredCamera
        .copy(cameraTarget)
        .add(new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(0.18));
    if (arenaMode || isArenaOnlyMap(currentPlanet.id))
      clampArenaCamera(currentPlanet.id, cameraTarget, desiredCamera);
    const cameraMeshes = [
      ...staticMeshes(),
      ...(frontlineField?.cameraMeshes || []).filter(visible),
    ];
    constrainCamera(
      cameraTarget,
      desiredCamera,
      cameraMeshes,
      raycaster,
      cameraCollisionRadius(camera)
    );
    if (scopedView) camera.position.copy(desiredCamera);
    else camera.position.lerp(desiredCamera, 1 - Math.exp(-12 * dt));
    if (arenaMode || isArenaOnlyMap(currentPlanet.id))
      clampArenaCamera(currentPlanet.id, cameraTarget, camera.position);
    constrainCamera(
      cameraTarget,
      camera.position,
      cameraMeshes,
      raycaster,
      cameraCollisionRadius(camera)
    );
    playerCameraFade.update(actor, camera, dt);
    const forward = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch - recoil),
      -Math.cos(yaw) * Math.cos(pitch)
    );
    if (focus) {
      const look = cameraTarget
        .clone()
        .lerp(focus.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), 0.32);
      camera.lookAt(look);
    } else camera.lookAt(camera.position.clone().addScaledVector(forward, 20));
    camera.fov = THREE.MathUtils.lerp(
      camera.fov,
      aiming && hero !== 'talzin' && !meleeEquipped() && !hasGuardSaber(hero)
        ? hero === 'crosshair'
          ? 24
          : 48
        : sprinting && !preferences.reduceMotion
          ? view.fov + 6
          : view.fov,
      1 - Math.exp(-10 * dt)
    );
    camera.updateProjectionMatrix();
  }
  function recoverInactiveEnemy(enemy, dt) {
    if (
      enemy.dead ||
      enemy.training ||
      enemy.objectiveBoss ||
      foundry.enabled ||
      enemy.root.userData.flying ||
      enemy.climbing ||
      enemy.forceMotion?.remaining > 0
    )
      return;
    const position = enemy.root.position;
    const distance = position.distanceTo(actor.root.position);
    const last = enemy.engagementWatch;
    const engaged =
      enemy.underFire > 0 ||
      enemy.castTime > 0 ||
      (enemy.cooldown > 0.3 && enemy.cooldown > (last?.cooldown ?? Infinity) + 0.3);
    if (!last || engaged || distance < last.distance - 1.5) {
      enemy.engagementWatch = { distance, cooldown: enemy.cooldown, idle: 0 };
      return;
    }
    last.cooldown = enemy.cooldown;
    last.idle += dt;
    if (last.idle >= 3 && !last.rerouted && !clearShot(position, actor.root.position)) {
      last.rerouted = true;
      enemy.rerouteUntil = elapsed + 4;
      enemy.tacticGoal = null;
      enemy.unitOrder = null;
    }
    if (last.idle < 20) return;
    enemy.coverAge = 4;
    enemy.exposedTime = 6;
    enemy.tacticDelay = 0;
    enemy.tacticGoal = null;
    enemy.unitOrder = null;
    // Keep the same unit and health; recover only onto an open, supported approach.
    for (let i = 0; i < 32; i++) {
      const angle = yaw + i * 2.4;
      const radius = 14 + (i % 4) * 2;
      const x = actor.root.position.x + Math.sin(angle) * radius;
      const z = actor.root.position.z + Math.cos(angle) * radius;
      const floor = terrain.floorAt(x, z, 0.8);
      if (
        floor === null ||
        Math.abs(floor - actor.root.position.y) > 1.5 ||
        blocked(x, z, 0.8, floor) ||
        enemies.some(
          (other) =>
            other !== enemy &&
            !other.dead &&
            Math.hypot(other.root.position.x - x, other.root.position.z - z) < 2.5
        )
      )
        continue;
      const point = new THREE.Vector3(x, floor, z);
      if (!clearShot(point, actor.root.position)) continue;
      pulse(position.clone(), '#ffb66c', 1);
      position.copy(point);
      pulse(point, '#ffb66c', 1.5);
      enemy.cooldown = Math.max(enemy.cooldown, 1.5);
      enemy.fallVelocity = 0;
      break;
    }
    enemy.engagementWatch = {
      distance: position.distanceTo(actor.root.position),
      cooldown: enemy.cooldown,
      idle: 0,
    };
  }
  function updateEnemies(dt) {
    if (bladeDuel) return;
    if (arenaRun) arenaAttackSchedule.update(enemies, dt);
    coordination.update(enemies, actor.root.position, elapsed);
    hunterTracking.update(dt);
    storyTrail.update(dt, actor.root.position, keys.has('KeyF'));
    for (const enemy of [...enemies]) {
      if (bladeDuel) break;
      if (hunterTracking.watching(enemy)) {
        animateActor(enemy, time, 0);
        continue;
      }
      if (enemy.supportLife != null && !enemy.dead) {
        enemy.supportLife -= dt;
        if (enemy.supportLife <= 0) {
          enemy.dead = true;
          enemy.soresuVisuals?.update(null);
          enemy.retired = true;
          enemy.root.visible = false;
          continue;
        }
      }
      if (enemy.retired) continue;
      if (enemy.arenaGiant) {
        enemy.arenaGiant.update(enemy, dt);
        continue;
      }
      if (practiceMode && !practiceLive && !enemy.dead) {
        enemy.cooldown = 10;
        enemy.castTime = enemy.meleeWindup = 0;
        continue;
      }
      stepAnimationFeedback(enemy, dt);
      recoverInactiveEnemy(enemy, dt);
      if (enemy.dead) {
        if (enemy.objectiveBoss && mission.boss) {
          poseCharacterDefeat(enemy, dt, true);
          enemy.defending = false;
          continue;
        }
        enemy.deathTime -= dt;
        poseCharacterDefeat(enemy, dt, false);
        if (terrain.floorAt(enemy.root.position.x, enemy.root.position.z) === null) {
          enemy.fallVelocity -= dt * 19;
          enemy.root.position.y += enemy.fallVelocity * dt;
        } else
          enemy.root.position.y = Math.max(
            terrain.floorAt(enemy.root.position.x, enemy.root.position.z),
            enemy.root.position.y - dt * 2
          );
        fadeDefeatedCharacter(enemy, enemy.deathTime);
        if (enemy.deathTime <= 0) enemy.root.visible = false;
        continue;
      }
      if (enemy.forceChoke?.remaining > 0) {
        const grip = enemy.forceChoke;
        grip.remaining = Math.max(0, grip.remaining - dt);
        enemy.root.position.y =
          grip.baseY + Math.min(1, (3 - grip.remaining) * 4, grip.remaining * 4) * 0.9;
        enemy.stun = Math.max(enemy.stun || 0, 0.1);
        if (grip.remaining > 0) continue;
        enemy.root.position.y = grip.baseY;
        enemy.forceChoke = null;
      }
      if (enemy.forceMotion?.remaining > 0) {
        const motion = enemy.forceMotion,
          step = Math.min(dt, motion.remaining);
        move(enemy.root, motion.velocity.x * step, motion.velocity.z * step, motion.allowFall);
        motion.remaining = Math.max(0, motion.remaining - step);
      }
      if (
        !enemy.root.userData.flying &&
        (terrain.floorAt(enemy.root.position.x, enemy.root.position.z) === null ||
          enemy.root.position.y < 0)
      ) {
        enemy.fallVelocity -= dt * 19;
        enemy.root.position.y += enemy.fallVelocity * dt;
        if (enemy.root.position.y < (terrain.killHeight ?? -13)) {
          enemy.shield = 0;
          damageEnemy(enemy, 10000);
        }
        continue;
      }
      if (
        !enemy.root.userData.flying &&
        !enemy.climbing &&
        enemy.castKind !== 'pounce' &&
        enemy.root.position.y > 0
      ) {
        let support = terrain.floorAt(enemy.root.position.x, enemy.root.position.z) || 0;
        for (const o of obstacles)
          if (
            obstacleActive(o) &&
            enemy.root.position.y >= o.h - 0.05 &&
            Math.abs(enemy.root.position.x - o.x) < o.w &&
            Math.abs(enemy.root.position.z - o.z) < o.d
          )
            support = Math.max(support, o.h);
        if (enemy.root.position.y > support + 0.02) {
          enemy.fallVelocity -= dt * 19;
          enemy.root.position.y = Math.max(
            support,
            enemy.root.position.y + enemy.fallVelocity * dt
          );
        } else enemy.fallVelocity = 0;
      }
      enemy.reloadClock = Math.max(0, (enemy.reloadClock || 0) - dt);
      if (!enemy.reloadClock && enemy.magazine === 0) enemy.magazine = 6;
      enemy.cooldown -= dt * (enemy.rallied > 0 ? 1.4 : 1);
      enemy.rallied = Math.max(0, (enemy.rallied || 0) - dt);
      enemy.shieldDelay -= dt;
      if ((enemy.kind === 'spider' || enemy.kind === 'rocket') && enemy.telegraph > 0) {
        enemy.telegraph -= dt;
        if (enemy.telegraph <= 0 && actor.root.position.distanceTo(enemy.targetPoint) < 3.5) {
          harm(enemy.kind === 'rocket' ? 32 : 24, enemy.targetPoint, true);
          pulse(enemy.targetPoint, '#fa7d47', 3);
        }
      }
      enemy.stun -= dt;
      const player = actor.root.position;
      const distance = enemy.root.position.distanceTo(player);
      const allyTarget =
        !enemy.objectiveBoss && !enemyVariants[enemy.variant]?.grapple
          ? [
              ...squad.members,
              ...commandos.members,
              ...(fieldStory?.escort ? [fieldStory.escort] : []),
              ...(frontlineBattle?.escort ? [frontlineBattle.escort] : []),
              ...(squadOperation.escort && !squadOperation.escort.down
                ? [squadOperation.escort]
                : []),
            ]
              .filter(
                (u) =>
                  !u.down &&
                  u.root.position.distanceTo(enemy.root.position) < Math.min(18, distance * 0.85)
              )
              .sort(
                (a, b) =>
                  a.root.position.distanceToSquared(enemy.root.position) -
                  b.root.position.distanceToSquared(enemy.root.position)
              )[0]
          : null;
      const target = allyTarget
        ? allyTarget.root.position
        : lureTime > 0 && lurePoint
          ? lurePoint
          : mission.mode === 'defence' &&
              uplink.visible &&
              (!sortie.active || sortie.phase === 'operations') &&
              distance > 12
            ? uplink.position
            : player;
      const delta = target.clone().sub(enemy.root.position);
      delta.y = 0;
      const range = delta.length();
      if (enemy.kind === 'droideka') {
        enemy.rolling = range > (enemy.variant === 'sniper-droideka' ? 38 : 15) && enemy.stun <= 0;
        if (enemy.rolling) {
          enemy.shield = 0;
          enemy.shieldDelay = Math.max(enemy.shieldDelay, 0.8);
          enemy.cooldown = Math.max(enemy.cooldown, 0.8);
        } else if (enemy.shieldDelay <= 0) enemy.shield = Math.min(90, enemy.shield + dt * 35);
        enemy.root.userData.shield.visible = enemy.shield > 0 && !enemy.rolling;
      }
      delta.normalize();
      if (
        (terrain.elevated ||
          blocked(enemy.root.position.x + delta.x * 2, enemy.root.position.z + delta.z * 2)) &&
        range > 3 &&
        !enemy.root.userData.flying &&
        enemy.root.position.y < 0.5
      )
        delta.copy(navigator.direction(enemy.root.position, target));
      const facingYaw = Math.atan2(-delta.x, -delta.z);
      if (enemy.objectiveBoss) {
        const turn = Math.atan2(
          Math.sin(facingYaw - enemy.root.rotation.y),
          Math.cos(facingYaw - enemy.root.rotation.y)
        );
        const rate = enemy.duelHero
          ? enemy.duelMelee
            ? 6
            : 4
          : enemy.variant === 'boss-maul'
            ? 5
            : 2.6;
        enemy.root.rotation.y += THREE.MathUtils.clamp(turn, -rate * dt, rate * dt);
      } else enemy.root.rotation.y = facingYaw;
      if (enemy.stun > 0) {
        interruptEraEnemy(enemy);
        animateActor(enemy, time, 0);
        continue;
      }
      if (enemy.duelHero === 'commandos' && !enemy.deltaSquad) {
        enemy.deltaSquad = Array.from({ length: 3 }, (_, i) => {
          const u = spawn(
            enemy.root.position.x + (i - 1) * 2,
            enemy.root.position.z + 3,
            'clone-commando'
          );
          u.name = ['Fixer', 'Scorch', 'Sev'][i];
          u.hp = u.maxHp = 18;
          u.deltaOwner = enemy;
          u.cooldown = 0.6;
          return u;
        });
      }
      if (enemy.deltaOwner?.dead && !enemy.dead) {
        enemy.dead = true;
        enemy.soresuVisuals?.update(null);
        enemy.retired = true;
        enemy.root.visible = false;
        continue;
      }
      const variantAPI = {
        spawnBatch: (position) => {
          if (enemy.duelHero === 'commandos') {
            if (!enemy.deltaSquad)
              enemy.deltaSquad = Array.from({ length: 3 }, (_, i) => {
                const u = spawn(position.x + (i - 1) * 2, position.z + 3, 'clone-commando');
                u.name = ['Fixer', 'Scorch', 'Sev'][i];
                u.hp = u.maxHp = 18;
                u.deltaOwner = enemy;
                u.cooldown = 0.6;
                return u;
              });
            else
              for (const u of enemy.deltaSquad)
                if (u.dead) {
                  u.dead = false;
                  u.retired = false;
                  u.root.visible = true;
                  u.hp = 18;
                  u.root.position.copy(position);
                  u.root.position.x += u === enemy.deltaSquad[0] ? -2 : 2;
                  u.cooldown = 0.8;
                }
            return;
          }

          if (enemies.some((e) => e.temporaryBatch && !e.dead)) return;
          for (let i = 0; i < 4; i++) {
            const unit = spawn(position.x + (i - 1.5) * 2, position.z + 3, 'clone-commando');
            dressBadBatchMember(unit, i);
            unit.supportLife = 5;
            unit.temporaryBatch = true;
            unit.hp = unit.maxHp = 65;
            unit.cooldown = 1;
          }
        },
        scene,
        effects,
        enemies,
        time,
        player,
        distance,
        move,
        harm,
        pulse,
        spawn,
        targetId: 'player',
        grappleHit(amount, from) {
          const result = harm(amount, from, false, true);
          return result === undefined && state === 'playing' && hp > 0;
        },
        tetherPlayer(point, amount) {
          const delta = point.clone().sub(actor.root.position);
          delta.y = 0;
          delta.normalize().multiplyScalar(amount);
          if (
            terrain.floorAt(
              actor.root.position.x + delta.x,
              actor.root.position.z + delta.z,
              0.45
            ) !== null
          )
            move(actor.root, delta.x, delta.z);
        },
        safeLanding: freeArrival,
        perch(position) {
          for (const o of [...obstacles]
            .filter(
              (o) =>
                obstacleActive(o) &&
                !o.ambient &&
                o.h > 3 &&
                (o.minY || 0) < 1 &&
                Math.hypot(o.x - position.x, o.z - position.z) < 14
            )
            .sort(
              (a, b) =>
                Math.hypot(a.x - position.x, a.z - position.z) -
                Math.hypot(b.x - position.x, b.z - position.z)
            )) {
            const dx = position.x - o.x,
              dz = position.z - o.z,
              point = new THREE.Vector3();
            if (Math.abs(dx) / Math.max(0.1, o.w) > Math.abs(dz) / Math.max(0.1, o.d))
              point.set(
                o.x + Math.sign(dx || 1) * (o.w + 0.8),
                0,
                THREE.MathUtils.clamp(position.z, o.z - o.d, o.z + o.d)
              );
            else
              point.set(
                THREE.MathUtils.clamp(position.x, o.x - o.w, o.x + o.w),
                0,
                o.z + Math.sign(dz || 1) * (o.d + 0.8)
              );
            if (!blocked(point.x, point.z, 0.6) && terrain.floorAt(point.x, point.z, 0.6) !== null)
              return point;
          }
          return position.clone();
        },
        displacePlayer(point, amount) {
          const delta = point.clone().sub(actor.root.position);
          delta.y = 0;
          delta.normalize();
          move(actor.root, delta.x * amount, delta.z * amount, true);
        },
        fire: (origin, target, friendly, damage, tint) =>
          fireBolt(origin, target, friendly, damage, tint, enemy.variant || enemy.kind),
        lineOfSight(origin, target) {
          const delta = target.clone().sub(origin);
          raycaster.set(origin, delta.clone().normalize());
          raycaster.far = delta.length();
          const blocked = raycaster
            .intersectObjects(staticMeshes(), false)
            .some((hit) => hit.distance > 0.3);
          raycaster.far = Infinity;
          return !blocked;
        },
      };
      if ((bossBattle || arenaMode || frontlineRun) && enemy.duelHero) {
        const moving = stepDuel(enemy, dt, {
          playerAttacking: attack > 0.05,
          playerHp: () => hp,
          ...variantAPI,
          dangers: () => bossArena?.dangers() || [],
          supportCount: () => enemies.filter((e) => !e.dead && !e.duelHero).length,
          rocket: (origin, target, life, freeze) =>
            effects.push(createCodyRocket(scene, origin, target, life, freeze)),
          explosion: (point) => {
            combatSound.play('explosion', point);
            impacts.blast(point, 1.1);
          },
          beam: (origin, target, color) => {
            const beam = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([origin, target]),
              new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 })
            );
            scene.add(beam);
            effects.push({ mesh: beam, life: 0.15, max: 0.15, fixed: true, size: 1 });
          },
          difficulty: difficulty.id,
          direction: delta,
          vector: (x, y, z) => new THREE.Vector3(x, y, z),
          notice: combatNotice,
          throwWeapon: (origin, target, kind, color) =>
            effects.push(duelThrow(scene, origin, target, kind, color)),
          warning(point, radius, life, color, action) {
            if (!action) return;
            const cue = duelWindup(scene, action.caster, point, radius, life, color, action.kind);
            if (cue) effects.push(cue);
          },
        });
        if (enemy.duelHero === 'obiwan') {
          if (enemy.duelBuff > 0) {
            enemy.soresuVisuals ||= createHeroAbilityVisuals(scene);
            enemy.soresuVisuals.update({
              hero: 'obiwan',
              origin: enemy.root.position,
              yaw: enemy.root.rotation.y,
              elapsed: 6 - enemy.duelBuff,
              duration: 6,
            });
          } else enemy.soresuVisuals?.update(null);
        }
        const progress =
          enemy.castTime > 0 ? Math.max(0.01, 1 - enemy.castTime / enemy.castDuration) : 0;
        enemy.wreckingPhase =
          enemy.duelHero === 'wrecker' && enemy.castKind === 'demolition' && enemy.castTime > 0
            ? ((1 - enemy.castTime / enemy.castDuration) * 1.75) / 0.65
            : null;
        const firingPose = enemy.presentationShot / 0.16;
        const attackPose = enemy.duelMelee ? progress : firingPose;
        enemy.hunterKnifePhase =
          enemy.duelHero === 'hunter' && enemy.castKind === 'knife'
            ? enemy.castTime > 0
              ? progress * 0.4
              : enemy.recovery > 0
                ? 0.4 + 0.6 * (1 - enemy.recovery / (enemy.hunterRecovery || 1.15))
                : null
            : null;
        animateActor(enemy, time, moving, attackPose, enemy.duelGuard);
        if (!enemy.duelMelee && enemy.castTime > 0) {
          if (enemy.muzzleFlash) enemy.muzzleFlash.visible = false;
          const offhandFlash = enemy.offhand?.getObjectByName('muzzle-flash');
          if (offhandFlash) offhandFlash.visible = false;
        }
        if (enemy.duelMelee && enemy.castKind === 'strike')
          applyCombatPose(enemy, progress, enemy.duelGuard);
        finishCombatMotion(enemy, time, {
          attack: attackPose,
          guard: enemy.duelGuard,
          castKind: enemy.castTime > 0 ? enemy.castKind : null,
          castProgress: progress,
        });
        continue;
      }
      stepEnemyVariant(enemy, dt, variantAPI);
      saber.updateEnemy(
        enemy,
        dt,
        allyTarget
          ? {
              ...variantAPI,
              player: target,
              harm: (amount) =>
                allyTarget.fieldEscort
                  ? harmFieldEscort(amount)
                  : allyTarget.frontlineCarrier
                    ? frontlineBattle.damageCarrier(amount)
                    : allyTarget.commandoMember
                      ? commandos.harm(allyTarget, amount)
                      : squad.harm(allyTarget, amount),
            }
          : variantAPI
      );
      const separation = enemy.root.position.clone().sub(player);
      separation.y = 0;
      const personalSpace = enemy.objectiveBoss ? 1.8 : 1.35;
      if (
        !enemy.root.userData.flying &&
        Math.abs(enemy.root.position.y - player.y) < 2 &&
        separation.length() < personalSpace
      ) {
        const overlap = personalSpace - separation.length();
        if (separation.lengthSq() < 0.001) separation.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        separation.normalize();
        move(enemy.root, separation.x * overlap, separation.z * overlap);
      }
      const common = baseEnemyCombat(enemy.kind, enemy.rolling),
        melee = common.melee;
      const reroute = enemy.rerouteUntil > elapsed && !clearShot(enemy.root.position, target);
      const tactic = reroute
        ? {
            direction: navigator.direction(enemy.root.position, target),
            moving: true,
            canFire: false,
          }
        : coordination.directive(enemy) || enemyTactics.update(enemy, dt, target, elapsed);
      if (tactic) delta.copy(tactic.direction);
      let moving = 0;
      if (
        !enemy.castLock &&
        (tactic ? tactic.moving : range > (enemy.stopRange ?? common.stopRange))
      ) {
        const speed =
          (enemy.variantSpeed ?? common.speed) *
          difficulty.enemySpeed *
          (enemy.legImpaired ? 0.65 : 1) *
          (enemy.rallied > 0 ? 1.3 : 1);
        move(enemy.root, delta.x * dt * speed, delta.z * dt * speed);
        moving = 1;
      }
      // Separate clustered units without letting them pass through barricades.
      for (const other of enemies)
        if (other !== enemy && !other.dead) {
          const distanceSq = enemy.root.position.distanceToSquared(other.root.position);
          if (distanceSq < 1.3 && distanceSq > 0.001) {
            const d = enemy.root.position.clone().sub(other.root.position);
            d.normalize();
            move(enemy.root, d.x * dt, d.z * dt);
          }
        }
      if (
        !enemy.saberManaged &&
        !enemy.rolling &&
        !enemy.castLock &&
        (!tactic || tactic.canFire) &&
        enemy.cooldown <= 0 &&
        !enemy.reloadClock &&
        !(concealment > 0 && distance > 8) &&
        range <
          (enemy.fireRange ??
            (melee
              ? 3.2
              : enemy.kind === 'sniper'
                ? 65
                : enemy.variant === 'mining'
                  ? 9
                  : enemy.variant === 'crab'
                    ? 10
                    : 32))
      ) {
        const origin = enemy.root.position.clone().add(new THREE.Vector3(0, 1.7, 0));
        const aim = target
          .clone()
          .add(new THREE.Vector3(0, hero === 'yoda' && target === player ? 0.75 : 1.3, 0));
        raycaster.set(origin, aim.clone().sub(origin).normalize());
        raycaster.far = origin.distanceTo(aim);
        const cover = raycaster
          .intersectObjects(staticMeshes(), false)
          .some(
            (h) =>
              h.distance > 0.35 &&
              !isDescendant(h.object, target === uplink.position ? uplink : actor.root)
          );
        raycaster.far = Infinity;
        if (!cover) {
          const standardAttack =
            !enemy.variant &&
            !enemy.objectiveBoss &&
            !enemy.training &&
            !['spider', 'rocket', 'droideka', 'stap'].includes(enemy.kind);
          if (standardAttack && !enemy.attackPrimed) {
            enemy.attackPrimed = true;
            enemy.cooldown = common.windup;
            enemy.lockedAim = aim.clone();
            pulse(origin, melee ? '#e7a2ff' : '#ffc273', 0.45);
            if (enemy.kind === 'sniper') {
              const line = new THREE.Line(
                new THREE.BufferGeometry().setFromPoints([origin, aim]),
                new THREE.LineBasicMaterial({ color: '#ff725e', transparent: true, opacity: 0.65 })
              );
              scene.add(line);
              effects.push({ mesh: line, life: 0.85, max: 0.85, size: 1, fixed: true });
            }
            continue;
          }
          if (standardAttack) {
            enemy.attackPrimed = false;
            if (enemy.lockedAim) aim.copy(enemy.lockedAim);
          }
          if (variantAttack(enemy, origin, aim, variantAPI)) {
            // Authored variant wind-ups resolve on a later update.
          } else if (enemy.kind === 'spider' || enemy.kind === 'rocket') {
            enemy.targetPoint = player.clone();
            enemy.targetPoint.y = 0;
            enemy.telegraph = 1.25;
            enemy.cooldown = 4;
            if (enemy.kind === 'rocket') {
              const missile = mesh(
                new THREE.ConeGeometry(0.12, 0.6, 8),
                material('#a6a999', { emissive: '#73351d' }),
                scene,
                ...origin.toArray()
              );
              effects.push({
                mesh: missile,
                life: 1.25,
                max: 1.25,
                size: 1,
                ordnance: true,
                origin: origin.clone(),
                target: enemy.targetPoint.clone(),
              });
            }
            const warning = mesh(
              new THREE.TorusGeometry(3.5, 0.06, 5, 40),
              new THREE.MeshBasicMaterial({ color: '#ff4133', transparent: true }),
              scene,
              enemy.targetPoint.x,
              0.1,
              enemy.targetPoint.z
            );
            warning.rotation.x = Math.PI / 2;
            effects.push({ mesh: warning, life: 1.25, max: 1.25, size: 1, warning: true });
          } else if (melee) {
            if (allyTarget) {
              if (allyTarget.fieldEscort) harmFieldEscort(19);
              else if (allyTarget.frontlineCarrier) frontlineBattle.damageCarrier(19);
              else if (allyTarget.commandoMember) commandos.harm(allyTarget, 19);
              else squad.harm(allyTarget, 19);
            } else harm(19, enemy.root.position);
            enemy.cooldown = 1.25;
            pulse(origin, '#da8dff', 2);
          } else {
            aim.x +=
              (Math.random() - 0.5) *
              (enemy.kind === 'sniper' ? 0.3 : 1.7) *
              (enemy.armImpaired ? 2.5 : 1);
            aim.z += (Math.random() - 0.5) * 1.7;
            if (enemy.kind === 'droideka' || enemy.kind === 'stap') {
              const side = new THREE.Vector3(
                Math.cos(enemy.root.rotation.y),
                0,
                -Math.sin(enemy.root.rotation.y)
              );
              for (const sign of [-1, 1])
                fireBolt(
                  enemy.root.position
                    .clone()
                    .add(new THREE.Vector3(0, 1.4, 0))
                    .addScaledVector(side, sign * 0.73),
                  aim,
                  false,
                  6
                );
            } else {
              fireBolt(origin, aim, false, common.damage);
            }
            if (standardAttack) {
              enemy.magazine = (enemy.magazine ?? 6) - 1;
              if (!enemy.magazine) enemy.reloadClock = 2.6;
            }
            enemy.cooldown = common.interval;
            if (enemy.armImpaired) enemy.cooldown *= 1.35;
          }
        } else {
          move(enemy.root, delta.z * dt * 2, -delta.x * dt * 2);
          enemy.cooldown = 0.2;
        }
      }

      if ((enemy.kind === 'umbaran' || enemy.kind === 'stap') && range < 22)
        move(enemy.root, Math.cos(time) * delta.z * dt * 2, -Math.cos(time) * delta.x * dt * 2);
      animateActor(
        enemy,
        time,
        moving,
        enemy.faction === 'republic' ? enemy.firing / 0.15 : enemy.cooldown > 1.1 ? 0.3 : 0,
        enemy.duelGuard || enemy.defending,
        enemy.reloadClock > 0 ? 1 - enemy.reloadClock / 2.6 : -1
      );
      poseEraEnemy(enemy, time);
      if (enemy.saberManaged && enemy.meleeWindup > 0) {
        enemy.arms[1].rotation.z =
          enemy.strikeSide === 'left' ? 1.1 : enemy.strikeSide === 'right' ? -1.1 : 0;
        enemy.arms[1].rotation.x = enemy.strikeSide === 'high' ? 2.1 : 1.1;
      }
      if (enemy.crouching) {
        enemy.body.position.y -= 0.35;
        enemy.knees?.forEach((k) => (k.rotation.x += 0.65));
      }
      finishCombatMotion(enemy, time, {
        attack: enemy.firing / 0.15 || 0,
        guard: enemy.duelGuard || enemy.defending,
      });
      if (
        enemy.hp < enemy.maxHp * 0.4 &&
        !enemy.objectiveBoss &&
        ['droid', 'heavy', 'security'].includes(enemy.kind)
      ) {
        enemy.sparkClock = (enemy.sparkClock || 0) - dt;
        if (enemy.sparkClock <= 0) {
          enemy.sparkClock = 0.8;
          pulse(enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0)), '#f6a85b', 0.3);
        }
      }
    }
  }
  function updateBolts(dt) {
    if (bladeDuel) return;
    for (let i = bolts.length - 1; i >= 0; i--) {
      if (bladeDuel) break;
      const bolt = bolts[i];
      const old = bolt.mesh.position.clone();
      const step = bolt.speed * dt;
      let nearest = step,
        impact = null;
      raycaster.set(old, bolt.direction);
      raycaster.far = step;
      const wall = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.01);
      if (wall) {
        nearest = wall.distance;
        impact = wall.object.userData.foundryControl
          ? { foundryObject: wall.object }
          : wall.object.userData.fieldProp || 'wall';
      }
      const fuse = specialistMissions.intercept(bolt, raycaster.ray, nearest);
      if (fuse) {
        nearest = fuse.distance;
        impact = { relayFuse: fuse };
      }
      const targets = bolt.friendly
        ? enemies.filter((e) => !e.dead)
        : [
            { root: actor.root, player: true, kind: hero },
            ...squad.members.filter((u) => !u.down),
            ...commandos.members.filter((u) => !u.down),
            ...(fieldStory?.escort ? [fieldStory.escort] : []),
            ...(frontlineBattle?.escort ? [frontlineBattle.escort] : []),
            ...(squadOperation.escort && !squadOperation.escort.down
              ? [squadOperation.escort]
              : []),
            ...(mission.mode === 'defence' &&
            uplink.visible &&
            (!sortie.active || sortie.phase === 'operations')
              ? [{ root: uplink, uplink: true }]
              : []),
          ];
      for (const target of targets) {
        const point = actorIntersection(raycaster.ray, target, nearest);
        if (point) {
          const distance = old.distanceTo(point);
          if (distance <= nearest) {
            nearest = distance;
            impact = target;
          }
        }
      }
      raycaster.far = Infinity;
      if (bolt.friendly)
        for (const e of enemies) {
          if (e.dead || e.objectiveBoss) continue;
          const torso = e.root.position.clone().add(new THREE.Vector3(0, 1.2, 0));
          const along = torso.clone().sub(old).dot(bolt.direction);
          if (along >= 0 && along <= nearest && raycaster.ray.distanceToPoint(torso) < 1.7)
            enemyTactics.hit(e);
        }
      bolt.mesh.position.addScaledVector(bolt.direction, nearest);
      bolt.life -= dt;
      if (impact) {
        if (wall && nearest === wall.distance && impact === 'wall' && wall.face) {
          const normal = wall.face.normal.clone().transformDirection(wall.object.matrixWorld);
          aftermath.impact(wall.point, normal);
        }
        if (impact.player) {
          const incoming = actor.root.position.clone().addScaledVector(bolt.direction, -8);
          const outcome = harm(bolt.damage, incoming, !!bolt.unblockable, true);
          if (
            canReflectProjectile(bolt, outcome, hero === 'obiwan' && ward > 0 && !keys.has('KeyF'))
          ) {
            tutorial.event('deflect');
            const target =
              hero === 'obiwan' && ward > 0
                ? bolt.origin || actor.root.position.clone().addScaledVector(bolt.direction, -60)
                : aimPoint();
            fireBolt(
              actor.blade?.getWorldPosition(new THREE.Vector3()) ||
                actor.root.position
                  .clone()
                  .add(new THREE.Vector3(0, hero === 'yoda' ? 0.8 : 1.5, 0)),
              target,
              true
            );
            const reflected = bolts[bolts.length - 1];
            reflected.damage = Math.max(26, bolt.damage) * (outcome === 'parried' ? 2 : 1);
            combatNotice(
              outcome === 'parried'
                ? 'PERFECT PARRY · AIMED RETURN'
                : 'BOLT DEFLECTED · AIM WITH RETICLE'
            );
          }
        } else if (impact.relayFuse) {
          if (impact.relayFuse.ready) {
            if (bolt.playerShot) {
              combatStats.blasterHits = (combatStats.blasterHits || 0) + 1;
              combatStats.precisionHits = (combatStats.precisionHits || 0) + 1;
            }
            completeRelay(impact.relayFuse.relay);
            combatNotice(
              precisionEncounter.captive(impact.relayFuse.relay)
                ? 'SCOUT FREED · REFUGE OPEN'
                : 'POWER FUSE SEVERED · SALVAGE GUN OFFLINE'
            );
          } else combatNotice('RELAY LOCKED · FOLLOW THE CURRENT OBJECTIVE');
        } else if (impact.foundryObject) {
          if (bolt.friendly) foundry.controlHit(impact.foundryObject, bolt.damage);
        } else if (impact.fieldProp) {
          if (bolt.friendly) frontier.hit(impact, bolt.damage);
        } else if (impact.ally) {
          if (impact.fieldEscort) harmFieldEscort(bolt.damage);
          else if (impact.frontlineCarrier) frontlineBattle.damageCarrier(bolt.damage);
          else if (impact.commandoMember) commandos.harm(impact, bolt.damage);
          else squad.harm(impact, bolt.damage);
        } else if (impact.uplink) {
          if (
            !(shelterTime > 0 && shelterPosition && uplink.position.distanceTo(shelterPosition) < 5)
          )
            uplinkHP -= 3;
        } else if (impact !== 'wall') {
          const precision =
            bolt.friendly &&
            !(impact.shield > 0) &&
            bolt.mesh.position.y - impact.root.position.y > 1.85;
          if (bolt.playerShot) {
            combatStats.blasterHits = (combatStats.blasterHits || 0) + 1;
            if (precision) combatStats.precisionHits = (combatStats.precisionHits || 0) + 1;
          }
          if (impact.duelHero === 'obiwan' && impact.duelBuff > 0) {
            fireBolt(
              bolt.mesh.position.clone(),
              actor.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)),
              false,
              bolt.damage
            );
          } else
            damageEnemy(impact, bolt.damage * (precision ? 1.35 : 1), {
              primary: !!bolt.playerShot,
              hitPoint: bolt.mesh.position.clone(),
            });
          if (precision) combatNotice('PRECISION HIT');
        }
        impacts.hit(bolt.mesh.position, bolt.mesh.material.color, bolt.direction);
      }
      if (impact || bolt.life <= 0) {
        scene.remove(bolt.mesh);
        bolt.mesh.geometry.dispose();
        bolt.mesh.material.dispose();
        bolts.splice(i, 1);
      }
    }
  }
  function completeObjective(won, reason) {
    if (won && !battleObjectives.complete && !fieldStory) return;
    if (won && sortie.active && sortie.phase !== 'escape') {
      sortie.update(0, mission, actor.root.position, false, true);
      return;
    }
    finish(won, reason);
  }
  function completeRelay(relay) {
    if (!relay.active || !battleObjectives.available(relay)) return;
    if (huntRun) {
      try {
        huntRun = inspectHuntClue(localStorage, huntRun.id, relays.indexOf(relay), {
          seconds: elapsed,
          damage: combatStats.damageTaken,
          kills,
        });
      } catch (error) {
        keys.delete('KeyF');
        interactionTap = false;
        relay.progress = 0;
        combatNotice(error.message);
        return;
      }
    }
    voices.emit('objective');
    fieldHospital.complete(relay);
    breachingYard.complete(relay);
    relay.active = false;
    relay.forceComplete = false;
    relay.challengeComplete = true;
    relay.core.material.emissive.set('#282a29');
    relay.ring.material.emissive.set('#282a29');
    energy = Math.min(100, energy + 20);
    if (!huntRun) {
      reinforcements.objective(relay.group.position);
      frontier.objective();
    }
    if (huntRun && huntRun.clues.every(Boolean))
      combatNotice('SURVEY COMPLETE · RETURN TO RENDEZVOUS');
    else hunterTracking.clue(relay);
    pulse(relay.group.position.clone().add(new THREE.Vector3(0, 2, 0)), '#8de3ff', 3);
  }
  function updateMission(dt) {
    const interactionPressed = interactionTap;
    interactionTap = false;
    if (fieldBypass) {
      const remaining = fieldBypass.guards.filter((e) => !e.dead).length,
        near = actor.root.position.distanceTo(fieldBypass.origin) < 8;
      $('objective').textContent = 'Secure the field position';
      $('status').textContent = remaining
        ? `Defeat the response team · ${remaining} remaining`
        : 'Return to the console to finish the field task.';
      if (!remaining && near) {
        challengeTarget = fieldBypass.target;
        fieldBypass = null;
        resolveFieldChallenge(true, 'secured-in-field');
      }
      return;
    }
    if (fieldStory) {
      const view = fieldStory.update(dt, actor.root.position, keys.has('KeyF'));
      if (view) {
        $('objective').textContent = view.title;
        $('status').textContent = view.status;
        $('prompt').textContent = view.prompt;
      }
      return;
    }
    if (frontlineBattle) {
      frontlineBattle.update(dt, keys.has('KeyF'));
      $('objective').textContent = frontlineBattle.title;
      $('status').textContent = frontlineBattle.status;
      $('prompt').textContent = frontlineBattle.prompt(actor.root.position, keys.has('KeyF'));
      return;
    }
    if (arenaRun) {
      if (bacta?.collect(dt, actor.root.position, hp < maxHp)) {
        hp = Math.min(maxHp, hp + Math.ceil(maxHp * 0.25));
        pulse(actor.root.position.clone().add(new THREE.Vector3(0, 1, 0)), '#75ffbc', 2);
      }
      arenaRun.update(dt);
      if (state !== 'playing') return;
      $('objective').textContent = practiceMode
        ? modelLab
          ? 'Model Lab'
          : 'Combat practice'
        : `Arena · wave ${arenaRun.wave}`;
      $('status').textContent = practiceMode
        ? modelLab
          ? 'Defeat Obi-Wan and Mace Windu'
          : 'Press Esc to restart or view your practice report.'
        : 'Clear the wave. Green crosses restore 25% health.';
      return;
    }
    if (bossBattle) {
      $('objective').textContent = `Defeat ${heroes[bossBattle.enemy].name}`;
      $('status').textContent =
        `${currentPlanet.name} · ${difficulty.name} · No extraction required`;
      $('prompt').textContent =
        isSaberHero(hero) && !(hero === 'vizsla' && actor.blasterMode)
          ? 'T · focus opponent · watch for recovery windows'
          : 'Keep moving · aim for recovery windows';
      if (enemies.some((e) => e.duelHero) && enemies.filter((e) => e.duelHero).every((e) => e.dead))
        finish(true, 'Opponent defeated.');
      return;
    }
    // Field lifts remain usable during authored squad operations as well as ordinary objectives.
    if (
      frontier.riding ||
      frontier.lifts.some(
        (lift) =>
          Math.hypot(
            actor.root.position.x - lift.position.x,
            actor.root.position.z - lift.position.z
          ) < 2.3 &&
          (Math.abs(actor.root.position.y) < 1 || Math.abs(actor.root.position.y - lift.height) < 1)
      )
    ) {
      const liftPrompt = frontier.update(dt, keys.has('KeyF'), false);
      if (liftPrompt) {
        $('prompt').textContent = liftPrompt;
        return;
      }
    }
    if (squadOperation.update(dt, actor.root.position, keys.has('KeyF'))) return;
    const assistance = ambient.assist(
      dt,
      actor.root.position,
      keys.has('KeyF'),
      !!tutorialLesson ||
        foundry.enabled ||
        frontier.props.some(
          (p) => p.active && p.type === 'terminal' && p.position.distanceTo(actor.root.position) < 4
        ) ||
        frontier.lifts.some((l) => l.position.distanceTo(actor.root.position) < 4) ||
        (sortie.active && sortie.phase !== 'operations') ||
        relays.some(
          (r) => r.active && r.group.visible && r.group.position.distanceTo(actor.root.position) < 5
        ) ||
        actor.root.position.distanceTo(uplink.position) < 5 ||
        actor.root.position.distanceTo(new THREE.Vector3(layout.exit[0], 0, layout.exit[1])) < 6 ||
        squad.members.some(
          (u) => u.down && !u.dead && u.root.position.distanceTo(actor.root.position) < 4
        )
    );
    if (assistance?.complete) {
      hp = Math.min(maxHp, hp + maxHp * 0.12);
      energy = Math.min(100, energy + 15);
      combatNotice(
        `${assistance.name.toUpperCase()} SECURED · MEDICAL SUPPLIES +12% HEALTH / +15 ENERGY`
      );
    }
    if (assistance?.prompt && keys.has('KeyF')) {
      $('prompt').textContent = assistance.prompt;
      return;
    }
    if (foundry.update(dt, actor.root.position, keys.has('KeyF'))) return;
    const nativeBusy =
      relays.some(
        (r) => r.active && r.group.visible && r.group.position.distanceTo(actor.root.position) < 3.7
      ) ||
      (uplink.visible && uplink.position.distanceTo(actor.root.position) < 4);
    const fieldPrompt = frontier.update(dt, keys.has('KeyF'), nativeBusy);
    if (state !== 'playing') return;
    if (fieldPrompt) {
      $('prompt').textContent = fieldPrompt;
      if (keys.has('KeyF')) return;
    }

    if (
      tutorial.update(dt, {
        position: actor.root.position,
        yaw,
        sprinting,
        aiming,
        stats: combatStats,
        enemies,
        working: keys.has('KeyF'),
      })
    )
      return;
    if (sortie.update(dt, mission, actor.root.position, keys.has('KeyF'), baseReadyToExtract()))
      return;
    if (
      battleObjectives.update(
        dt,
        actor.root.position,
        keys.has('KeyF'),
        (!sortie.active || sortie.phase === 'operations') && primaryReadyToExtract()
      )
    )
      return;
    let prompt = '';
    const position = actor.root.position;
    const working = keys.has('KeyF');
    if (mission.mode === 'elimination') {
      const remaining = enemies.filter((enemy) => !enemy.dead).length + reinforcements.pending;
      $('objective').textContent = remaining
        ? `${mission.label || mission.title || 'Clear approach'} · ${remaining} remaining`
        : 'Approach clear · reach the gunship';
      $('status').textContent = storyChapter?.location || currentPlanet.name;
      if (
        !remaining &&
        position.distanceTo(new THREE.Vector3(layout.exit[0], 0, layout.exit[1])) < 5
      )
        completeObjective(true, 'The approach is clear.');
    } else if (mission.mode !== 'defence') {
      const active = relays.filter((r) => r.active);
      $('objective').textContent = active.length
        ? `${mission.verb} · ${3 - active.length}/3`
        : enemies.some((e) => (e.kind === 'boss' || e.objectiveBoss) && !e.dead)
          ? `Defeat the ${mission.enemyFaction === 'republic' ? 'Republic commando captain' : 'MagnaGuard commander'}`
          : huntRun
            ? 'Return to rendezvous'
            : 'Return to the gunship';
      for (const relay of active) {
        if (!battleObjectives.available(relay)) continue;
        relay.ring.rotation.z += dt;
        const distance = position.distanceTo(relay.group.position);
        if (distance < 3.5) {
          if (engineeringYard.has(relay)) {
            prompt = engineeringYard.prompt(relay);
            if (interactionPressed) engineeringYard.tap(relay);
            continue;
          }
          if (storyTrail.enabled) {
            prompt = storyTrail.prompt(relay);
            if (interactionPressed) storyTrail.tap(relay);
            continue;
          }
          const collecting =
            mission.mode === 'recovery' && !fieldHospital.has(relay) && !breachingYard.has(relay);
          const assistance = specialistMissions.assist(relay);
          prompt = collecting
            ? aerialRescue.skipChallenge(relay)
              ? `F · Signal evacuation for ${relay.name}`
              : precisionEncounter.captive(relay)
                ? `F · Use the release console for ${relay.name}`
                : hunterTracking.enabled
                  ? `F · Examine ${relay.name}`
                  : `F · Collect ${relay.name}`
            : holdPrompt(
                `${assistance.rate > 1 ? 'Squad link · ' : ''}${relay.name} · ${mission.verb.toLowerCase()}`,
                relay.progress / assistance.rate,
                mission.seconds / assistance.rate
              );
          if (working || relay.forceComplete || (collecting && interactionPressed)) {
            if (working && assistance.rate > 1 && !relay.challengeComplete) {
              relay.challengeComplete = true;
              combatNotice('SQUAD LINK · HOLD F TO DISABLE THE RELAY');
            }
            relay.progress = collecting ? mission.seconds : relay.progress + dt * assistance.rate;
            if (storyChapter?.id === 'story-fives-1' && !relay.challengeComplete) {
              relay.progress = 0;
              investigation.open(relays.indexOf(relay), () => {
                relay.challengeComplete = true;
                completeRelay(relay);
              });
              return;
            }
            const index = relays.indexOf(relay),
              sideTypes = sideChallengeTypes;
            const type =
              index === 0 && mission.challenge
                ? mission.challenge
                : sideTypes[(index + currentPlanet.id.length + layout.variant) % sideTypes.length];
            const hasChallenge = !!mission.challenge || (index + currentPlanet.id.length) % 3 === 0;
            if (
              hasChallenge &&
              !hunterTracking.enabled &&
              !fieldHospital.has(relay) &&
              !breachingYard.has(relay) &&
              !aerialRescue.skipChallenge(relay) &&
              !relay.challengeComplete &&
              relay.progress >= Math.min(1, mission.seconds)
            ) {
              beginFieldChallenge(relay, type);
              return;
            }
            if (relay.progress >= mission.seconds) {
              completeRelay(relay);
            }
          }
        }
      }
      if (
        mission.deadline &&
        active.length &&
        elapsed - operationStartedAt >= mission.deadline * difficulty.deadline
      ) {
        finish(false, 'The control network completed its emergency lockdown.');
        return;
      }
      if (!active.length && !commander) {
        commander = true;
        if (mission.mode === 'assault') {
          const captain = spawn(
            ...layout.encounters[8],
            mission.enemyFaction === 'republic' ? 'clone-commando' : 'boss'
          );
          captain.objectiveBoss = true;
          if (mission.enemyFaction === 'republic') captain.hp = captain.maxHp = 340;
          reinforcements.schedule(2, null, 2);
        }
      }
      if (
        commander &&
        !enemies.some((e) => (e.kind === 'boss' || e.objectiveBoss) && !e.dead) &&
        position.distanceTo(new THREE.Vector3(layout.exit[0], 0, layout.exit[1])) < 5
      )
        completeObjective(
          true,
          `${mission.title} complete. Your forces secured the objective on ${currentPlanet.name}.`
        );
      $('status').textContent =
        `${huntRun ? `${huntRun.clues.filter(Boolean).length}/3 fresh signs recorded` : `${enemies.filter((e) => !e.dead).length} hostile units`} ${mission.deadline ? `· lockdown in ${Math.max(0, Math.ceil(mission.deadline * difficulty.deadline - (elapsed - operationStartedAt)))}s` : ''} · ${hasFloatJump(hero) ? `E ${profile.ability} / Space twice: high jump, slow descent` : profile.force ? `E ${profile.ability} / Space twice: directional double jump` : profile.melee ? `E ${profile.ability} / Space jump` : `E ${profile.ability} / R reload`}`;
    } else {
      const living = enemies.filter((e) => !e.dead).length;
      if (living === 0 && reinforcements.pending === 0 && wave < mission.waves) {
        waveDelay -= dt;
        if (waveDelay <= 0) {
          wave++;
          waveDelay = 5;
          reinforcements.schedule(
            Math.min(reinforcements.rules.cap, reinforcements.rules.objective + wave),
            null,
            1.5
          );
        }
      }
      const complete =
        (!mission.challenge || beaconChallengeComplete) &&
        (mission.duration
          ? defenceElapsed >= mission.duration
          : wave === mission.waves && living === 0 && reinforcements.pending === 0);
      $('objective').textContent =
        mission.challenge && !beaconChallengeComplete
          ? 'Connect the uplink · hold F at the beacon'
          : complete
            ? 'Uplink transmitted · reach the gunship'
            : mission.duration
              ? `${mission.label} · ${Math.max(0, Math.ceil(mission.duration - defenceElapsed))}s`
              : `Protect the uplink · wave ${Math.max(1, wave)}/${mission.waves}`;
      $('status').textContent =
        `Uplink integrity ${Math.max(0, Math.ceil(uplinkHP))}% · ${living} hostiles${living === 0 && !complete ? ` · reinforcements in ${Math.ceil(waveDelay)}s` : ''}`;
      if (position.distanceTo(uplink.position) < 4 && !complete) {
        prompt =
          mission.challenge && !beaconChallengeComplete
            ? 'Press F · establish uplink through a field challenge'
            : holdPrompt('repair uplink', uplinkHP / 9, 100 / 9, 'consumes ability energy');
        if (working && mission.challenge && !beaconChallengeComplete) {
          beginFieldChallenge('beacon', mission.challenge);
          return;
        }
        if (working && energy > 0 && uplinkHP < 100) {
          uplinkHP = Math.min(100, uplinkHP + dt * 9);
          energy = Math.max(0, energy - dt * 12);
        }
      }
      if (uplinkHP <= 0) finish(false, 'Enemy forces destroyed the uplink.');
      if (complete && position.distanceTo(new THREE.Vector3(layout.exit[0], 0, layout.exit[1])) < 5)
        completeObjective(
          true,
          'The transmission is away. Allied reinforcements have the extraction coordinates.'
        );
    }
    if (
      position.distanceTo(new THREE.Vector3(layout.exit[0], 0, layout.exit[1])) < 6 &&
      !readyToExtract()
    )
      prompt = 'Extraction locked · complete your objective first';
    if (!prompt && terrain.elevated && terrain.floorAt(position.x, position.z, 1.25) === null)
      prompt = 'PLATFORM EDGE · watch your footing';
    if (!prompt) {
      const civilian = ambient.civilians.find(
        (c) => c.root.visible && !c.evacuated && c.root.position.distanceTo(position) < 3.5
      );
      if (civilian)
        prompt =
          assistance?.prompt ||
          `${civilian.name} · ${civilian.animal ? 'WILDLIFE' : 'NON-COMBATANT'} · ${civilian.helped ? 'SECURED' : civilian.mood.toUpperCase()}`;
    }
    if (!prompt) {
      const target = enemies
        .filter((e) => !e.dead)
        .find((e) => {
          const point = e.root.position
            .clone()
            .add(new THREE.Vector3(0, 1.4, 0))
            .project(camera);
          return point.z < 1 && Math.abs(point.x) < 0.08 && Math.abs(point.y) < 0.1;
        });
      if (target)
        prompt = `${enemyNames[target.variant || target.kind]} · ${Math.ceil(target.hp)} HP${target.shield > 0 ? ` · shield ${Math.ceil(target.shield)}` : ''}`;
    }
    const featurePrompt = worldFeatures.update(dt, {
      position,
      working,
      objectiveBusy:
        relays.some(
          (r) => r.active && r.group.visible && r.group.position.distanceTo(position) < 3.7
        ) ||
        (mission.mode === 'defence' && uplink.position.distanceTo(position) < 4),
      enemies,
      enemyHit: damageEnemy,
      harm,
      notice: combatNotice,
      heal(amount) {
        hp = Math.min(maxHp, hp + amount);
      },
      energize(amount) {
        energy = Math.min(100, energy + amount);
        ammo = hero === 'crosshair' ? 5 : 24;
      },
      shield(duration, position) {
        fieldPosition = position.clone();
        fieldWard = duration;
      },
      focus(duration) {
        powerBoost = duration;
      },
      veil(duration) {
        concealment = duration;
      },
      cool(duration) {
        hazards.suppress(duration);
      },
      lure(point, duration) {
        lurePoint = point.clone();
        lureTime = duration;
      },
      launch(speed) {
        velocityY = speed;
        jumps = Math.max(1, jumps);
      },
      push(x, z) {
        move(actor.root, x, z);
      },
      moveEnemy: move,
      routesChanged() {
        navigator.clear();
        tacticalMap.refresh();
      },
    });
    if (featurePrompt && !prompt.startsWith('Hold F')) prompt = featurePrompt;
    if (fieldPrompt && !nativeBusy) prompt = fieldPrompt;
    $('prompt').textContent = prompt;
  }
  function update(dt) {
    if (bladeDuel) return;
    bladeDuelCooldown = Math.max(0, bladeDuelCooldown - dt);
    if (bossBattle && duelCountdown > 0) {
      duelCountdown = Math.max(0, duelCountdown - dt);
      const text = duelCountdown > 0 ? String(Math.ceil(duelCountdown)) : 'FIGHT';
      if (duelBanner.textContent !== text) duelBanner.textContent = text;
      duelBanner.hidden = duelCountdown === 0;
      keys.clear();
      mouseDown = aiming = false;
      poseCharacterDance(actor, hero, 'arrival', performanceDurations.arrival - duelCountdown);
      for (const e of enemies) {
        if (e.duelHero)
          poseCharacterDance(
            e,
            e.duelHero,
            'arrival',
            performanceDurations.arrival - duelCountdown
          );
      }
      if (duelCountdown === 0) {
        clearCharacterDance(actor);
        for (const e of enemies) if (!e.arenaGiant) clearCharacterDance(e);
      }
      updateCamera(dt);
      return;
    }
    if (moments.active) {
      moments.update(dt);
      return;
    }
    if (arrivalScene.active) {
      if (!bossBattle && !arenaMode) frontier.advance(dt);
      arrivalScene.update(dt);
      return;
    }
    if (foundry.cinematic) {
      for (const unit of [actor, ...squad.members]) animateActor(unit, time, 0);
      foundry.update(dt, actor.root.position, false);
      foundry.frame(camera, dt);
      return;
    }
    if (!bossBattle && !arenaMode) frontier.advance(dt);
    for (const field of effects)
      if (field.spiritSnare && field.life > 0) {
        for (const enemy of enemies)
          if (
            !enemy.dead &&
            Math.abs(enemy.root.position.y - field.mesh.position.y) < 3 &&
            Math.hypot(
              enemy.root.position.x - field.mesh.position.x,
              enemy.root.position.z - field.mesh.position.z
            ) < 5
          ) {
            const source = field.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
            const end = enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0));
            if (!clearDamageLine(source, end)) continue;
            damageEnemy(enemy, 18 * dt, { noStagger: true });
            if (
              !enemy.objectiveBoss &&
              enemy.kind !== 'boss' &&
              !enemy.variant?.startsWith('boss-')
            )
              enemy.stun = Math.max(enemy.stun || 0, 0.25);
          }
      }
    const working = keys.has('KeyF');
    yaw = targeting.update(
      dt,
      yaw,
      isSaberHero(hero) && !(hero === 'vizsla' && actor.blasterMode) && !working
    );
    if (working) attackBuffer = null;
    else if (attackBuffer) {
      attackBuffer.remaining -= dt;
      if (attackBuffer.remaining <= 0) attackBuffer = null;
    }
    stepAnimationFeedback(actor, dt);
    saber.step(dt, actor, aiming && !working && attack <= 0.05);
    elapsed += dt;
    $('unstuck-hint').hidden =
      bossBattle ||
      working ||
      !stillness.update(
        actor.root.position,
        dt,
        [...keys].some((k) =>
          [
            'KeyW',
            'KeyA',
            'KeyS',
            'KeyD',
            'ArrowUp',
            'ArrowDown',
            'ArrowLeft',
            'ArrowRight',
          ].includes(k)
        ) || Math.hypot(...Object.values(controllerMovement(0, 0))) > 0.2
      );
    if (elapsed - lastSafeSample > 1) {
      lastSafeSample = elapsed;
      const p = actor.root.position;
      const floor = terrain.floorAt(p.x, p.z, 0.65);
      if (
        floor !== null &&
        Math.abs(p.y - floor) < 0.1 &&
        !blocked(p.x, p.z, 0.8, p.y, playerHeight())
      ) {
        safeTrail.push({ x: p.x, z: p.z, y: floor });
        if (safeTrail.length > 30) safeTrail.shift();
      }
    }
    resumeProtection = Math.max(0, resumeProtection - dt);
    if (
      mission.mode === 'defence' &&
      (!sortie.active || sortie.phase === 'operations') &&
      (!mission.challenge || beaconChallengeComplete)
    )
      defenceElapsed += dt;
    jetTime = Math.max(0, jetTime - dt);
    evadeTime = Math.max(0, evadeTime - dt);
    actor.jetting = jetTime > 0 || (hero === 'bokatan' && jumps > 0);
    actor.rocketBooting = evadeTime > 0;
    sidiousSpin = Math.max(0, sidiousSpin - dt);
    if (hasGuardSaber(hero)) {
      actor.spinning = hero === 'sidious' && sidiousSpin > 0;
      actor.weapon.visible = actor.spinning || (aiming && !working && energy > 1 && saber.canGuard);
    }
    grievousDefense = Math.max(0, grievousDefense - dt);
    if (hero === 'grievous') {
      actor.defending = grievousDefense > 0;
      if (actor.defending)
        for (const enemy of enemies)
          if (!enemy.dead && enemy.root.position.distanceTo(actor.root.position) < 3.5) {
            damageEnemy(enemy, 24 * dt);
            enemy.stun = Math.max(enemy.stun, 0.1);
          }
    }
    regenDelay = Math.max(0, regenDelay - dt);
    medicalPacks.update(
      dt,
      actor.root.position,
      !working && hp < maxHp && ['operations', 'escape'].includes(sortie.phase)
    );
    if (!working) hp = passiveHealing(hero, hp, maxHp, regenerationDelay - regenDelay, dt);
    if (hero === 'talzin' && aiming && !working && cooldown <= 0 && energy >= 1.5) {
      energy -= 1.5;
      cooldown = 0.25;
      attack = 0.15;
      combatStats.shots++;
      voices.emit('attack');
      lightningStrike(5, 14, false, '#67ef8a', 0.08);
      combatSound.play('lightning');
    }
    if (actor.forceBarrier) {
      const blocking = false;
      actor.forceBarrier.visible = blocking;
      if (blocking) {
        energy = Math.max(0, energy - dt * 10);
        actor.forceBarrier.material.opacity = 0.14 + Math.sin(time * 12) * 0.035;
      }
    }
    shelterTime = Math.max(0, shelterTime - dt);
    fieldWard = Math.max(0, fieldWard - dt);
    powerBoost = Math.max(0, powerBoost - dt);
    concealment = Math.max(0, concealment - dt);
    lureTime = Math.max(0, lureTime - dt);
    roarTime = Math.max(0, roarTime - dt);
    actor.rallying = hero === 'tarfful' && roarTime > 5.4;
    ward = Math.max(0, ward - dt);
    parryWindow = Math.max(0, parryWindow - dt);
    parryRecovery = Math.max(0, parryRecovery - dt);
    coyote = Math.max(0, coyote - dt);
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    recoil *= Math.exp(-12 * dt);
    $('incoming-direction').style.opacity = String(hurt * 1.8);
    cooldown = Math.max(0, cooldown - dt);
    ability = Math.max(0, ability - dt);
    attack = Math.max(0, attack - dt);
    if (attackBuffer && cooldown <= 0 && !saberPending && attack <= 0.08) attackNow();
    if (saberPending && currentStrike && attack <= currentStrike.impactAt) {
      saberPending = false;
      if (!working) {
        frontier.melee(actor.root.position);
        const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        for (const enemy of enemies) {
          if (enemy.dead || !clearShot(actor.root.position, enemy.root.position)) continue;
          const delta = enemy.root.position.clone().sub(actor.root.position);
          if (
            delta.length() <
              Math.max(currentStrike.reach, hero === 'savage' || hero === 'maul' ? 3.5 : 0) +
                (enemy.arenaGiant?.radius || 0) &&
            facing.dot(delta.normalize()) > currentStrike.arc
          ) {
            const contact = meleeContactPoint(
              actor.root.position,
              enemy.root.position,
              enemy.arenaGiant ? enemy.arenaGiant.radius * 0.8 : 0.55
            );
            damageEnemy(
              enemy,
              saber.damage(
                enemy,
                currentStrike,
                (enemy.objectiveBoss
                  ? profile.damage * 0.65
                  : profile.damage * (1 + heroLevel * 0.1)) * currentStrike.multiplier
              ),
              {
                primary: true,
                guardResolved: true,
                heavy: currentStrike.heavy,
                blocked: enemy.lastGuardedStrike,
                hitPoint: contact,
              }
            );
            if (bladeDuel) return;
            battleDirection.strike(currentStrike.heavy, enemy.guardBroken > 0);
            impacts.hit(
              contact,
              enemy.lastGuardedStrike || enemy.shield > 0 ? '#79caff' : '#ffc066',
              facing
            );
            meleeContact.hit(
              contact,
              facing,
              enemy.lastGuardedStrike || enemy.shield > 0,
              currentStrike.heavy
            );
            if (
              !enemy.lastGuardedStrike &&
              !enemy.arenaGiant &&
              !enemy.objectiveBoss &&
              !enemy.duelHero
            )
              move(enemy.root, facing.x * 0.25, facing.z * 0.25, false);
          }
        }
      }
    }
    hitTime = Math.max(0, hitTime - dt);
    hurt = Math.max(0, hurt - dt);
    energy = Math.min(
      100,
      energy + dt * ((aiming && profile.force ? 1 : 5) + (arenaRun?.bonuses.recharge || 0))
    );
    if (reload > 0) {
      reload = Math.max(0, reload - dt);
      if (reload <= 0) ammo = hero === 'crosshair' ? 5 : 24;
    }
    let { x, z } = controllerMovement(
      (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
      (keys.has('KeyS') ? 1 : 0) - (keys.has('KeyW') ? 1 : 0)
    );
    const moving = Math.hypot(x, z);
    cloneWarsAbilities.update(dt, working, moving);
    sprinting = !!(
      moving &&
      !working &&
      !aiming &&
      !mouseDown &&
      attack <= 0 &&
      reload <= 0 &&
      (keys.has('ShiftLeft') || keys.has('ShiftRight'))
    );
    const targetSpeed =
      profile.speed *
      cloneWarsAbilities.speedScale() *
      Math.min(1, moving) *
      strideScale(x, z) *
      (aiming ? 0.53 : sprinting ? 1.55 : 1);
    locomotionSpeed = THREE.MathUtils.damp(
      locomotionSpeed,
      moving && !working ? targetSpeed : 0,
      16,
      dt
    );
    if (working) locomotionSpeed = 0;
    if (moving && !working && evadeTime <= 0) {
      x /= moving;
      z /= moving;
      const speed = locomotionSpeed * (fieldStory?.carrying ? 0.8 : 1);
      move(
        actor.root,
        (x * Math.cos(yaw) + z * Math.sin(yaw)) * speed * dt,
        (-x * Math.sin(yaw) + z * Math.cos(yaw)) * speed * dt
      );
    }
    if (evadeTime > 0 && !working)
      move(actor.root, rocketDirection.x * 14 * dt, rocketDirection.z * 14 * dt, true);
    actor.root.rotation.y = yaw;
    let floor = terrain.floorAt(actor.root.position.x, actor.root.position.z);
    // Landing on low cover uses the same dimensions as horizontal collision.
    if (floor !== null)
      for (const obstacle of obstacles) {
        if (!obstacleActive(obstacle)) continue;
        if (
          !obstacle.disabled &&
          actor.root.position.y >= obstacle.h - 0.01 &&
          Math.abs(actor.root.position.x - obstacle.x) < obstacle.w &&
          Math.abs(actor.root.position.z - obstacle.z) < obstacle.d
        )
          floor = Math.max(floor, obstacle.h);
      }
    if (floor !== null && Math.abs(actor.root.position.y - floor) < 0.03 && velocityY <= 0)
      coyote = 0.12;
    if (floor === null && actor.root.position.y <= 0 && jumps === 0 && coyote <= 0) jumps = 1;
    let landedThisFrame = false;
    const lastY = actor.root.position.y;
    if (evadeTime > 0 && !working) {
      velocityY = 11;
    } else if (['jango', 'sabine'].includes(hero) && !working) {
      const jet = jetpackFlight(
        {
          hero,
          held: keys.has('Space'),
          boosted: jetTime > 0,
          velocity: velocityY,
          height: actor.root.position.y - (floor ?? 0),
          energy,
          exhausted: actor.jetExhausted,
        },
        dt
      );
      actor.jetExhausted = jet.exhausted;
      actor.jetting = jet.jetting;
      energy = jet.energy;
      velocityY = jet.jetting ? jet.velocity : fallingSpeed(hero, velocityY, dt, false);
    } else velocityY = fallingSpeed(hero, velocityY, dt, jumps === 2);
    actor.root.position.y += velocityY * dt;
    if (velocityY > 0) {
      const height = playerHeight();
      for (const obstacle of obstacles)
        if (
          obstacleActive(obstacle) &&
          obstacle.minY > 0 &&
          lastY + height <= obstacle.minY + 0.01 &&
          actor.root.position.y + height >= obstacle.minY &&
          Math.abs(actor.root.position.x - obstacle.x) < obstacle.w + 0.4 &&
          Math.abs(actor.root.position.z - obstacle.z) < obstacle.d + 0.4
        ) {
          actor.root.position.y = obstacle.minY - height;
          velocityY = 0;
        }
    }
    if (floor !== null && velocityY <= 0 && lastY >= floor && actor.root.position.y <= floor) {
      landedThisFrame = velocityY < -2;
      actor.root.position.y = floor;
      velocityY = 0;
      jumps = 0;
      actor.flipElapsed = null;
      poseJumpFlip(actor.flipPivot, null);
      coyote = 0.12;
      if (jumpBuffer > 0) tryJump();
    }
    if (medicalCheckpointPending && !mission.boss && velocityY === 0 && saveCheckpoint())
      medicalCheckpointPending = false;
    if (actor.root.position.y < (terrain.killHeight ?? -13)) {
      hp = 0;
      $('health').value = 0;
      $('health-label').textContent = '0 HP';
      finish(
        false,
        `You fell from the ${currentPlanet.name} walkways. Watch the illuminated deck edges and unrailed gaps.`
      );
      return;
    }
    if (mouseDown) attackNow();
    actor.artJump = jumps;
    actor.artAirborne = jumps > 0 || velocityY !== 0;
    const knifePose = cloneWarsAbilities.presentation();
    actor.hunterKnifePhase = knifePose?.hero === 'hunter' ? 1 - knifePose.remaining / 0.55 : null;
    actor.wreckingPhase = knifePose?.hero === 'wrecker' ? knifePose.elapsed / 0.65 : null;
    animateActor(
      actor,
      time,
      working ? 0 : moving * (sprinting ? 1.4 : 1),
      attack / (meleeEquipped() ? currentStrike?.duration || 0.38 : 0.15),
      (aiming || ward > 0) && !working && (!actor.blade || attack <= 0.05),
      reload > 0 ? 1 - reload / 1.65 : -1
    );
    if (actor.flipElapsed !== null && actor.flipElapsed !== undefined) {
      actor.flipElapsed += dt;
      const t = Math.min(1, actor.flipElapsed / 0.48);
      poseJumpFlip(actor.flipPivot, actor.flipElapsed, actor.flipAxis);
      actor.legs.forEach((leg) => {
        leg.rotation.x = -0.8 * Math.sin(Math.PI * t);
      });
      actor.knees?.forEach((knee) => {
        knee.rotation.x = 1.4 * Math.sin(Math.PI * t);
      });
      if (t === 1) {
        actor.flipElapsed = null;
        poseJumpFlip(actor.flipPivot, null);
      }
    }
    applyCombatPose(actor, attack / (currentStrike?.duration || 0.38), aiming && attack <= 0.05);
    saber.pose(
      actor,
      attack,
      currentStrike,
      (aiming || (hero === 'obiwan' && ward > 0)) && !working && attack <= 0.05
    );
    actor.presentationControls ||= {};
    actor.presentationControls.working = working;
    actor.presentationControls.interacting =
      working && !bossBattle && $('prompt').textContent.includes('Hold F');
    animateLocomotion(actor, dt, {
      moving: working ? 0 : moving,
      sprinting,
      vertical: velocityY,
      grounded: floor !== null && Math.abs(actor.root.position.y - floor) < 0.03,
      landing: landedThisFrame,
      yaw,
    });
    finishCombatMotion(actor, time, {
      attack: attack / (currentStrike?.duration || 0.38),
      guard: (aiming || (hero === 'obiwan' && ward > 0)) && attack <= 0.05,
      working,
    });
    const squadPrompt = squad.update(dt, enemies, working, time);
    if (!arenaMode || currentPlanet.frontierPack)
      ambient.update(dt, actor.root.position, enemies, attack > 0 || mouseDown);
    aftermath.update(dt);
    updateEnemyReadability(enemies, time);
    if (!arenaMode)
      reinforcements.update(dt, sortie.active ? sortie.phase : 'operations', baseReadyToExtract());
    updateEnemies(dt);
    if (bladeDuel) return;
    if (hero === 'commandos') commandos.update(dt, time, aimPoint());
    if (arenaRun)
      spaceArenaGiants(enemies, dt, (point, radius) =>
        clampArenaPosition(currentPlanet.id, point, radius)
      );
    updateBolts(dt);
    if (bladeDuel) return;
    if (bossArena && state === 'playing')
      $('hazard-status').textContent = bossArena.update(dt, actor.root.position, enemies);
    const revivingSquadmate = !!squadPrompt && working;
    if (revivingSquadmate) keys.delete('KeyF');
    updateMission(dt);
    if (revivingSquadmate) keys.add('KeyF');
    if (state === 'playing') {
      checkpointUpdate(dt);
      if (!bossBattle) battleAtmosphere.update(dt);
    }
    if (state !== 'playing') return;
    if (squadPrompt && (revivingSquadmate || !$('prompt').textContent.includes('Hold F')))
      $('prompt').textContent = squadPrompt;
    if (state === 'playing' && !bossBattle)
      $('hazard-status').textContent = hazards.update(
        dt,
        { position: actor.root.position, profile },
        harm,
        enemies,
        damageEnemy
      );
    updateCamera(dt);
    if (state === 'playing' && !tutorialLesson && !bossBattle && !arenaMode) {
      const final = battleObjectives.snapshot(),
        boss = enemies.find((e) => (e.objectiveBoss || e.kind === 'boss') && !e.dead),
        focus =
          squadOperation.target()?.position ||
          foundry.target()?.position ||
          battleObjectives.target()?.position ||
          boss?.root.position ||
          relays.find((r) => r.active && battleObjectives.available(r))?.group.position ||
          extraction.position;
      moments.observe({
        stage: squadOperation.active
          ? `squad-${squadOperation.stage}`
          : foundry.enabled
            ? `foundry-${foundry.stage}`
            : sortie.active
              ? sortie.phase
              : 'operations',
        title: squadOperation.active
          ? `STAGE ${squadOperation.stage + 1} · ${squadOperation.stage === 3 ? 'EXTRACTION' : squadOperations[currentPlanet.id].controls[squadOperation.stage]}`
          : foundry.enabled
            ? `FURNACE NINE · ${foundry.stage.toUpperCase()}`
            : sortie.phase === 'escape'
              ? 'EXTRACTION WINDOW OPEN'
              : 'NEW ORDERS · ' + sortie.phase.toUpperCase(),
        wave,
        relays: relays.filter((r) => !r.active).length,
        final: final.complete ? 'complete' : final.triggered ? 'active' : 'pending',
        boss: boss && boss.hp < boss.maxHp * 0.5 ? 'critical' : 'guarded',
        focus,
        location: currentPlanet.name,
      });
    }
    deploymentTransports.update(dt);
    battleDirection.update(dt, foundry.enabled ? foundry.stage : sortie.phase, hp / maxHp);
    if (!tutorialLesson && !foundry.enabled && !bossBattle) {
      const final = battleObjectives.snapshot(),
        count = relays.filter((r) => !r.active).length;
      let labels = squadOperation.active
        ? ['Approach', 'Control site', 'Special operation', 'Extraction']
        : mission.mode === 'defence'
          ? ['Uplink', 'Hold perimeter', 'Final transmission', 'Extraction']
          : mission.mode === 'elimination'
            ? ['Clear approach', 'Confirm corridor', 'Final authorization', 'Extraction']
            : ['Access', 'Isolation', 'Mission objective', 'Final authorization', 'Extraction'];
      let current = squadOperation.active
        ? squadOperation.stage
        : mission.mode === 'defence'
          ? !beaconChallengeComplete && mission.challenge
            ? 0
            : !primaryReadyToExtract()
              ? 1
              : final.complete
                ? 3
                : 2
          : mission.mode === 'elimination'
            ? final.complete && primaryReadyToExtract()
              ? 3
              : final.triggered
                ? 2
                : enemies.some((e) => !e.dead)
                  ? 0
                  : 1
            : count < 3
              ? count
              : final.complete
                ? 4
                : 3;
      if (!squadOperation.active && !final.authored) {
        if (mission.mode === 'defence') {
          labels = ['Uplink', 'Hold perimeter', 'Extraction'];
          current =
            !beaconChallengeComplete && mission.challenge ? 0 : !primaryReadyToExtract() ? 1 : 2;
        } else if (mission.mode === 'elimination') {
          labels = ['Defeat marked hostiles', 'Extraction'];
          current = primaryReadyToExtract() ? 1 : 0;
        } else {
          labels = ['Access', 'Isolation', 'Mission objective', 'Extraction'];
          current = Math.min(3, count);
        }
      }
      if (fieldStory) {
        const f = fieldStory.snapshot();
        labels = mission.field.shieldAssault
          ? ['Isolate both relays', 'Overload generator', 'Extraction']
          : mission.field.kind === 'assault'
            ? ['Entrance hall', 'Archive hall', 'Inner sanctum', 'Secure the temple']
            : mission.field.kind === 'escort'
              ? mission.field.pilotRescue
                ? [
                    'Recover flight recorder',
                    'Stabilise Blue Seven',
                    'Escort to transport',
                    'Extraction',
                  ]
                : ['Find caretaker', 'Escort to transport', 'Extraction']
              : mission.field.kind === 'waves'
                ? ['Hold the line', 'Extraction']
                : mission.field.kind === 'flag'
                  ? ['Recover cargo', 'Return cargo', 'Extraction']
                  : mission.field.kind === 'supplies'
                    ? ['Ammunition depot', 'Medical stores', 'Power cells', 'Extraction']
                    : mission.field.kind === 'factory'
                      ? ['Shut down fabricators', 'Extraction']
                      : ['Capture signal courts', 'Extraction'];
        current = f.complete
          ? labels.length - 1
          : mission.field.shieldAssault
            ? f.captured[0] && f.captured[1]
              ? 1
              : 0
            : mission.field.kind === 'supplies'
              ? Math.min(2, f.wave)
              : mission.field.kind === 'assault'
                ? Math.min(2, f.captured.filter(Boolean).length)
                : mission.field.pilotRescue
                  ? !f.captured[0]
                    ? 0
                    : f.started
                      ? 2
                      : 1
                  : mission.field.kind === 'escort'
                    ? f.started
                      ? 1
                      : 0
                    : mission.field.kind === 'flag'
                      ? f.carrying >= 0
                        ? 1
                        : 0
                      : 0;
      } else if (frontlineBattle) {
        labels = ['Forward post', 'Supply carrier', 'Command position'];
        current = frontlineBattle.stage;
      } else if (huntRun) {
        labels = ['Fresh signs', 'Rendezvous'];
        current = count < 3 ? 0 : 1;
      }
      battleDirection.operation(labels, current);
    }
    markerClock -= dt;
    if (markerClock <= 0) {
      updateMarkers();
      markerClock = 0.08;
    }
    if (bossBattle) updateDuelHUD();
    combatPresentation.update(dt, {
      trackedHealth: (e) => !!e.objectiveBoss || !!e.duelHero || !!e.arenaGiant,
      actor,
      profile,
      enemies,
      attacking: !working && (attack > 0 || sidiousSpin > 0 || grievousDefense > 0),
      reload,
      ammo,
      ability,
      abilityDuration: profile.cooldown * shipBonuses.cooldown,
      activeAbility:
        cloneWarsAbilities.presentation()?.remaining ||
        {
          tarfful: roarTime,
          grievous: grievousDefense,
          sidious: sidiousSpin,
          jango: jetTime,
          cadbane: evadeTime,
          plo: shelterTime,
          quinlan: lureTime,
          ahsoka: ward,
          talzin: effects.find((e) => e.spiritSnare)?.life,
        }[hero] ||
        0,
      energy,
      sprinting,
    });
    const mapRelays =
      squadOperation.active && squadOperation.target()
        ? [{ active: true, group: { position: squadOperation.target().position } }]
        : foundry.enabled && foundry.target()
          ? [{ active: true, group: { position: foundry.target().position } }]
          : relays;
    tacticalMap.update(
      actor.root.position,
      yaw,
      mapRelays,
      uplink,
      mission.mode,
      readyToExtract(),
      bossArena ? bossArena.markers() : hazards.markers(),
      squad.members
    );
    const activeBoss = enemies.find((e) => e.objectiveBoss && !e.dead);
    $('boss-status').hidden = !activeBoss;
    if (activeBoss) {
      $('boss-name').textContent =
        `${activeBoss.foundryBoss ? 'FURNACE GUARDIAN · IG-100' : enemyNames[activeBoss.variant] || activeBoss.name || 'Commander'} · ${activeBoss.phaseTwo ? 'PHASE II' : 'PHASE I'}`;
      $('boss-tactic').textContent = activeBoss.foundryBoss
        ? 'FINISH THREE LIGHT STRIKES TO BREAK GUARD · COOLANT STAGGERS IT'
        : activeBoss.duelHero
          ? `${heroes[activeBoss.duelHero].ability.toUpperCase()} · WARNED SIGNATURE / VULNERABLE IN RECOVERY`
          : bossTactics[activeBoss.variant] || '';
      $('boss-window').textContent =
        activeBoss.guardBroken > 0
          ? 'GUARD BROKEN · COUNTER NOW'
          : activeBoss.meleeWindup > 0
            ? `${activeBoss.strikeSide.toUpperCase()} STAFF STRIKE · MATCH YOUR GUARD`
            : activeBoss.castTime > 0
              ? `${(activeBoss.duelLabel || activeBoss.castKind || 'attack').replaceAll('-', ' ').toUpperCase()} · MOVE CLEAR`
              : activeBoss.recovery > 0
                ? 'RECOVERY · COUNTER NOW'
                : activeBoss.duelGuard
                  ? 'FRONTAL GUARD · BAIT OR FLANK'
                  : 'WATCH THE NEXT ATTACK';
    }
    $('arrival-status').textContent = reinforcements.active
      ? reinforcements.alarm > 0
        ? 'ALARM · ENEMY RESPONSE ACCELERATING'
        : reinforcements.pending > 0
          ? `REINFORCEMENT SIGNAL · ${reinforcements.pending} ARRIVALS PENDING`
          : ''
      : '';
    $('hero-name').textContent = `${profile.name.toUpperCase()} · ${difficulty.name.toUpperCase()}`;
    $('hero-name').title = heroControlHints(hero, { blasterMode: actor.blasterMode });
    $('health').value = Math.max(0, hp);
    $('health-label').textContent = `${Math.max(0, Math.ceil(hp))} HP`;
    $('resource-name').textContent = profile.force ? 'FORCE' : 'ABILITY ENERGY';
    $('resource').value = energy;
    $('resource-label').textContent = `${Math.ceil(energy)}%`;
    $('map-benefits').textContent = [
      resumeProtection > 0 ? `RESUME PROTECTION ${resumeProtection.toFixed(1)}s` : '',
      jetTime > 0 ? `JET BOOST ${jetTime.toFixed(1)}s · HOLD SPACE TO FLY` : '',
      evadeTime > 0 ? `ROCKET BOOST ${evadeTime.toFixed(1)}s` : '',
      fieldWard > 0
        ? `${fieldPosition && actor.root.position.distanceTo(fieldPosition) < 4.5 ? 'SHELTER' : 'RETURN TO SHELTER'} ${Math.ceil(fieldWard)}s`
        : '',
      powerBoost > 0 ? `FOCUS ${Math.ceil(powerBoost)}s` : '',
      concealment > 0 ? `SENSOR VEIL ${Math.ceil(concealment)}s` : '',
      lureTime > 0 ? `DECOY ${Math.ceil(lureTime)}s` : '',
      shelterTime > 0 ? `FORCE SHELTER ${Math.ceil(shelterTime)}s` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    const abilityState =
      ability > 0
        ? `${hero === 'vizsla' ? (actor.blasterMode ? 'BLASTER' : 'DARKSABER') : profile.ability} ${ability.toFixed(1)}s`
        : `E ${profile.ability} ${energy >= profile.cost ? 'ready' : 'needs energy'}`;
    $('combat-state').textContent = !meleeEquipped()
      ? `${reload > 0 ? 'RELOADING…' : `${ammo} / ${hero === 'crosshair' ? 5 : 24} · R reload`}  /  ${abilityState}`
      : `${grievousDefense > 0 ? `WHIRLING DEFENCE ${grievousDefense.toFixed(1)}s` : ward > 0 ? `WARD ACTIVE ${ward.toFixed(1)}s` : abilityState}  /  ${working ? 'INTERACTING' : actor.blade && aiming ? (parryWindow > 0 ? 'PARRY WINDOW' : 'GUARDING / AIM RETURN') : actor.blade ? (hasGuardSaber(hero) ? 'LIGHTNING READY · RIGHT CLICK SABER GUARD' : 'SABER READY') : actor.forceBarrier?.visible ? 'FORCE BARRIER' : hero === 'plagueis' && regenDelay === 0 && hp < maxHp ? 'REGENERATING' : 'FORCE READY'}`;
    if (hero === 'vizsla')
      $('combat-state').textContent =
        `${actor.blasterMode ? 'BLASTER' : 'DARKSABER'} · ${$('combat-state').textContent}`;
    $('reticle').classList.toggle('hit', hitTime > 0);
    $('damage').style.opacity = String(hurt * 0.65);
  }
  const duelMatch = bossBattle ? createBossMatch(bossBattle.rounds) : null;
  let duelCountdown = 0;
  const duelBanner = document.createElement('div');
  duelBanner.id = 'duel-countdown';
  duelBanner.hidden = true;
  duelBanner.setAttribute('role', 'status');
  const duelHUD = document.createElement('aside');
  duelHUD.id = 'duel-score';
  duelHUD.hidden = !bossBattle;
  if (bossBattle) {
    duelHUD.innerHTML = `<img src="${profile.portrait}" alt="${profile.name}"><span></span><img src="${heroes[bossBattle.enemy].portrait}" alt="${heroes[bossBattle.enemy].name}">`;
    $('hud').append(duelHUD, duelBanner);
    const swap = document.createElement('button');
    swap.textContent = 'Swap fighters';
    swap.id = 'duel-swap';
    swap.onclick = () =>
      (location.href = bossBattleURL(
        { ...duelConfig(), hero: bossBattle.enemy, enemy: hero },
        true
      ));
    $('result').append(swap);
    const settings = document.createElement('a');
    settings.href = duelMenuURL();
    settings.textContent = 'Change matchup';
    settings.className = 'duel-settings';
    $('pause-actions').prepend(settings);
  }
  function duelConfig() {
    return {
      hero,
      enemy: bossBattle.enemy,
      planet: currentPlanet.id,
      difficulty: difficulty.id,
      rounds: bossBattle.rounds,
      arena: bossBattle.arena,
      hub: hubSide || 'light',
    };
  }
  function duelMenuURL() {
    return shipReturnURL(
      `hub.html?${new URLSearchParams({ panel: 'bossBattle', side: hubSide || 'light', hero, enemy: bossBattle.enemy, planet: currentPlanet.id, difficulty: difficulty.id, rounds: String(bossBattle.rounds), arena: bossBattle.arena })}`,
      hero
    );
  }
  function updateDuelHUD() {
    const score = duelMatch.snapshot();
    $('hero-name').textContent = `${profile.name.toUpperCase()} · ${difficulty.name.toUpperCase()}`;
    $('hero-name').title = heroControlHints(hero, { blasterMode: actor.blasterMode });
    $('health').value = hp;
    $('health-label').textContent = `${Math.ceil(hp)} HP`;
    $('resource-label').textContent = `${Math.ceil(energy)}%`;
    $('resource-name').textContent = profile.force ? 'FORCE' : 'ABILITY ENERGY';
    duelHUD.querySelector('span').textContent =
      `${score.scores[0]} — ${score.scores[1]} · FIRST TO ${score.needed} · ${Math.floor(elapsed)}s`;
  }
  function finishDuel(won, reason) {
    const result = duelMatch.finish(won, elapsed);
    if (!result) return;
    state = won ? 'won' : 'lost';
    voices.emit(won ? 'win' : 'fail');
    keys.clear();
    mouseDown = aiming = false;
    document.exitPointerLock?.();
    $('hud').hidden = true;
    $('pause-panel').hidden = true;
    $('result').hidden = false;
    $('result').dataset.won = String(won);
    $('result').querySelector('a').hidden = true;
    $('result-label').textContent = result.complete
      ? 'BOSS BATTLE / MATCH COMPLETE'
      : 'BOSS BATTLE / ROUND COMPLETE';
    $('result-title').textContent = result.complete
      ? result.won
        ? 'Duel champion.'
        : 'A worthy rival.'
      : won
        ? 'Round won.'
        : 'Round lost.';
    $('result-copy').textContent =
      `${reason} ${profile.name} ${result.scores[0]} — ${result.scores[1]} ${heroes[bossBattle.enemy].name}. ${result.seconds.toFixed(1)}s of combat. ${result.complete ? 'Story progress, lives and credits are unchanged.' : 'Both fighters reset for the next round.'}`;
    $('retry').hidden = false;
    $('retry').textContent = result.complete ? 'Rematch · same fighters & map' : 'Next round →';
    $('choose').textContent = 'Change matchup';
    $('duel-swap').hidden = !result.complete;
    renderBattleDebrief($('battle-debrief'), {
      stats: combatStats,
      elapsed,
      kills,
      hp,
      maxHp,
      objectives: won ? 1 : 0,
      won,
      squad: [],
    });
    const report = $('battle-debrief');
    report.querySelector('h3').textContent = result.complete
      ? 'Final round report'
      : 'Round report';
    const labels = report.querySelectorAll('dt');
    labels[0].textContent = 'Round combat time';
    labels[1].textContent = 'Opponent defeated';
    labels[2].textContent = 'Round won';
    if (result.complete) {
      try {
        assertPlayerSession();
        let raw = null;
        try {
          raw = JSON.parse(localStorage.getItem(bossRecordKey) || 'null');
        } catch {}
        localStorage.setItem(
          bossRecordKey,
          JSON.stringify(updateBossRecord(raw, duelConfig(), result))
        );
      } catch (error) {
        $('result-copy').textContent += ` Record not saved: ${error.message}`;
      }
    }
    if (won) {
      $('result').hidden = true;
      missionEnding.start({ player: actor, allies: [], civilians: [], duel: true });
    }
  }
  const missionHUD = createMissionHUD();
  const encounterHealth = createEncounterHealthHUD($('hud'));
  const objectiveBeacon = createObjectiveBeacon(scene);
  const squadRescue = createSquadRescueHUD($('battle-messages'));
  const defenceHealth = { hp: 100, maxHp: 100 };
  let expansionClock = 0;
  function frame(now) {
    const realDt = Math.max(0, Math.min((now - previous) / 1000, 0.04));
    const dt = state === 'playing' ? battleDirection.simulationDelta(realDt) : realDt;
    previous = now;
    if (bladeDuel) {
      updateBladeDuel(realDt);
      requestAnimationFrame(frame);
      return;
    }
    if (state === 'playing') musicAlert = Math.max(0, musicAlert - realDt);
    time += dt;
    if (state === 'playing') expansionClock += dt;
    if (arenaMode) animateSurvivalArenaWorld(scene, time, expansionClock);
    else if (state === 'playing') animateExpansionWorld(scene, expansionClock);
    combatSound.setActive(state === 'playing' && !document.hidden);
    const soundForward = camera.getWorldDirection(new THREE.Vector3());
    combatSound.setListener(camera.position, soundForward);
    voices.setListener(camera.position, soundForward);
    characterAudio.update(realDt, {
      hero,
      saber: !!actor.blade && (!hasGuardSaber(hero) || aiming) && !actor.blasterMode,
      jet: actor.jetting,
      active: state === 'playing',
    });
    for (const e of enemies) e.arenaGiant?.setActive(state === 'playing');
    if (state === 'playing') {
      update(dt);
      if (bladeDuel) {
        updateBladeDuel(0);
        requestAnimationFrame(frame);
        return;
      }
      for (const enemy of enemies) {
        const windup = enemy.meleeWindup || 0;
        if (
          !enemy.dead &&
          windup > 0 &&
          !(enemySoundWindups.get(enemy) > 0) &&
          (enemy.duelMelee || enemy.blade) &&
          enemy.root.position.distanceTo(actor.root.position) < 24
        )
          combatSound.play('saber', enemy.root.position);
        enemySoundWindups.set(enemy, windup);
      }
    }
    if (signatureEvent && state === 'playing' && !keys.has('KeyF')) {
      signatureEvent.elapsed += dt;
      if (signatureEvent.shotElapsed !== undefined) signatureEvent.shotElapsed += dt;
      if (
        [
          'spin',
          'jet',
          'hunt',
          'focus',
          'dash',
          'heal',
          'support',
          'regrow',
          'revive',
          'soresu',
        ].includes(heroAbilitySpecs[signatureEvent.hero].kind)
      )
        Object.assign(signatureEvent.origin, actor.root.position);
    }
    if (signatureEvent?.hero === 'obiwan' && heroAbilitySpecs.obiwan.kind === 'soresu') {
      signatureEvent.elapsed = Math.max(0, signatureEvent.duration - ward);
      signatureEvent.protection = ward > 0 && !keys.has('KeyF');
    }
    worldFoley.update(realDt, {
      position: actor.root.position,
      surface: terrain.surfaceAt?.(actor.root.position.x, actor.root.position.z),
      biome: currentPlanet.biome,
      hero,
      grounded: jumps === 0 && velocityY === 0 && !actor.jetting,
      active:
        state === 'playing' &&
        (bossBattle || !sortie.active || ['operations', 'escape'].includes(sortie.phase)),
    });
    followMarkedAbility(signatureEvent);
    const feedback = syncAbilityFeedback(signatureEvent, {
      position: actor.root.position,
      active: cloneWarsAbilities.presentation(),
      hp,
      maxHp,
      moving: ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((key) => keys.has(key)),
      working: keys.has('KeyF'),
    });
    const regeneration = passiveRecoveryState(hero, hp, maxHp, regenerationDelay - regenDelay);
    const abilityFeedbackActive =
      feedback && state === 'playing' && signatureEvent.elapsed < signatureEvent.duration;
    abilityFeedbackLabel.textContent = [abilityFeedbackActive ? feedback : '', regeneration.message]
      .filter(Boolean)
      .join(' · ');
    abilityFeedbackLabel.hidden = state !== 'playing' || !abilityFeedbackLabel.textContent;
    recoveryHUD.update({ hero, hp, maxHp, time: elapsed, running: state === 'playing' }, realDt);
    const activeSignature =
      signatureEvent && signatureEvent.elapsed < signatureEvent.duration
        ? signatureEvent
        : passiveRecoveryVisual(
            hero,
            actor.root.position,
            time,
            regeneration.active && state === 'playing'
          );
    signatureVisuals.update(activeSignature);
    const cast = effects.find(
      (e) => e.duelWindup && e.windupCaster?.castTime > 0 && !e.windupCaster.dead
    );
    const rivalHero = cast?.windupCaster.duelHero;
    rivalSignature.update(
      rivalHero &&
        !['tech', 'barriss', 'durge'].includes(rivalHero) &&
        (rivalHero !== 'wrecker' || cast.windupCaster.castKind === 'demolition') &&
        heroAbilitySpecs[rivalHero]
        ? {
            hero: rivalHero,
            origin: cast.windupCaster.root.position,
            target: cast.target,
            elapsed: cast.max - cast.windupCaster.castTime,
            rockAge:
              rivalHero === 'wrecker'
                ? (1 - cast.windupCaster.castTime / cast.max) * 1.75
                : undefined,
            duration: cast.max,
            radius: cast.radius,
            projectileOwned: cast.projectile,
          }
        : null
    );
    const giant = arenaRun && enemies.find((e) => e.arenaGiant && !e.dead);
    voices.update(realDt, {
      biome: currentPlanet.biome,
      active: !document.hidden && !['paused', 'menu', 'challenge'].includes(state),
      soundActive: !document.hidden && !['paused', 'menu'].includes(state),
      musicUrgent: musicAlert > 0,
      musicIntensity: state === 'arena-upgrade' ? 0.5 : 1,
      mood:
        musicOutcome ||
        resultScore(state) ||
        (state === 'arena-upgrade'
          ? 'sanctuary'
          : giant
            ? giant.hp < giant.maxHp * 0.35
              ? 'clashFinale'
              : 'clashRise'
            : arrivalScene.active || missionEnding.exterior || foundry.cinematic
              ? 'cinematic'
              : musicAlert > 0 ||
                  bossBattle ||
                  enemies.some(
                    (e) => !e.dead && e.root.position.distanceTo(actor.root.position) < 22
                  )
                ? 'combat'
                : 'explore'),
      flight:
        arrivalScene.active && arrivalScene.clock < 3
          ? 0.35 + 0.55 * Math.sin((Math.PI * arrivalScene.clock) / 3)
          : missionEnding.exterior ||
              (sortie.active && ['landing', 'escape'].includes(sortie.phase))
            ? 0.65
            : 0,
      interacting:
        state === 'playing' &&
        keys.has('KeyF') &&
        !!document.getElementById('prompt')?.textContent.match(/(\d+(?:\.\d+)?)s\s*·\s*(\d+)%/),
      chatter: state === 'playing',
      missionContext: missionVoiceContext({
        danger: enemies.some(
          (e) =>
            !e.dead &&
            (e.meleeWindup > 0 || e.castTime > 0) &&
            e.root.position.distanceTo(actor.root.position) < 14
        ),
        combat: enemies.some(
          (e) => !e.dead && e.root.position.distanceTo(actor.root.position) < 22
        ),
        escort: !!squadOperation.escort,
        moving: ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((key) => keys.has(key)),
      }),
      quiet: keys.has('KeyF') || foundry.cinematic || moments.active,
    });
    if (state === 'playing')
      sceneVoices.update(
        dt,
        actor.root.position,
        enemies,
        ambient.civilians,
        keys.has('KeyF') || foundry.cinematic || moments.active
      );
    if (state === 'menu') {
      animateActor(actor, time, 0);
      const landing = actor.root.position;
      camera.position.set(landing.x + 11, landing.y + 6, landing.z + 8);
      camera.lookAt(landing.x, landing.y + 1.5, landing.z - 9);
    }
    if ((state === 'playing' || state === 'menu') && !moments.active && !arrivalScene.active) {
      impacts.update(dt);
      if (!preferences.reduceMotion) dust.rotation.y += dt * 0.008;
      for (let i = effects.length - 1; i >= 0; i--) {
        const effect = effects[i];
        effect.life -= dt;
        if (effect.codyRocket) {
          if (effect.freezeOnInteract && keys.has('KeyF')) effect.life += dt;
          stepCodyRocket(effect);
        } else if (effect.duelWindup) {
          stepDuelWindup(effect);
        } else if (effect.duelThrow) {
          const t = 1 - effect.life / effect.max;
          effect.mesh.position.lerpVectors(effect.origin, effect.target, Math.sin(Math.PI * t));
          effect.mesh.rotation.z += dt * 24;
        } else if (effect.debris) {
          effect.velocity.y -= dt * 19;
          effect.mesh.position.addScaledVector(effect.velocity, dt);
          effect.mesh.rotation.x += dt * 4;
          effect.mesh.rotation.z += dt * 2;
          const floor = terrain.floorAt(effect.mesh.position.x, effect.mesh.position.z);
          if (floor !== null && effect.mesh.position.y < floor + 0.2) {
            effect.mesh.position.y = floor + 0.2;
            effect.velocity.set(0, 0, 0);
          }
        } else if (effect.thrown) {
          const t = 1 - effect.life / effect.max,
            arc = t < 0.5 ? t * 2 : (1 - t) * 2;
          effect.mesh.position.lerpVectors(effect.origin, effect.target, arc);
          if (effect.hat) effect.mesh.rotation.y += dt * 24;
          else effect.mesh.rotation.z += dt * 19;
          for (const enemy of enemies)
            if (
              !enemy.dead &&
              !effect.hits.has(enemy) &&
              enemy.root.position
                .clone()
                .add(new THREE.Vector3(0, 1, 0))
                .distanceTo(effect.mesh.position) < 2
            ) {
              if (
                effect.hat &&
                !clearDamageLine(
                  effect.mesh.position,
                  enemy.root.position.clone().add(new THREE.Vector3(0, 1, 0))
                )
              )
                continue;
              effect.hits.add(enemy);
              damageEnemy(enemy, effect.damage || 65);
            }
        } else if (effect.ordnance) {
          const previousPosition = effect.mesh.position.clone();
          const t = Math.min(1, 1 - effect.life / effect.max);
          effect.mesh.position.lerpVectors(effect.origin, effect.target, t);
          effect.mesh.position.y += Math.sin(t * Math.PI) * 2;
          const direction = effect.mesh.position.clone().sub(previousPosition);
          if (direction.lengthSq() > 0.00001)
            effect.mesh.quaternion.setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              direction.normalize()
            );
          if (effect.life <= 0) impacts.blast(effect.target);
        } else if (effect.grenade) {
          const t = 1 - effect.life / effect.max;
          effect.mesh.position.lerpVectors(effect.origin, effect.target, t);
          effect.mesh.position.y += Math.sin(t * Math.PI) * 4;
          if (effect.life <= 0) {
            combatSound.play('explosion', effect.target);
            if (effect.stunGrenade) pulse(effect.target, '#64ceff', 5);
            else impacts.blast(effect.target, 1.28);
            for (const enemy of enemies)
              if (!enemy.dead && enemy.root.position.distanceTo(effect.target) < 6) {
                damageEnemy(enemy, effect.stunGrenade ? 15 : 100);
                if (effect.stunGrenade) enemy.stun = 4;
              }
          }
        } else if (!effect.warning && !effect.fixed) {
          effect.mesh.scale.setScalar((1 - effect.life / effect.max) * effect.size + 0.1);
          effect.mesh.material.opacity = (effect.life / effect.max) * 0.8;
        }
        if (effect.life <= 0) {
          effect.onExpire?.();
          scene.remove(effect.mesh);
          if (effect.hiddenPart) effect.hiddenPart.visible = true;
          if (effect.owner) effect.owner.weapon.visible = true;
          effect.mesh.traverse((object) => {
            if (object.geometry) object.geometry.dispose();
            if (object.material) object.material.dispose();
          });
          effects.splice(i, 1);
        }
      }
    }
    if (state === 'playing' || state === 'menu') terrain.animate(time);
    for (const unit of [actor, ...enemies]) {
      const shadow = unit.root.userData.contactShadow;
      if (!shadow) continue;
      const floor = terrain.floorAt(unit.root.position.x, unit.root.position.z);
      shadow.visible = floor !== null && unit.root.position.y >= 0;
      shadow.position.y = -unit.root.position.y + 0.025;
      shadow.material.opacity = Math.max(0.12, 0.7 - unit.root.position.y * 0.12);
    }
    extraction.material.emissiveIntensity = 1 + Math.sin(time * 2) * 0.3;
    volcano?.animate(time);
    missionHUD.update(
      arrivalScene.active || moments.active || missionEnding.active || foundry.cinematic
        ? 0
        : realDt,
      state === 'playing',
      relays.map((r) => (r.active ? '1' : '0')).join(''),
      keys.has('KeyF') && !arrivalScene.active && !moments.active && !foundry.cinematic
    );
    objectiveBeacon.update(
      state === 'playing' ? realDt : 0,
      nextObjective,
      camera,
      (state === 'playing' || state === 'paused') &&
        !arrivalScene.active &&
        !moments.active &&
        !foundry.cinematic,
      actor.root.position
    );
    defenceHealth.hp = uplinkHP;
    encounterHealth.update(
      encounterHealthEntries(
        enemies,
        fieldStory?.escort || frontlineBattle?.escort || squadOperation.escort,
        enemyNames,
        mission.mode === 'defence' && uplink.visible ? defenceHealth : null
      ),
      state === 'playing' || state === 'paused'
    );
    squadRescue.update(
      squadRescueEntries(squad.members, actor.root.position),
      state === 'playing' || state === 'paused'
    );
    const channel = primaryChannelActive(hero, {
      fire: mouseDown,
      guard: aiming,
      working: keys.has('KeyF'),
      energy,
      active:
        state === 'playing' &&
        !moments.active &&
        !arrivalScene.active &&
        !foundry.cinematic &&
        duelCountdown <= 0,
    });
    poseLightningChannel(actor, channel);
    if (channel) {
      const origin = actor.root.position.clone().add(new THREE.Vector3(0, 1.55, 0));
      const target = aimPoint(),
        delta = target.clone().sub(origin);
      if (delta.length() > profile.lightningRange)
        target.copy(origin).addScaledVector(delta.normalize(), profile.lightningRange);
      raycaster.set(origin, target.clone().sub(origin).normalize());
      raycaster.far = origin.distanceTo(target);
      const cover = raycaster.intersectObjects(staticMeshes(), false).find((h) => h.distance > 0.2);
      raycaster.far = Infinity;
      if (cover) target.copy(cover.point);
      const contacts = (actor.lightningTargets || [])
        .filter(
          (e) =>
            !e.dead && e.root.position.distanceTo(actor.root.position) <= profile.lightningRange
        )
        .map((e) => e.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)))
        .filter((point) => clearDamageLine(origin, point));
      lightningStream.update(
        true,
        origin,
        contacts.length ? contacts : target,
        time,
        profile.color
      );
    } else lightningStream.update(false);
    controls.refreshHints($('hud'));
    if (state === 'playing')
      for (const enemy of enemies) {
        const winding = (enemy.castTime > 0 || enemy.meleeWindup > 0) && !enemy.dead;
        if (winding && !enemy.captionWindup)
          combatSound.play(
            'enemy-windup',
            enemy.root.position,
            `${heroes[enemy.duelHero]?.name || enemy.name || enemyNames[enemy.variant || enemy.kind] || 'Enemy'} · ${(enemy.castKind || enemy.attackTell || 'attack').replaceAll('-', ' ')} wind-up`
          );
        enemy.captionWindup = winding;
      }
    soundCaptions.update(
      dt,
      state === 'playing',
      actor.root.position,
      camera.getWorldDirection(new THREE.Vector3())
    );
    offscreenThreats.update(
      state === 'playing',
      actor.root.position,
      camera,
      enemies
        .filter(
          (e) => !e.dead && (e.castTime > 0 || e.meleeWindup > 0 || e.arenaGiant?.state.attack)
        )
        .map((e) => ({
          position: e.root.position,
          name: heroes[e.duelHero]?.name || e.name || 'Enemy',
        }))
    );
    meleeContact.update(dt, state === 'playing');
    precisionEncounter.update(state === 'playing' ? dt : 0);
    aerialRescue.update(state === 'playing' ? dt : 0);
    fieldHospital.update(state === 'playing' ? dt : 0);
    engineeringYard.update(state === 'playing' ? dt : 0);
    breachingYard.update(state === 'playing' ? dt : 0);
    tacticalScan.update(state === 'playing' ? dt : 0);
    sideRoutes?.update(state === 'playing' ? dt : 0);
    specialistMissions.update(
      state === 'playing' ? dt : 0,
      state === 'playing' && keys.has('KeyF')
    );
    updatePauseSettings($('pause-panel'), state === 'paused', state === 'playing');
    for (const unit of [
      actor,
      ...enemies,
      ...squad.members,
      ...squadOperation.captives.filter((c) => !c.joined),
      ...(squadOperation.escort ? [squadOperation.escort] : []),
    ]) {
      if (unit.duelHero === 'durge') {
        if (unit.regrowTime > 0 && !unit.dead)
          unit.regrowthVisuals ||= createHeroAbilityVisuals(scene);
        unit.regrowthVisuals?.update(
          unit.regrowTime > 0 && !unit.dead
            ? {
                hero: 'durge',
                duration: 5,
                elapsed: 5 - unit.regrowTime,
                origin: unit.root.position,
                healing: unit.hp < unit.maxHp && (unit.regrowth?.quiet || 0) >= 2,
              }
            : null
        );
      }
      if (unit.duelHero === 'tech') {
        if (unit.probeActive && !unit.dead)
          unit.engineeringProbeVisuals ||= createEngineeringProbeVisuals(scene);
        const probe = unit.probeActive;
        unit.engineeringProbeVisuals?.update(
          probe && !unit.dead
            ? {
                hero: 'tech',
                duration: 6,
                elapsed: 6 - probe.time,
                origin: unit.root.position,
                target: probe.target,
                probePulseAt: probe.pulseAt,
                yaw: unit.root.rotation.y,
              }
            : null
        );
      }
      unit.presentationControls ||= {};
      unit.presentationControls.floorAt = terrain.floorAt;
      if ((state === 'won' && unit.dead) || (state === 'lost' && unit === actor))
        poseCharacterDefeat(unit, realDt, !!unit.objectiveBoss && !!mission.boss);
      animateCharacterFace(unit, state === 'paused' ? 0 : realDt, voices.speech);
      if (unit.arenaGiant) continue;
      updateCharacterSkin(unit);
    }
    squadOperation.afterBattle(realDt, missionEnding.active);
    missionEnding.update(realDt);
    moments.presentation(state !== 'paused');
    updateObjectiveSignals(
      [
        ...relays.map((r) => ({
          ...r,
          status: !r.active
            ? 'complete'
            : (!sortie.active || sortie.phase === 'operations') && battleObjectives.available(r)
              ? 'ready'
              : 'locked',
        })),
        ...squadOperation.signals,
        ...foundry.signals,
      ],
      time
    );
    arrivalScene.presentation(state !== 'paused');
    // Keep the last frame behind the menu without redrawing the entire battlefield.
    if (state !== 'paused' && !missionEnding.render(renderer) && !arrivalScene.render(renderer)) {
      const shown = actor.root.visible;
      if (scopedView) actor.root.visible = false;
      cinema.render(scene, camera, preferences.quality === 'high');
      actor.root.visible = shown;
    }
    requestAnimationFrame(frame);
  }
  const groundLightning = createGroundLightning({
    state: {
      get actor() {
        return actor;
      },
      get yaw() {
        return yaw;
      },
      get hero() {
        return hero;
      },
      get bladeDuel() {
        return bladeDuel;
      },
    },
    enemies,
    raycaster,
    staticMeshes,
    damageEnemy,
    pulse,
    scene,
    effects,
  });
  const signalKey = document.createElement('p');
  signalKey.className = 'objective-key';
  signalKey.innerHTML =
    '<span>● Amber · ready</span><span>● Red · locked</span><span>● Green · secured</span>';
  $('mission-copy').after(signalKey);
  select(hero);
  offerCheckpoint();
  if (shipParams.has('fleet') && !fleetDeployment) {
    $('deploy').disabled = true;
    $('resume-checkpoint').hidden = true;
    $('mission-copy').textContent =
      'This fleet deployment has already ended or was replaced. Return to the menu to launch a fresh mission.';
    const home = document.createElement('a');
    home.href = 'index.html';
    home.textContent = 'Back to menu →';
    home.className = 'secondary';
    $('mission-copy').after(home);
  }
  controls.refreshHints(document.body);
  document.body.classList.toggle('rescue-training', !!tutorialLesson?.rescue);
  if (tutorialLesson) {
    $('mission-title').textContent =
      `Tutorial ${tutorialIndex + 1}/${tutorialLessons.length} · ${tutorialLesson.title}`;
    $('mission-copy').textContent =
      tutorialLesson.text +
      ' Optional training: no story progress or campaign lives are changed. Pause at any time to skip a lesson.';
    $('hero-roster').hidden = true;
    $('planet-select').disabled = true;
    $('deployment-note').textContent =
      'Each lesson switches hero and planet. Finish the checklist to continue.';
  }
  if (requestedFrontline) {
    $('hero-roster').hidden = true;
    $('planet-select').disabled = true;
    $('combat-difficulty').disabled = true;
    $('roster-intro').textContent = 'FRONTLINE ASSAULT / WAR ROOM';
    $('deployment-note').textContent =
      'Capture · escort · defeat the commander. Secured sectors survive a defeat.';
    $('mission-title').textContent = 'Frontline Assault';
    $('mission-copy').textContent = frontlineError
      ? 'This operation is unavailable, replaced or complete. Return to the war room.'
      : frontlineById(frontlineRun.config.operation).description +
        ' Stay in the capture zone after clearing defenders. Escort from alongside the carrier; hold F nearby to repair it with energy and limited field supplies.';
    if (frontlineError) $('deploy').disabled = true;
    const board = document.createElement('a');
    board.href = frontlineBoardURL();
    board.textContent = 'Back to setup';
    board.className = 'secondary';
    $('mission-copy').after(board);
    $('restart').textContent = 'Restart current sector';
  }
  if (requestedHunt) {
    $('hero-roster').hidden = true;
    $('planet-select').disabled = true;
    $('combat-difficulty').disabled = true;
    $('roster-intro').textContent = 'HUNT / CREATURE TRAILS';
    $('deployment-note').textContent = 'Follow the character field assignments from Story.';
    if (huntError) {
      $('deploy').disabled = true;
      $('mission-copy').textContent =
        'Standalone Hunt has been retired. Tracking assignments now appear in the character story archives.';
    }
    const board = document.createElement('a');
    board.href = shipReturnURL(huntBoardURL(), hero);
    board.textContent = 'View character field assignments';
    board.className = 'secondary';
    $('mission-copy').after(board);
  }
  if (
    shipParams.get('autodeploy') === '1' &&
    !requestedHunt &&
    !$('deploy').disabled &&
    (fleetDeployment || bossBattle || arenaMode || frontlineRun || tutorialLesson)
  )
    start(shipParams.has('resume') && !!checkpoint);
  if (modelLab) {
    // Hold the existing hyperspace overlay until the skinned meshes replace their proxies.
    const cast = [actor, ...enemies];
    return Promise.all(cast.map((unit) => unit.artReady)).then((ready) => {
      if (ready.length === 1 + labRivals.length && ready.every(Boolean)) {
        requestAnimationFrame(frame);
        return;
      }
      state = 'menu';
      $('hud').hidden = true;
      document.exitPointerLock?.();
      const error = $('error');
      error.querySelector('h2').textContent = 'Model Lab could not load the full cast.';
      error.querySelector('p').textContent = 'Reload to retry the model downloads.';
      const back = error.querySelector('a');
      back.href = 'index.html';
      back.textContent = 'Back to menu';
      error.hidden = false;
    });
  }
  requestAnimationFrame(frame);
}

installGamepad(document.getElementById('battlefield'));
