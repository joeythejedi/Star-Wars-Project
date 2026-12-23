import { assertPlayerSession } from '../../story/player-saves.js';
import { kaijus, kaijuDifficulties } from './kaiju-content.js';
export const kaijuRecordKey = 'outer-rim-kaiju-clash-v1';
export function readKaijuRecords(storage) {
  try {
    const value = JSON.parse(storage.getItem(kaijuRecordKey));
    if (value?.version !== 1 || !value.encounters || typeof value.encounters !== 'object')
      return { version: 1, encounters: {} };
    const encounters = {};
    for (const beast of kaijus)
      for (const difficulty of Object.keys(kaijuDifficulties)) {
        const key = `${beast.id}:${difficulty}`,
          record = value.encounters[key];
        if (Number.isFinite(record?.best) && record.best > 0 && record.best < 86400)
          encounters[key] = {
            best: record.best,
            clears: Math.min(9999, Math.max(1, Math.floor(Number(record.clears) || 1))),
          };
      }
    return { version: 1, encounters };
  } catch {
    return { version: 1, encounters: {} };
  }
}
export function recordKaijuClear(state, storage) {
  if (state.practice || state.status !== 'won' || state.recorded) return false;
  if (storage === globalThis.localStorage) assertPlayerSession();
  const records = readKaijuRecords(storage),
    key = `${state.beast.id}:${state.config.difficulty}`;
  const old = records.encounters[key];
  records.encounters[key] = {
    best: Math.min(old?.best || Infinity, Math.max(0.01, state.time)),
    clears: Math.min(9999, (old?.clears || 0) + 1),
  };
  storage.setItem(kaijuRecordKey, JSON.stringify(records));
  state.recorded = true;
  return true;
}
