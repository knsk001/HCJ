for (const [number, folder] of [[1,'01_ex'],[2,'02_ex']]) {
const lessonPanel = document.querySelector('[data-lesson-panel="'+number+'"]');
const get = id => document.getElementById(id + (number===2?'-2':''));
const panel = get('codePanel');
const area = get('codeArea');
const status = get('status');
const copy = get('copyButton');
const buttons = lessonPanel.querySelectorAll('[data-file]');
const lineCount = get('lineCount');
let request = 0;
function report(message, kind = '') {
  status.textContent = message;
  status.dataset.kind = kind;
}
buttons.forEach(button => button.addEventListener('click', async () => {
  const current = ++request;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const file = button.dataset.file;
  panel.hidden = false;
  get('fileName').textContent = file;
  area.textContent = '';
  copy.disabled = true;
  lineCount.textContent = '';
  report('読み込み中…');
  try {
    const response = await fetch(folder + '/' + file, {cache: 'no-cache'});
    if (!response.ok) throw new Error('読み込み失敗');
    const source = await response.text();
    if (current !== request) return;
    area.textContent = source;
    copy.disabled = false;
    lineCount.textContent = (source ? source.replace(/\r?\n$/, '').split(/\r?\n/).length : 0) + '行';
    report('');
  } catch (error) {
    if (current === request) report('コードを取得できません。公開設定とファイル名を確認してください。', 'error');
  }
}));
copy.addEventListener('click', async () => {
  const current = request;
  try {
    await navigator.clipboard.writeText(area.textContent);
    if (current === request) report('コードをコピーしました。', 'success');
  } catch (error) {
    if (current !== request) return;
    const range = document.createRange();
    range.selectNodeContents(area);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    report('自動コピーできませんでした。選択したコードを手動でコピーしてください。', 'error');
  }
});


}
const lessonTabs = document.querySelectorAll("[data-lesson]");
const lessonPanels = document.querySelectorAll("[data-lesson-panel]");
lessonTabs.forEach(tab => tab.addEventListener("click", () => {
  lessonTabs.forEach(t => t.setAttribute("aria-pressed", String(t === tab)));
  lessonPanels.forEach(p => { p.hidden = p.dataset.lessonPanel !== tab.dataset.lesson; });
}));
