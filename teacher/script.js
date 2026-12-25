'use strict';
const $=id=>document.getElementById(id), files=['index.html','style.css','script.js'];let records=[],base={},active='',busy=false,rubric=null;const status=s=>$('status').textContent=s;const el=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e;};
async function unzip(file){if(file.size>12*1024*1024)throw Error('ZIPが8MBを超えています');const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);let p=b.length-22;while(p>=Math.max(0,b.length-65557)&&u32(p)!==0x06054b50)p--;if(p<0||u32(p)!==0x06054b50)throw Error('ZIP形式が不正');const count=u16(p+10);if(count>100)throw Error('ファイル数が多すぎます');p=u32(p+16);const out=Object.create(null),dec=new TextDecoder();let total=0;for(let i=0;i<count;i++){if(u32(p)!==0x02014b50)throw Error('ZIP目録が不正');const method=u16(p+10),flags=u16(p+8),size=u32(p+20),plain=u32(p+24),n=u16(p+28),x=u16(p+30),c=u16(p+32),off=u32(p+42),name=dec.decode(b.slice(p+46,p+46+n));p+=46+n+x+c;if(![...files,...files.map(n=>'basic/'+n),'submission.json','振り返り.txt'].includes(name))continue;if(flags&1||plain>1000000||(total+=plain)>7000000)throw Error('暗号化または容量超過');if(u32(off)!==0x04034b50)throw Error('ZIPヘッダーが不正');const start=off+30+u16(off+26)+u16(off+28);if(start+size>b.length)throw Error('ZIPが破損');let bytes=b.slice(start,start+size);if(method===8){const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();let chunks=[],len=0;try{while(true){const {done,value}=await reader.read();if(done)break;len+=value.length;if(len>plain||len>1000000)throw Error('展開容量超過');chunks.push(value);}}finally{await reader.cancel();}bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());}else if(method!==0)throw Error('未対応の圧縮方式');if(bytes.length!==plain||Object.hasOwn(out,name))throw Error('サイズ不一致または同名ファイル');out[name]=dec.decode(bytes);}return out;}
const norm=s=>s.replace(/\r\n/g,'\n').trim();
async function loadBase(){active='';base={};rubric=null;const lesson=$('lesson').value;if(!/^\d{2}_ex$/.test(lesson))throw Error('教材が不正');const pairs=await Promise.all(files.map(async n=>{const r=await fetch('../'+lesson+'/'+n,{cache:'no-cache'});if(!r.ok)throw Error(n+' 読込失敗');return [n,await r.text()];}));base=Object.fromEntries(pairs);active=lesson;try{const r=await fetch('../'+lesson+'/rubric.json',{cache:'no-cache'});if(r.ok){const x=await r.json();if(x.version===1&&Array.isArray(x.rules)&&x.rules.every(y=>Object.hasOwn(checks,y.type)&&[0,1].includes(y.axis)&&y.points===1)&&x.rules.filter(y=>y.axis===0).length<=4&&x.rules.filter(y=>y.axis===1).length<=4)rubric=x;}}catch(e){}status('基本コード読込済み：'+lesson+(rubric?'（自動採点あり）':'（手動採点）'));}
$('lesson').onchange=async()=>{if(records.length&&!confirm('一覧を消去して教材を変更しますか？CSV未保存の点数は失われます。')){$('lesson').value=active;return;}records=[];render();try{await loadBase();}catch(e){status(e.message);}};
$('files').onchange=async e=>{if(busy)return;busy=true;$('lesson').disabled=true;$('clear').disabled=true;const errors=[];try{if(!active)await loadBase();for(const f of e.target.files){try{const data=await unzip(f);let info={};if(data['submission.json'])info=JSON.parse(data['submission.json']);if(typeof info.other!=='string')info.other=[['工夫した理由','reason'],['試行錯誤・解決方法','trial'],['今後の改善点','next']].filter(([l,k])=>typeof info[k]==='string'&&info[k].trim()).map(([l,k])=>l+'：'+info[k]).join('\n');if(info.lesson&&info.lesson!==active)throw Error('選択教材と異なります');if(!files.every(n=>typeof data[n]==='string'))throw Error('基本3ファイルが不足');const id=/^[0-9]{4}$/.test(info.attendance||'')?info.attendance:[info.grade,info.classNo,info.studentNo].filter(Boolean).join('-');records.push({id,filename:f.name,info,data,changes:files.map(n=>norm(data[n])!==norm(base[n])),...await gradeBoth(data),comment:''});}catch(err){errors.push(f.name+': '+err.message);}}render();status(records.length+'件読み込み。'+errors.join(' / '));}catch(err){status(err.message);}finally{busy=false;$('lesson').disabled=false;$('clear').disabled=false;e.target.value='';}};
function render(){$('rows').replaceChildren();$('detail').replaceChildren();for(const r of records){const tr=el('tr'),td=()=>{const x=el('td');tr.append(x);return x;};const id=el('input');id.value=r.id;id.placeholder='4桁の出席番号';id.oninput=()=>r.id=id.value;td().append(id);r.changes.forEach(c=>td().textContent=c?'変更あり':'変更なし');const total=el('span','未評価');const update=()=>total.textContent=r.scores.every((s,i)=>s!==''&&Number.isInteger(+s)&&+s>=0&&+s<=[4,4,2][i])?r.scores.reduce((a,b)=>a+Number(b),0)+'/10':'未評価';[4,4,2].forEach((max,i)=>{const n=el('input');n.type='number';n.min=0;n.max=max;n.step=1;n.value=r.scores[i];n.setAttribute('aria-label',['知識技能','思考判断表現','主体的態度'][i]);n.oninput=()=>{r.scores[i]=n.value;update();};td().append(n);});td().append(total);update();td().textContent=(r.flag||'要確認')+(r.ai?' / AI仮評価あり':'');const b=el('button','確認');b.onclick=()=>detail(r);td().append(b);$('rows').append(tr);}}
function detail(r){const d=$('detail');d.replaceChildren(el('h2',r.id+' '+r.filename));d.append(el('h3','自動採点の根拠（仮評価）'),el('pre',r.audit||'採点基準なし：手動評価')); const labels={understood:'理解したこと',reflection:'変更内容',other:'その他、不明な点、できなかったこと、改善したいことなど'};for(const [k,label] of Object.entries(labels)){d.append(el('h3',label),el('pre',String(r.info[k]||'未記入')));}if(!r.info.version)d.append(el('pre',r.data['振り返り.txt']||'旧形式：振り返りなし'));for(const n of files){const a=norm(base[n]).split('\n'),b=norm(r.data[n]).split('\n');let start=0;while(start<a.length&&start<b.length&&a[start]===b[start])start++;let end=0;while(end<a.length-start&&end<b.length-start&&a[a.length-1-end]===b[b.length-1-end])end++;d.append(el('h3',n),el('pre',start===a.length&&start===b.length?'変更なし':'変更範囲（先頭 '+(start+1)+' 行目から）\n【基本】\n'+a.slice(start,a.length-end).join('\n')+'\n【提出】\n'+b.slice(start,b.length-end).join('\n')));}if(r.saved)for(const n of files)d.append(el('h3','基本課題記録：'+n),el('pre',r.saved[n]));if(r.ai){d.append(el('h3','AIコメント仮評価（未確定）'),el('pre','工夫：'+(r.ai.thinking??'要確認')+'/1　態度：'+(r.ai.attitude??'要確認')+'/2\n'+r.ai.reason));}d.append(el('h3','先生コメント'));const t=el('textarea');t.value=r.comment;t.oninput=()=>r.comment=t.value;d.append(t);}
$('clear').onclick=()=>{if(confirm('一覧を消去しますか？')){records=[];render();}};
$('csv').onclick=()=>{const q=v=>'"'+String(v??'').replace(/^[\s]*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';const rows=[['教材','出席番号','提出ファイル','HTML変更','CSS変更','JS変更','知識技能','思考判断表現','主体的態度','合計','自動仮評価（5点満点）','動作判定','自動採点根拠','コメント','理解','変更内容','その他','AI工夫仮評価','AI態度仮評価','AI根拠'],...records.map(r=>[active,r.id,r.filename,...r.changes.map(c=>c?'あり':'なし'),...r.scores,r.scores.every((s,i)=>s!==''&&Number.isInteger(+s)&&+s>=0&&+s<=[4,4,2][i])?r.scores.reduce((a,b)=>a+Number(b),0):'',(/^[0-5]\/5$/.test(r.auto)?Number(r.auto.split('/')[0]):r.auto),r.flag,r.audit,r.comment,...['understood','reflection','other'].map(k=>r.info[k]||''),r.ai?.thinking??'',r.ai?.attitude??'',r.ai?.reason??''])];const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download=active+'_評価.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

// Static inspection only: never execute or attach submitted HTML to the page.
const clean=s=>s.replace(/<!--[^]*?-->/g,'').replace(/\/\*[^]*?\*\//g,'');
const tags=(s,t)=>Array.from(clean(s).matchAll(new RegExp('<'+t+'\\b[^>]*>([^]*?)<\\/'+t+'>','gi')),m=>m[1].replace(/<[^>]*>/g,'').trim());
const colors=s=>Array.from(clean(s).matchAll(/(?:background-color|color)\s*[:=]\s*["']?(#[0-9a-f]{6}|#[0-9a-f]{3})(?![0-9a-f])/gi),m=>m[1].toLowerCase());
const messages=s=>Array.from(clean(s).matchAll(/(['"])([^'"\n]*[ぁ-んァ-ヶ一-龯][^'"\n]*)\1/g),m=>m[2]);
const inputs=s=>Array.from(clean(s).matchAll(/<input\b[^>]*>/gi),m=>m[0]);
const boxes=s=>inputs(s).filter(t=>/\btype\s*=\s*(?:"checkbox"|'checkbox'|checkbox\b)/i.test(t)).length;
const val=(s,n)=>clean(s).match(new RegExp('\\b(?:const|let|var)\\s+'+n+'\\s*=\\s*["\']([0-9]+)["\']'))?.[1];
const h=d=>d['index.html'], j=d=>d['script.js'], c=d=>d['style.css'];
const different=(a,b)=>JSON.stringify(a)!==JSON.stringify(b);
const checks={files:d=>files.every(n=>d[n].trim().length>0),profile:(d,b)=>different([...tags(h(d),'h2'),...tags(h(d),'p')].filter(Boolean),[...tags(h(b),'h2'),...tags(h(b),'p')].filter(Boolean)),profileExtra:(d,b)=>tags(h(d),'h2').filter(Boolean).length+tags(h(d),'p').filter(Boolean).length>tags(h(b),'h2').filter(Boolean).length+tags(h(b),'p').filter(Boolean).length,title:(d,b)=>tags(h(d),'h1').some(t=>t&&!tags(h(b),'h1').includes(t)),colors:(d,b)=>[...colors(c(d)),...colors(j(d))].some(x=>![...colors(c(b)),...colors(j(b))].includes(x)),message:(d,b)=>messages(j(d)).some(x=>!messages(j(b)).includes(x)),dns:(d,b)=>inputs(h(d)).length>inputs(h(b)).length&&/DNS/i.test(clean(h(d))),checkbox1:(d,b)=>boxes(h(d))>=boxes(h(b))+1,checkbox2:(d,b)=>boxes(h(d))>=boxes(h(b))+2,password:(d,b)=>{const v=val(j(d),'password');return !!v&&v!==val(j(b),'password')&&tags(h(d),'label').some(t=>t.includes('パスワード')&&t.includes(v));},otp:(d,b)=>{const v=val(j(d),'authCode');return /^\d{6}$/.test(v||'')&&v!==val(j(b),'authCode');}};
const selectOptions=(html,id)=>{const doc=new DOMParser().parseFromString(html,'text/html');return [...(doc.getElementById(id)?.querySelectorAll('option')||[])].map(o=>o.value);};
checks.imageSize=(d,b)=>selectOptions(h(d),'size').includes('128')&&!selectOptions(h(b),'size').includes('128');
checks.imageLevels=(d,b)=>selectOptions(h(d),'levels').includes('256')&&!selectOptions(h(b),'levels').includes('256');
checks.imageBytes=(d,b)=>/bits\s*\/\s*8\b/.test(j(d))&&!/bits\s*\/\s*8\b/.test(j(b));
// 第6回：初速度の変更と天体データの追加
const jumpInitial=s=>Number(clean(s).match(/\bconst\s+initialSpeed\s*=\s*(\d+(?:\.\d+)?)\s*;/)?.[1]);
const jumpNames=s=>[...((clean(s).match(/\bconst\s+places\s*=\s*\[([^]*?)\n\s*\];/)?.[1]||'').matchAll(/\[\s*["']([^"'\n]+)["']\s*,\s*(\d+(?:\.\d+)?)\s*\]/g))].filter(m=>Number(m[2])>0).map(m=>m[1]);
checks.jumpSpeed=(d,b)=>jumpInitial(j(d))===4&&jumpInitial(j(b))!==4;
checks.jumpPlace=(d,b)=>jumpNames(j(d)).some(n=>!jumpNames(j(b)).includes(n));
// 第7回：試行回数の選択肢、初期値、面数
const diceNumber=(s,name)=>Number(clean(s).match(new RegExp('\\bconst\\s+'+name+'\\s*=\\s*(\\d+)\\s*;'))?.[1]);
checks.diceTrials=(d,b)=>selectOptions(h(d),'trials').includes('12000')&&!selectOptions(h(b),'trials').includes('12000');
checks.diceInitial=(d,b)=>diceNumber(j(d),'initialTrials')===600&&diceNumber(j(b),'initialTrials')!==600;
checks.diceSides=(d,b)=>[8,10].includes(diceNumber(j(d),'sides'))&&diceNumber(j(d),'sides')!==diceNumber(j(b),'sides');
function staticRules(data){return (rubric?.rules||[]).filter(r=>r.type!=='files').map(r=>{let ok=false;try{ok=!!checks[r.type](data,base);}catch(e){}return {...r,ok};});}
// Three basic improvements (knowledge), one verified improved operation,
// and one distinct extension (thinking). No credit for unchanged starter code.
function assessCandidate(data,test){
 const rules=staticRules(data).map(r=>active==='06_ex'&&r.type==='jumpSpeed'?{...r,ok:r.ok&&test.notes.includes('○ 初期値4')}:active==='07_ex'&&r.type==='diceInitial'?{...r,ok:r.ok&&test.notes.includes('○ 初期値600')}:active==='07_ex'&&r.type==='diceTrials'?{...r,ok:r.ok&&test.notes.includes('○ 12000回の集計')}:r), basic=rules.filter(r=>r.axis===0), extra=rules.filter(r=>r.axis===1);
 const changed=files.some(n=>norm(data[n])!==norm(base[n]));
 const valid=basic.length===3&&extra.length===1;
 const earned=changed?basic.filter(r=>r.ok).length:0;
 const operation=changed&&earned>0&&test.ok?1:0;
 const extension=changed&&test.ok&&extra[0]?.ok&&(active!=='05_ex'||test.notes.includes('○ バイト表示'))&&(active!=='06_ex'||test.notes.includes('○ 追加天体の計算'))&&(active!=='07_ex'||test.notes.includes('○ 8面・10面の集計'))?1:0;
 return {rules,changed,valid,earned,operation,extension,knowledge:earned+operation,total:earned+operation+extension};
}
async function gradeBoth(data){
 const saved=files.every(n=>typeof data['basic/'+n]==='string')?Object.fromEntries(files.map(n=>[n,data['basic/'+n]])):null;
 const final=await hcjTest(active,data), prior=saved?await hcjTest(active,saved):null;
 const f=assessCandidate(data,final), p=saved?assessCandidate(saved,prior):null;
 // Prefer a working saved version if the final version fails; otherwise retain the higher verified achievement.
 const useSaved=!!(p?.valid&&prior.ok&&(!final.ok||p.total>f.total));
 const chosen=useSaved?p:f, test=useSaved?prior:final;
 const audit=[...['最終','基本記録'].map((n,i)=>{const t=i?prior:final;return n+'：'+(t?t.notes.join(' / '):'なし');}),
 ...chosen.rules.map(r=>(r.ok?'候補○ ':'未検出・要確認 ')+r.label+'（'+(r.axis===0?'知識・技能':'思考・判断・表現')+'）'),
 '評価対象：'+(useSaved?'基本記録':'最終コード'),
 '基本課題の改善：'+chosen.earned+'/3（静的判定・仮評価）',
 '改善後の正常動作：'+chosen.operation+'/1（基本課題の改善が1項目以上必要）',
 '応用課題：'+chosen.extension+'/1（動作合格が必要）',
 '思考・判断・表現の残り3点と主体的態度2点は先生確認。AI工夫仮評価は残り3点のうち1点の参考。',
 !chosen.changed?'配布コードと同一：自動得点なし。':'独自実装・静的判定・コメントとの整合性は先生確認。'];
 const noChange=!f.changed&&!p?.changed;
 const reliable=chosen.valid&&(test.ok||noChange);
 return {saved,auto:reliable?chosen.total+'/5':'未確定',scores:reliable?[chosen.knowledge,chosen.extension,'']:['','',''],flag:!reliable?'要確認':noChange?'変更なし・記述確認':useSaved?'基本記録で評価・最終確認':'動作合格・内容確認',audit:audit.join('\n')};
}

(async()=>{try{const r=await fetch('../lessons.json',{cache:'no-cache'});if(!r.ok)throw Error('教材一覧取得失敗');for(const l of await r.json()){const o=el('option',l.title);o.value=l.folder;$('lesson').append(o);}await loadBase();}catch(e){status(e.message);}})();
