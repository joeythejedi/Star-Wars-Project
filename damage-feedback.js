// Older cached coordinators may still import this module after a deployment.
// Keep their presentation calls harmless without restoring centre-screen warnings.
export function createDamageFeedback() {
  return {
    show() {},
    update() {},
    dispose() {},
  };
}
