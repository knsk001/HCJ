const panel = document.getElementById('codePanel');
const area = document.getElementById('codeArea');
const status = document.getElementById('status');
const copy = document.getElementById('copyButton');
const buttons = document.querySelectorAll('[data-file]');
let request = 0;
buttons.forEach(button => button.addEventListener('click', async () => {
  const current = ++request;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  const file = button.dataset.file;
  panel.hidden = false;
  document.getElementById('fileName').textContent = file;
  area.textContent = '';
  copy.disabled = true;
  status.textContent = '読み込み中…';
  try {
    const response = await fetch('01_ex/' + file, {cache: 'no-cache'});
    if (!response.ok) throw new Error('読み込み失敗');
    const source = await response.text();
    if (current !== request) return;
    area.textContent = source;
    copy.disabled = false;
    status.textContent = '';
  } catch (error) {
    if (current === request) status.textContent = 'コードを取得できません。公開設定とファイル名を確認してください。';
  }
}));
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(area.textContent);
    status.textContent = 'コードをコピーしました。';
  } catch (error) {
    const range = document.createRange();
    range.selectNodeContents(area);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.textContent = '自動コピーできませんでした。選択したコードを手動でコピーしてください。';
  }
});
