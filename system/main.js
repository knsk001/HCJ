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
    // 見本のみ共通の閲覧画面で開く。基本コード・ZIP・制作室は変更しない。
    for (const a of lessonPanel.querySelectorAll('a[href]:not([download])')) {
      const path = a.getAttribute('href');
      if ([folder+'/', './'+folder+'/', folder+'/index.html', './'+folder+'/index.html'].includes(path)) {
        a.setAttribute('href', 'sample.html?lesson='+encodeURIComponent(folder));
        a.removeAttribute('target');
        a.removeAttribute('rel');
      }
    }
    arrangeLessonActions(folder);
    bindCode(folder);
  } catch(e) {if(current===version)lessonPanel.textContent='教材を読み込めませんでした。';}
}
// 教材画面の入口を横一列にまとめる。既存のリンク先やダウンロード属性は保持する。
function arrangeLessonActions(folder) {
  const sampleHref='sample.html?lesson='+encodeURIComponent(folder);
  const editorHref='editor.html?lesson='+encodeURIComponent(folder);
  const section=lessonPanel.querySelector('section');
  if(!section)return;
  const anchors=Array.from(section.querySelectorAll('a.button'));
  const sample=anchors.find(a=>a.getAttribute('href')===sampleHref);
  const editor=anchors.find(a=>a.getAttribute('href')===editorHref);
  const zip=anchors.find(a=>a.classList.contains('zip-button')&&a.hasAttribute('download'));
  if(!sample||!editor)return;
  // Python版など、対応する一括ダウンロードがない場合は2つだけ並べる。
  const links=[sample,editor,...(zip?[zip]:[])];
  const group=document.createElement('div');
  group.className='lesson-actions';
  group.dataset.count=String(links.length);
  group.setAttribute('role','group');
  group.setAttribute('aria-label','教材の操作');
  const parent=sample.parentElement;
  const sampleWrapper=parent.tagName==='P'&&parent.children.length===1&&parent.textContent.trim()===sample.textContent.trim()?parent:sample;
  sampleWrapper.before(group);
  for(const link of links){
    const wrapper=link.parentElement;
    const removeWrapper=wrapper.tagName==='P'&&wrapper.children.length===1&&wrapper.textContent.trim()===link.textContent.trim();
    group.append(link);
    if(removeWrapper)wrapper.remove();
  }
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
    let source = await response.text();
    if (button.hasAttribute("data-python-html")) source = source.replace(/^[ \t]*<script src="script\.js"><\/script>[ \t]*\r?\n?/m, "");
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
  const b=document.createElement('button');b.textContent='第'+(i+1)+'回';b.setAttribute('aria-label',b.textContent+' '+l.title);b.setAttribute('aria-pressed','false');
  b.dataset.lesson=l.folder;
  b.onclick=()=>{
   const url=new URL(location.href);url.searchParams.set('lesson',l.folder);
   history.replaceState(null,'',url);
   openLesson(l.folder,b);
  };
  nav.append(b);
 }
 const requested=new URLSearchParams(location.search).get('lesson');
 const selected=Array.from(nav.children).find(b=>b.dataset.lesson===requested);
 (selected||nav.firstElementChild)?.click();
}catch(e){lessonPanel.textContent='教材一覧を読み込めませんでした。';}})();
