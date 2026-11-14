import { battleReport } from '../ui/field-guide.js';
import { operations, operationConsequences } from './operations-content.js';
export function stageCheckpoint(progress, operationId, battle) {
  const op = operations.find((o) => o.id === operationId),
    old = progress.operations?.[operationId] || {
      stage: 0,
      choice: null,
      survivors: [],
      alarm: false,
      casualties: [],
    };
  if (!op) return progress;
  const casualties = [
    ...new Set([
      ...(old.casualties || []),
      ...(battle.allies || []).filter((a) => a.name && a.hp <= 0).map((a) => a.name),
    ]),
  ];
  if (battle.status !== 'won')
    return {
      ...progress,
      operations: {
        ...progress.operations,
        [operationId]: {
          ...old,
          failed:
            old.choice === 'rescue' &&
            old.stage === op.choiceAfter + 1 &&
            ['rex', 'padme'].includes(op.hero) &&
            casualties.length >= 2,
          casualties,
          survivors: (old.survivors || []).filter((n) => !casualties.includes(n)),
        },
      },
    };
  let survivors =
    battle.allies
      ?.filter((a) => a.safe && !casualties.includes(a.name))
      .map((a) => a.name)
      .filter(Boolean) || [];
  if (
    op.hero === 'maul' &&
    old.stage === 2 &&
    old.choice === 'rescue' &&
    !casualties.includes('Lysa')
  )
    survivors = ['Lysa'];
  const report = battleReport(battle),
    metrics = {};
  for (const key of Object.keys(report)) metrics[key] = (old.metrics?.[key] || 0) + report[key];
  const stage = old.stage + 1;
  return {
    ...progress,
    pendingRun: null,
    operations: {
      ...progress.operations,
      [operationId]: {
        ...old,
        casualties,
        metrics,
        stage: Math.min(stage, op.stages.length - 1),
        alarm: old.alarm || battle.alarm,
        survivors: survivors.length
          ? survivors
          : (old.survivors || []).filter((n) => !casualties.includes(n)),
        finished: stage >= op.stages.length,
      },
    },
  };
}
export function chooseOperation(progress, id, choice) {
  const op = operations.find((o) => o.id === id),
    r = progress.operations?.[id];
  if (!op || !r || r.choice || r.stage !== op.choiceAfter + 1 || !Object.hasOwn(op.choices, choice))
    return progress;
  return { ...progress, operations: { ...progress.operations, [id]: { ...r, choice } } };
}
export function supportFromOperations(progress, hero) {
  const r =
    progress.operations?.[
      hero === 'rex' ? 'rex-ember' : hero === 'padme' ? 'padme-lantern' : 'maul-black-market'
    ];
  if (!r || !r.choice || r.failed) return null;
  const rescued = r.survivors?.length || 0;
  if (r.choice === 'rescue' && rescued)
    return {
      kind: 'rescue',
      count: rescued,
      text:
        hero === 'rex'
          ? 'Rescued fire team provides covering fire.'
          : hero === 'padme'
            ? 'Rescued relief workers provide medical supplies.'
            : 'Lysa repairs your loadout: +25 vitality.',
    };
  if (r.choice === 'intel' && r.stage >= 3)
    return {
      kind: 'intel',
      text:
        hero === 'padme'
          ? 'Recovered ledger accelerates equipment recharge.'
          : 'Recovered defense keys slow enemy reinforcements.',
    };
  return null;
}
