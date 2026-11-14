export const fivesRecords = [
  {
    title: 'Quarantine intake',
    records: [
      'The courier entered medical intake at 14:10.',
      'The alleged escape alarm was signed at 14:06, before the courier arrived.',
    ],
    question: 'What needs checking first?',
    answers: [
      'The alarm was prepared before the arrival.',
      'The courier escaped after intake.',
      'The intake proves the courier is infected.',
    ],
    correct: 0,
    conclusion: 'The alarm predates the patient. Someone prepared this accusation.',
  },
  {
    title: 'Medical scan',
    records: [
      'Two independent scanners report no infection.',
      'The recall form cites a positive scan, but gives no instrument or sample number.',
    ],
    question: 'Which claim lacks supporting evidence?',
    answers: [
      'Both scanners missed the same injury.',
      'The recall form’s positive diagnosis.',
      'The courier’s arrival time.',
    ],
    correct: 1,
    conclusion: 'The positive diagnosis has no traceable source. Preserve both original scans.',
  },
  {
    title: 'Dispatch authorization',
    records: [
      'The medical officer’s credential was revoked at 13:40.',
      'That same credential signed the quarantine recall at 14:06.',
    ],
    question: 'What links the conflicting records?',
    answers: [
      'A healthy courier needs quarantine.',
      'The scanners must be destroyed.',
      'A revoked credential authorized the recall.',
    ],
    correct: 2,
    conclusion:
      'A revoked credential, a premature alarm and an untraceable diagnosis. Send the originals for independent review.',
  },
];
export function evidenceAnswer(index, answer) {
  const record = fivesRecords[index];
  return !!record && record.correct === answer;
}
export function createInvestigationPanel(api) {
  const panel = document.createElement('dialog');
  panel.id = 'investigation';
  panel.setAttribute('aria-labelledby', 'investigation-title');
  panel.innerHTML =
    '<section style="max-width:650px;padding:24px"><p class="eyebrow">FIVES / EVIDENCE REVIEW · BATTLE PAUSED</p><h2 id="investigation-title"></h2><div id="investigation-records"></div><p id="investigation-question"></p><div id="investigation-answers"></div><p id="investigation-feedback" role="status"></p><button id="investigation-cancel">Return to field · record unfinished</button></section>';
  panel.style.cssText =
    'color:#e2f3f5;background:#12232d;border:1px solid #6eafcf;border-radius:12px;max-width:min(720px,95vw);max-height:90vh';
  document.body.append(panel);
  let callback = null,
    opened = false;
  const close = () => {
    if (!opened) return;
    opened = false;
    panel.close();
    callback = null;
    api.close();
  };
  panel.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  panel.querySelector('#investigation-cancel').onclick = close;
  panel.addEventListener('keydown', (event) => event.stopPropagation());
  return {
    open(index, onComplete) {
      const record = fivesRecords[index];
      if (!record || opened) return false;
      opened = true;
      callback = onComplete;
      api.open();
      panel.querySelector('h2').textContent = record.title;
      const records = panel.querySelector('#investigation-records');
      records.replaceChildren();
      for (const line of record.records) {
        const p = document.createElement('p');
        p.textContent = line;
        records.append(p);
      }
      panel.querySelector('#investigation-question').textContent = record.question;
      panel.querySelector('#investigation-feedback').textContent =
        'Compare both records. A wrong conclusion costs no health or progress.';
      const answers = panel.querySelector('#investigation-answers');
      answers.replaceChildren();
      record.answers.forEach((answer, i) => {
        const button = document.createElement('button');
        button.textContent = answer;
        button.style.cssText = 'display:block;width:100%;margin:10px 0;text-align:left';
        button.onclick = () => {
          if (!evidenceAnswer(index, i)) {
            panel.querySelector('#investigation-feedback').textContent =
              'That conclusion is not supported by both records. Compare them again.';
            return;
          }
          const complete = callback;
          close();
          api.notice(record.conclusion);
          complete?.();
        };
        answers.append(button);
      });
      panel.showModal();
      answers.querySelector('button').focus();
      return true;
    },
    dispose() {
      close();
      panel.remove();
    },
  };
}
