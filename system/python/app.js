"use strict";
const $=id=>document.getElementById(id);
const code=$("code"), lines=$("lines"), preview=$("preview");
const names={html:"index.html",css:"style.css",python:"model.py"};
const {folder:lesson,python:settings}=window.HCJ_PYTHON_LESSON;
const isDice=settings.kind==="dice";
const isBirthday=settings.kind==="birthday";
const isStats=settings.kind==="stats";
const isData=settings.kind==="data";
const isExperiment=isDice||isBirthday;
let base=null, data={}, tab="python", workerSource="", previewSource="", font=16, frame=null, ready=false,busy=false;
let pending=null,timer=0,nextId=0,appliedCode=null,config=null,result=null,dirty=true;
let previewReady=false,previewError="";
const storageKey="HCJ-python-"+lesson.split("_")[0]+"-v"+settings.storageVersion;
const oldStorageKey="HCJ-python-06-v1";
function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(data));}catch{}
}
function status(message,kind=""){
  $("status").textContent=message;$("status").dataset.kind=kind;
}
function output(message){
  $("output").textContent=String(message||"").slice(0,4500);$("output").hidden=!$("output").textContent;
}
function lineNumbers(){
  lines.textContent=Array.from({length:code.value.split("\n").length},(_,i)=>i+1).join("\n");lines.scrollTop=code.scrollTop;
}
function showTab(){
  code.value=data[tab]||"";$("filename").textContent=names[tab];
  document.querySelectorAll("[data-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tab===tab)));
  lineNumbers();
}
function canCalculate(){return ready&&!busy&&!dirty&&!!config&&data.python===appliedCode&&(isExperiment||!!result);}
function updatePreview(){
  if(previewReady)preview.contentWindow.postMessage({type:"preview-state",config,result,enabled:canCalculate()},"*");
}
function syncControls(){
  const canEdit=!!base&&!busy;
  for(const id of ["code","run","reset","save"])$(id).disabled=!canEdit;
  $("stop").disabled=!busy;
  document.querySelectorAll("[data-tab],[data-insert]").forEach(b=>b.disabled=!canEdit);
  updatePreview();
}
function clearResult(clearPlaces=false){
  result=null;if(clearPlaces)config=null;updatePreview();
}
function edited(){
  if(!base||busy)return;
  data[tab]=code.value;persist();dirty=true;clearResult();
  status("変更したコードを実行してください。");output("");lineNumbers();syncControls();
}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{tab=b.dataset.tab;showTab();});
code.addEventListener("input",edited);code.addEventListener("scroll",lineNumbers);
code.addEventListener("keydown",e=>{
  if(e.key==="Tab"){e.preventDefault();code.setRangeText("    ",code.selectionStart,code.selectionEnd,"end");edited();}
});
document.querySelectorAll("[data-insert]").forEach(b=>{
  b.addEventListener("pointerdown",e=>e.preventDefault());
  b.onclick=()=>{code.setRangeText(b.dataset.insert,code.selectionStart,code.selectionEnd,"end");code.focus();edited();};
});
function changeFont(n){
  font=Math.max(12,Math.min(24,font+n));
  for(const el of [code,lines]){el.style.fontSize=font+"px";el.style.lineHeight=font+8+"px";}
  lineNumbers();
}
$("smaller").onclick=()=>changeFont(-2);$("larger").onclick=()=>changeFont(2);
$("save").onclick=()=>{
  const url=URL.createObjectURL(new Blob([data[tab]],{type:"text/plain;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download=names[tab];a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);status("ファイルのダウンロードを開始しました。");
};
$("reset").onclick=()=>{
  if(!confirm("現在のタブのコードを配布時の状態に戻しますか？"))return;
  data[tab]=base[tab];showTab();edited();
};
// Build a preview from a conservative HTML subset. No student scripts, URLs,
// navigation, form submission or external resources are admitted.
function sanitizedBody(source){
  const template=document.createElement("template");
  const body=source.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);
  template.innerHTML=body?body[1]:source;
  const allowed=new Set("main section article div p h1 h2 h3 h4 h5 h6 strong b em i span small label select option input button ul ol li dl dt dd table thead tbody tr th td br hr code pre details summary".split(" "));
  const attrs=new Set("id class for type min max step value selected disabled aria-label title scope".split(" "));
  for(const el of Array.from(template.content.querySelectorAll("*"))){
    if(!allowed.has(el.localName)||el.namespaceURI!=="http://www.w3.org/1999/xhtml"){el.remove();continue;}
    for(const a of Array.from(el.attributes))if(!attrs.has(a.name))el.removeAttribute(a.name);
    if(el.localName==="input"&&el.getAttribute("type")!=="range")el.remove();
  }
  return template.innerHTML;
}
function renderPreview(){
  if(data.html.length>32000||data.css.length>32000)throw Error("HTMLまたはCSSが長すぎます。");
  previewReady=false;previewError="";
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
  const csp="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'";
  const css=data.css.replace(/<\/style/gi,"<\\/style");
  const script="const HCJ_OWNER_ORIGIN="+JSON.stringify(location.origin)+";\n"+previewSource.replace(/<\/script/gi,"<\\/script");
  preview.srcdoc='<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><style>'+css+'</style></head><body>'+sanitizedBody(data.html)+'<script nonce="'+nonce+'">'+script+'<\/script></body></html>';
}
window.addEventListener("message",e=>{
  if(e.source!==preview.contentWindow||e.origin!=="null"||!e.data)return;
  const m=e.data;
  if(m.type==="preview-ready"){previewReady=true;updatePreview();}
  if(m.type==="preview-error"){
    previewError=String(m.message||"HTMLの構造を確認してください。").slice(0,300);status(previewError,"error");
  }
  if(m.type==="preview-reset"&&isExperiment&&canCalculate()){
    clearResult();output("");status("実験結果をリセットしました。");return;
  }
  if(m.type==="preview-calculate"&&canCalculate()){
    if(isData){
      if(config.names.includes(m.name))request("calculate",{name:m.name});
    }else if(isStats){
      if(config.datasets.some(d=>d[0]===m.name))request("calculate",{name:m.name});
    }else if(isBirthday){
      if(validPeople(m.people)&&validBirthdayTrials(m.trials))request("calculate",{people:m.people,trials:m.trials});
    }else if(isDice){
      if(validTrials(m.trials))request("calculate",{trials:m.trials});
    }else if(config.places.some(p=>p[0]===m.name)&&typeof m.speed==="number"&&Number.isFinite(m.speed)&&m.speed>=1&&m.speed<=5){
      request("calculate",{name:m.name,speed:m.speed});
    }
  }
});
// The worker lives inside an iframe with an opaque origin, NOT the HCJ origin.
// Its inherited CSP permits the pinned Python runtime's files but no HCJ requests.
function frameHTML(source){
  const safeSource=JSON.stringify(source).replace(/</g,"\\u003c");
  const origin=JSON.stringify(location.origin).replace(/</g,"\\u003c");
  const script=`
    "use strict";
    const ownerOrigin=${origin};
    const send=m=>parent.postMessage(m,ownerOrigin);
    let worker=null,url=null;
    try{
      url=URL.createObjectURL(new Blob([${safeSource}],{type:"text/javascript"}));
      worker=new Worker(url,{type:"classic"});
      worker.onmessage=e=>{const m=e.data;if(m&&["ready","progress","result","error","fatal"].includes(m.type))send(m);};
      worker.onerror=e=>{send({type:"fatal",message:"Python実行用Workerの起動に失敗しました。"+(e.message?" 詳細："+String(e.message).slice(0,350):" 詳細を取得できません。")+" 通信環境を確認してください。"});e.preventDefault();};
      self.addEventListener("message",e=>{
        if(e.source!==parent||e.origin!==ownerOrigin||!e.data)return;
        if(e.data.type==="shutdown"){
          worker.terminate();URL.revokeObjectURL(url);return;
        }
        if(["apply","calculate"].includes(e.data.type))worker.postMessage(e.data);
      });
    }catch(e){send({type:"fatal",message:"隔離されたPython実行環境を作成できませんでした："+String(e.message||e).slice(0,300)});}
    self.addEventListener("pagehide",()=>{if(worker)worker.terminate();if(url)URL.revokeObjectURL(url);});
  `;
  const csp="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net/pyodide/v0.27.7/full/; worker-src blob:; connect-src https://cdn.jsdelivr.net/pyodide/v0.27.7/full/; object-src 'none'; base-uri 'none'; form-action 'none'";
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"></head><body><script>'+script+'<\/script></body></html>';
}
function startFrame(){
  frame=document.createElement("iframe");
  frame.setAttribute("sandbox","allow-scripts");
  frame.setAttribute("aria-hidden","true");
  frame.title="隔離されたPython実行環境";
  frame.hidden=true;
  frame.srcdoc=frameHTML(workerSource);
  document.body.append(frame);
}
function dispose(){
  clearTimeout(timer);
  if(frame){
    try{frame.contentWindow.postMessage({type:"shutdown"},"*");}catch{}
    frame.remove();
  }
  frame=null;ready=false;busy=false;pending=null;appliedCode=null;config=null;dirty=true;
  clearResult(true);syncControls();
}
function fail(message){
  dispose();
  status(message,"error");
}
function sendPending(){
  clearTimeout(timer);
  if(!frame||!pending||!ready)return;
  status(pending.type==="apply"?"Pythonコードを実行中…":"Pythonで計算中…");
  timer=setTimeout(()=>fail("実行を停止しました（10秒を超過）。コードを確認して、もう一度実行してください。"),10000);
  frame.contentWindow.postMessage(pending,"*");
}
function request(type,fields){
  if(busy)return;
  pending={type,id:++nextId,...fields};
  busy=true;output("");syncControls();
  if(type==="apply"){
    appliedCode=null;
    clearResult();
  }
  if(ready){sendPending();return;}
  status("Pythonを起動しています。初回は時間がかかる場合があります…");
  try{
    startFrame();
    timer=setTimeout(()=>fail("Pythonの起動に時間がかかりすぎました。通信環境を確認して再実行してください。"),90000);
  }catch(e){fail("Pythonを起動できません："+e.message);}
}
function validTrials(n){return Number.isInteger(n)&&n>=1&&n<=120000;}
function validPeople(n){return Number.isInteger(n)&&n>=1&&n<=100;}
function validBirthdayTrials(n){return Number.isInteger(n)&&n>=1&&n<=10000;}
function percent(n){return typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=100;}
function minute(n){return Number.isInteger(n)&&n>=0&&n<=300;}
function statNumber(n){return typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=300;}
function validConfig(c){
  if(isData)return !!c&&Array.isArray(c.names)&&c.names.length>=1&&c.names.length<=12&&
    c.names.every(n=>typeof n==="string"&&!!n.trim()&&n.length<=60)&&new Set(c.names).size===c.names.length&&c.names.includes(c.initial_data);
  if(isStats)return !!c&&Array.isArray(c.datasets)&&c.datasets.length>=1&&c.datasets.length<=12&&
    c.datasets.every(d=>Array.isArray(d)&&d.length===2&&typeof d[0]==="string"&&!!d[0].trim()&&d[0].length<=60&&
      Array.isArray(d[1])&&d[1].length>=1&&d[1].length<=50&&d[1].every(minute))&&
    new Set(c.datasets.map(d=>d[0])).size===c.datasets.length&&c.datasets.some(d=>d[0]===c.initial_data);
  if(isBirthday)return !!c&&c.days===365&&validPeople(c.initial_people)&&validBirthdayTrials(c.initial_trials);
  if(isDice)return !!c&&Number.isInteger(c.sides)&&c.sides>=2&&c.sides<=30&&validTrials(c.initial_trials);
  return c&&Array.isArray(c.places)&&c.places.length>0&&c.places.length<=30&&c.places.every(p=>Array.isArray(p)&&p.length===2&&typeof p[0]==="string"&&p[0].length<=40&&typeof p[1]==="number"&&Number.isFinite(p[1])&&p[1]>0&&p[1]<=1000)&&
    new Set(c.places.map(p=>p[0])).size===c.places.length&&typeof c.initial_place==="string"&&c.places.some(p=>p[0]===c.initial_place)&&typeof c.initial_speed==="number"&&Number.isFinite(c.initial_speed)&&c.initial_speed>=1&&c.initial_speed<=5;
}
function validResult(r,c){
  if(isData){
    const text=(v,max=100)=>typeof v==="string"&&v.length<=max;
    const num=n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=1000000000;
    const cell=v=>text(v,160)||num(v);
    const g=r?.chart;
    return !!r&&!!c&&c.names.includes(r.name)&&Array.isArray(r.metrics)&&r.metrics.length>=1&&r.metrics.length<=8&&
      r.metrics.every(a=>Array.isArray(a)&&a.length===2&&text(a[0],60)&&cell(a[1]))&&
      Array.isArray(r.headers)&&r.headers.length>=1&&r.headers.length<=8&&r.headers.every(v=>text(v,60))&&
      Array.isArray(r.rows)&&r.rows.length<=100&&r.rows.every(a=>Array.isArray(a)&&a.length===r.headers.length&&a.every(cell))&&
      !!g&&["bar","histogram"].includes(g.kind)&&Array.isArray(g.labels)&&g.labels.length>=1&&g.labels.length<=50&&g.labels.every(v=>text(v,60))&&
      Array.isArray(g.values)&&g.values.length===g.labels.length&&num(g.y_min)&&num(g.y_max)&&g.y_min<g.y_max&&
      g.values.every(v=>num(v)&&v>=g.y_min&&v<=g.y_max)&&text(g.unit,20);
  }
  if(isStats){
    const selected=r&&c&&c.datasets.find(d=>d[0]===r.name);
    if(!selected)return false;
    const raw=selected[1],n=raw.length;
    return Array.isArray(r.raw)&&r.raw.length===n&&r.raw.every((v,i)=>v===raw[i])&&statNumber(r.average)&&statNumber(r.median)&&
      Array.isArray(r.ordered)&&r.ordered.length===n&&r.ordered.every(minute)&&
      Array.isArray(r.modes)&&r.modes.length<=n&&r.modes.every(v=>minute(v)&&r.ordered.includes(v))&&
      Array.isArray(r.frequencies)&&r.frequencies.length>=1&&r.frequencies.length<=n&&
      r.frequencies.every(f=>Array.isArray(f)&&f.length===2&&minute(f[0])&&r.ordered.includes(f[0])&&Number.isInteger(f[1])&&f[1]>=1&&f[1]<=n)&&
      r.frequencies.reduce((a,f)=>a+f[1],0)===n;
  }
  if(isBirthday)return !!r&&!!c&&validPeople(r.people)&&validBirthdayTrials(r.trials)&&
    Number.isInteger(r.matched)&&r.matched>=0&&Number.isInteger(r.unmatched)&&r.unmatched>=0&&r.matched+r.unmatched===r.trials&&
    percent(r.rate)&&Math.abs(r.rate-r.matched/r.trials*100)<1e-7&&
    Array.isArray(r.sample)&&r.sample.length===r.people&&r.sample.every(n=>Number.isInteger(n)&&n>=1&&n<=c.days)&&
    Array.isArray(r.duplicates)&&r.duplicates.length<=r.people&&r.duplicates.every(n=>Number.isInteger(n)&&r.sample.includes(n))&&
    (r.probability===null||percent(r.probability));
  if(isDice){
    return !!r&&!!c&&r.sides===c.sides&&validTrials(r.trials)&&
      Array.isArray(r.counts)&&r.counts.length===c.sides&&r.counts.every(x=>Number.isInteger(x)&&x>=0&&x<=r.trials)&&r.counts.reduce((a,b)=>a+b,0)===r.trials&&
      Array.isArray(r.rates)&&r.rates.length===c.sides&&r.rates.every(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=100)&&
      typeof r.theory==="number"&&Number.isFinite(r.theory)&&r.theory>=0&&r.theory<=100;
  }
  return r&&c&&c.places.some(p=>p[0]===r.name&&p[1]===r.gravity)&&typeof r.speed==="number"&&r.speed>=1&&r.speed<=5&&
    [r.earth,r.jump,r.ratio].every(x=>typeof x==="number"&&Number.isFinite(x)&&x>=0&&x<=1000000)&&r.earth>0;
}
window.addEventListener("message",e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!=="null")return;
  const m=e.data;if(!m||typeof m.type!=="string")return;
  if(m.type==="fatal"){fail(typeof m.message==="string"?m.message.slice(0,500):"Python実行環境のエラー");return;}
  if(m.type==="progress"&&!ready&&pending){status(typeof m.message==="string"?m.message.slice(0,300):"Pythonを起動しています…");return;}
  if(m.type==="ready"&&!ready&&pending){ready=true;sendPending();return;}
  if(!pending||m.id!==pending.id||!["result","error"].includes(m.type))return;
  clearTimeout(timer);
  const job=pending;pending=null;busy=false;
  if(m.type==="error"){
    appliedCode=null;clearResult();
    output((typeof m.output==="string"?m.output+"\n":"")+(typeof m.message==="string"?m.message:"実行エラー"));
    status("Pythonのエラー：コードを確認してください。","error");
    syncControls();return;
  }
  if(job.type==="apply"){
    if(!validConfig(m.config)||!validResult(m.result,m.config)||(isExperiment&&m.result.trials!==m.config.initial_trials)||(isBirthday&&m.result.people!==m.config.initial_people)||((isStats||isData)&&m.result.name!==m.config.initial_data)){fail("Pythonから不正な計算結果が返されました。");return;}
    config=m.config;appliedCode=job.code;
    dirty=false;
  }else if(!validResult(m.result,config)||(isBirthday?(m.result.people!==job.people||m.result.trials!==job.trials):isDice?m.result.trials!==job.trials:(isStats||isData)?m.result.name!==job.name:(m.result.name!==job.name||Math.abs(m.result.speed-job.speed)>1e-9))){
    fail("Pythonから不正な計算結果が返されました。");return;
  }
  result=m.result;
  output(typeof m.output==="string"?m.output:"");
  status(previewError||"Pythonで計算しました。",previewError?"error":"");
  syncControls();
});

