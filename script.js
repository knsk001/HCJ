const lessonPanel = document.getElementById('lessonContent');
const nav = document.querySelector('.lesson-tabs');
let version = 0;
async function openLesson(folder, button) {
  const current = ++version;
  nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  lessonPanel.textContent='教材を読み込み中…';
  try {
    const r=await fetch(folder+'/lesson.html',{cache:'no-cache'});
    if(!r.ok) throw Error();
    const html=await r.text();
    if(current!==version)return;
    lessonPanel.innerHTML=html;
    bindCode(folder);
  } catch(e) {if(current===version)lessonPanel.textContent='教材を読み込めませんでした。';}
}
function bindCode(folder) {
const get = id => lessonPanel.querySelector('#'+id);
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
(async()=>{try {
 const r=await fetch('lessons.json',{cache:'no-cache'});if(!r.ok)throw Error();
 const lessons=await r.json();
 for(const [i,l] of lessons.entries()) {
  const b=document.createElement('button');b.textContent='第'+(i+1)+'回';b.setAttribute('aria-label',b.textContent+' '+l.title);b.setAttribute('aria-pressed','false');b.onclick=()=>openLesson(l.folder,b);nav.append(b);
 }
 if(nav.firstElementChild)nav.firstElementChild.click();
}catch(e){lessonPanel.textContent='教材一覧を読み込めませんでした。';}})();
