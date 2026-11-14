import { chapters } from './campaign.js';

export function fieldReport(progress, mission) {
  const previous = [...progress.completed]
    .reverse()
    .map((id) => chapters.find((c) => c.id === id))
    .find(
      (c) =>
        c?.hero === mission.hero &&
        c.id !== mission.id &&
        !['flight', 'special', 'minigame'].includes(c.mode)
    );
  const record = previous && progress.approaches[previous.id];
  const operationId = { rex: 'rex-ember', padme: 'padme-lantern', maul: 'maul-black-market' }[
    mission.hero
  ];
  const operation = operationId && progress.operations[operationId];
  if (operation?.casualties?.length)
    return {
      text: `The team still remembers ${operation.casualties.join(', ')}. Those losses remain part of this campaign. Surviving allies continue without them.`,
      kind: 'loss',
    };
  if (record?.dialogueChoice === 'route')
    return {
      text: `The service-route information from ${previous.location} reached your scouts. Your next field deployment begins with an eight-second scan.`,
      kind: 'recon',
    };
  if (record?.dialogueChoice === 'shelter')
    return {
      text: `The shelter network from ${previous.location} has left a spare medical station near this deployment's starting area.`,
      kind: 'medical',
    };
  if (record?.woundedRescued)
    return {
      text: `Your extraction at ${previous.location} brought someone home. The recovery team has circulated your account ahead of this operation.`,
      kind: 'memory',
    };
  if (previous)
    return {
      text: `Your last completed operation was ${previous.title}. Its outcome is recorded in the War Journal; this mission continues that character's path.`,
      kind: 'memory',
    };
  return null;
}
export function applyFieldReport(state, report) {
  if (!report || state.practice) return;
  state.fieldReport = report;
  if (state.kind) return;
  if (report.kind === 'recon') state.scanTime = Math.max(state.scanTime || 0, 8);
  if (report.kind === 'medical')
    state.medStations.push({ x: 50, y: 420, used: false, fieldSupport: true });
}
export function nextFieldReport(state) {
  if (state.dialogueChoice === 'route')
    return 'Service-route information reaches your scouts: your next field deployment begins with a short scan.';
  if (state.dialogueChoice === 'shelter')
    return 'The shelter network will leave an extra medical station near your next field deployment.';
  return '';
}