$("run").onclick=()=>{
  try{renderPreview();request("apply",{code:data.python});}catch(e){status(e.message,"error");}
};
$("stop").onclick=()=>{dispose();status("停止しました。コードは残っています。再実行できます。");};
window.addEventListener("pagehide",()=>{if(frame)dispose();});
syncControls();
(async()=>{
  try{
    if(location.origin==="null")throw Error("GitHub PagesなどのWebサーバー上で開いてください。");
    const paths=Object.values(names).map(n=>lesson+"/"+n).concat(["system/python/worker.js","system/python/preview.js"]);
    const responses=await Promise.all(paths.map(p=>fetch(p,{cache:"no-cache"})));
    if(responses.some(r=>!r.ok))throw Error("必要なファイルを読み込めませんでした。");
    const [html,css,python,worker,previewJS]=await Promise.all(responses.map(r=>r.text()));
    const kindDeclaration="const HCJ_KIND="+JSON.stringify(settings.kind)+";\n";
    workerSource=kindDeclaration+worker;previewSource=kindDeclaration+previewJS;
    // 完成版と同じHTML・CSSを編集するが、Python版ではJSの読込行を除く。
    base={html:html.replace(/^[ \t]*<script src="script\.js"><\/script>[ \t]*\r?\n?/m, ""),css,python};data={...base};
    let message="「実行」を押してPythonを起動してください。";
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||"null");
      if(saved){
        for(const k of Object.keys(names))if(typeof saved[k]==="string"&&saved[k].length<=32000)data[k]=saved[k];
      }else if(lesson==="06_ex"){
        const old=JSON.parse(localStorage.getItem(oldStorageKey)||"null");
        if(old){
          for(const k of ["html","css"])if(typeof old[k]==="string"&&old[k].length<=32000)data[k]=old[k];
          // v1の初期コードだけなら新版に切り替える。編集済みの場合は内容を残して、
          // 新版の呼び出し部分を加える。v1の保存データ自体は削除しない。
          const marker="\n# シミュレーションを行う関数";
          const at=base.python.indexOf(marker);
          const legacyBase=base.python.slice(0,at)
            .replace('# 最初に表示する天体と初速度（m/s）\ninitial_place = "月"','# 最初に表示する初速度（m/s）')
            .replace('# ジャンプの高さ（m）を求める関数','# ジャンプの高さ（m）を求める');
          if(typeof old.python==="string"&&old.python.trim()!==legacyBase.trim()&&old.python.length<=15000){
            let migrated=old.python.trimEnd()+"\n";
            if(!/^\s*initial_place\s*=/m.test(migrated)){
              const initialMarker="# 最初に表示する初速度（m/s）\n";
              if(migrated.includes(initialMarker))migrated=migrated.replace(initialMarker,'# 最初に表示する天体と初速度（m/s）\ninitial_place = "月"\n');
              else migrated+='\n# 最初に表示する天体\ninitial_place = "月"\n';
            }
            if(!/^\s*def\s+simulate\s*\(/m.test(migrated)){
              migrated+="\n"+base.python.slice(at);
            }else if(!/^\s*earth\s*,\s*jump\s*,\s*ratio\s*=\s*simulate\s*\(/m.test(migrated)){
              migrated+='\n# 最初の条件でシミュレーションを実行\nearth, jump, ratio = simulate(initial_place, initial_speed)\n';
            }
            data.python=migrated;
            message="旧版の編集内容を引き継ぎました。追加された関数を確認して実行してください。";
          }else if(typeof old.python==="string"&&old.python.length>15000){
            message="以前のコードは旧版の保存領域に残しています。新版の初期コードを表示しています。";
          }
          persist();
        }
      }
    }catch{}
    showTab();renderPreview();
    status(message);
  }catch(e){status("読み込み失敗："+e.message,"error");}
  syncControls();
})();
