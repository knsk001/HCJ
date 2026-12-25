'use strict';
// Test in opaque-origin sandbox; never grant same-origin or network permissions.
function hcjTest(lesson,data){return new Promise(resolve=>{
 const notes=[]; const frame=document.createElement('iframe');frame.sandbox='allow-scripts';frame.style.cssText='position:absolute;width:800px;height:600px;left:-10000px;top:0';
 const token=crypto.randomUUID();let timer;const finish=(r)=>{clearTimeout(timer);window.removeEventListener('message',receive);frame.remove();resolve(r);};
 const receive=e=>{if(e.source===frame.contentWindow&&e.data?.token===token&&Array.isArray(e.data.notes))finish({ok:e.data.ok===true,notes:e.data.notes.map(String)});};
 window.addEventListener('message',receive);
 const harness=function(lesson,token){const notes=[];let ok=true;const $=id=>document.getElementById(id);const test=(name,fn)=>{try{if(!fn())throw Error('期待結果と不一致');notes.push('○ '+name);}catch(e){ok=false;notes.push('要確認 '+name+'：'+e.message);}};const text=id=>$(id).textContent;const click=el=>{if(!el)throw Error('操作対象なし');el.click();};const visible=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none';
 if(lesson==='01_ex'){test('自己紹介表示',()=>!!document.querySelector('h1')?.textContent.trim());test('ボタン反応',()=>{const before=text('message');click($('hello'));return text('message').trim()!==''&&text('message')!==before;});}
 else if(lesson==='02_ex'){const run=(ip,mask,router)=>{for(const [id,v] of Object.entries({ip,mask,router}))$(id).value=v;click(document.querySelector('button'));return text('result');};test('同一 /24・2進数',()=>{const s=run('192.168.1.25','255.255.255.0','192.168.1.1');return s.includes('192.168.1.0')&&s.includes('11000000.10101000.00000001.00011001')&&s.includes('11111111.11111111.11111111.00000000')&&/同一|同じ/.test(s);});test('異なる /24',()=>{const s=run('10.2.3.4','255.255.255.0','10.2.4.1');return s.includes('10.2.3.0')&&/異なる|違う|別/.test(s);});test('同一 /23',()=>{const s=run('10.0.1.10','255.255.254.0','10.0.0.130');return s.includes('10.0.0.0')&&/同一|同じ/.test(s);});test('不正入力',()=>!/ネットワーク：\d/.test(run('999.0.0.1','255.255.255.0','10.0.0.1')));}
 else if(lesson==='03_ex'){const boxes=[...document.querySelectorAll('input[type=checkbox]')];const run=n=>{boxes.forEach((b,i)=>b.checked=i<n);click(document.querySelector('button'));return text('result');};test('チェック項目',()=>boxes.length>=3);test('未確認',()=>new RegExp('0\\s*/\\s*'+boxes.length+'\\b').test(run(0)));test('一部確認',()=>new RegExp('1\\s*/\\s*'+boxes.length+'\\b').test(run(1)));test('全確認',()=>{const s=run(boxes.length);return new RegExp(boxes.length+'\\s*/\\s*'+boxes.length+'\\b').test(s)&&s!==run(0);});}
 else if(lesson==='04_ex'){const pw=document.querySelector('label[for=pw]')?.textContent.match(/\d+/)?.[0];const reset=()=>click([...document.querySelectorAll('button')].find(b=>/やり直|初期化|リセット/.test(b.textContent)));test('認証順序・誤パスワード',()=>{if(!pw)return false;$('pw').value=pw+'x';click($('first'));return !visible($('second'));});test('正パスワード',()=>{$('pw').value=pw;click($('first'));return visible($('second'))&&/^\d{6}$/.test(text('sample'));});test('誤コード',()=>{$('otp').value=text('sample')==='000000'?'111111':'000000';click($('verify'));return !$('verify').disabled&&!/認証成功/.test(text('result'));});test('正コード',()=>{$('otp').value=text('sample');click($('verify'));return $('verify').disabled&&$('otp').disabled;});test('初期化',()=>{reset();return !visible($('second'))&&!$('first').disabled&&!$('pw').value;});}
 else if(lesson==='05_ex'){
 const run=(size,levels)=>{$('size').value=String(size);$('levels').value=String(levels);click($('convert'));const canvas=$('output');const bits=size*size*3*Math.log2(levels);const pixels=canvas.getContext('2d').getImageData(0,0,size,size).data;const allowed=Array.from({length:levels},(_,i)=>Math.round(i*255/(levels-1)));return canvas.width===size&&canvas.height===size&&new RegExp('(?:^|[^0-9])'+bits+'\\s*bit','i').test(text('result'))&&pixels.every((v,i)=>i%4===3||allowed.includes(v))&&new Set(pixels).size>1;};
 test('16画素・2階調',()=>run(16,2));test('32画素・4階調',()=>run(32,4));
 if([...$('size').options].some(o=>o.value==='128'))test('128画素',()=>run(128,4));
 if([...$('levels').options].some(o=>o.value==='256'))test('256階調',()=>run(32,256));
 if($('bytes')?.textContent.trim()){const byteOK=[16,32].every(n=>{run(n,4);return new RegExp('(?:^|[^0-9])'+(n*n*6/8)+'\\s*(?:B\\b|バイト)').test(text('bytes'));});notes.push(byteOK?'○ バイト表示':'要確認 バイト表示');}
 }
 else if(lesson==='06_ex'){
  const expected=[['地球',9.81],['月',1.62],['火星',3.71],['水星',3.70],['金星',8.87],['木星',24.79]];
  const opts=[...$('place').options];
  const initial=Number($('speed').value);
  const near=(actual,want)=>Math.abs(parseFloat(actual)-want)<=0.0051;
  const run=(o,v)=>{
   $('place').selectedIndex=o.index;
   $('speed').value=String(v);
   $('place').dispatchEvent(new Event('change'));
   $('speed').dispatchEvent(new Event('input'));
   const g=Number(o.value), earth=v*v/(2*9.81), jump=v*v/(2*g), max=parseFloat(text('scale'));
   return Number.isFinite(g)&&g>0&&near(text('speedValue'),v)&&near(text('gravity'),g)&&
    text('placeName')===o.textContent&&near(text('earthHeight'),earth)&&near(text('jumpHeight'),jump)&&near(text('ratio'),jump/earth)&&
    max>=Math.max(earth,jump)&&Math.abs(parseFloat($('earthBar').style.width)-earth/max*100)<0.01&&
    Math.abs(parseFloat($('jumpBar').style.width)-jump/max*100)<0.01;
  };
  test('初期表示・初速度範囲',()=>[3,4].includes(initial)&&near(text('speedValue'),initial)&&Number($('speed').min)===1&&Number($('speed').max)===5&&Number($('speed').step)===0.1);
  if(initial===4&&near(text('speedValue'),4))notes.push('○ 初期値4');
  for(const [n,g] of expected){
   test(n+'の重力と高さ',()=>{const o=opts.find(o=>o.textContent===n&&Number(o.value)===g);return !!o&&run(o,3)&&run(o,4.5);});
  }
  const extra=opts.filter(o=>!expected.some(([n])=>n===o.textContent));
  if(extra.length)test('追加天体の計算',()=>extra.every(o=>o.textContent.trim()&&opts.filter(x=>x.textContent===o.textContent).length===1&&run(o,3)&&run(o,4)));
 }
 else if(lesson==='07_ex'){
  const select=$('trials'), initial=Number(select.value), opts=[...select.options].map(o=>Number(o.value));
  const faces=Number(text('faceCount'));
  const rows=()=>[...$('results').querySelectorAll('tr')];
  const near=(a,b)=>Math.abs(parseFloat(a)-b)<=0.0051;
  const empty=()=>Number(text('total'))===0&&rows().length===faces&&rows().every((r,i)=>Number(r.cells[0].textContent)===i+1&&Number(r.cells[1].textContent)===0&&r.cells[2].textContent.trim()==='—'&&parseFloat(r.querySelector('.bar').style.width)===0);
  test('初期表示',()=>[60,600].includes(initial)&&[6,8,10].includes(faces)&&[60,600,6000].every(n=>opts.includes(n))&&empty()&&near(text('theory'),100/faces));
  if(initial===600)notes.push('○ 初期値600');
  // 固定した乱数列を使い、偶然による誤判定を防ぐ。
  const run=(n,pattern)=>{
   if(![6,8,10].includes(faces)||!opts.includes(n))return false;
   const sequence=pattern||[0,0,1,faces-1,2], expected=Array(faces).fill(0);
   for(let i=0;i<n;i++)expected[sequence[i%sequence.length]]++;
   let calls=0;const original=Math.random;
   try{
    Math.random=()=>{const k=sequence[calls%sequence.length];calls++;return (k+0.5)/faces;};
    select.value=String(n);click($('roll'));
   }finally{Math.random=original;}
   const scale=Number(text('scale')), all=rows();
   return calls===n&&Number(text('total'))===n&&all.length===faces&&near(text('theory'),100/faces)&&scale>=Math.max(...expected.map(c=>c/n*100),100/faces)&&all.every((r,i)=>{
    const rate=expected[i]/n*100;
    return Number(r.cells[0].textContent)===i+1&&Number(r.cells[1].textContent)===expected[i]&&near(r.cells[2].textContent,rate)&&
     Math.abs(parseFloat(r.querySelector('.bar').style.width)-rate/scale*100)<0.01&&
     Math.abs(parseFloat(r.querySelector('.reference').style.left)-(100/faces)/scale*100)<0.01;
   });
  };
  for(const n of [60,600,6000])test(n+'回の集計',()=>run(n));
  test('再実行・累積なし',()=>run(60,[faces-1])&&run(60,[0,1]));
  if(opts.includes(12000))test('12000回の集計',()=>run(12000));
  if([8,10].includes(faces))test('8面・10面の集計',()=>run(600,[...Array(faces).keys()]));
  test('リセット',()=>{click($('reset'));return empty();});
 }
 else {ok=false;notes.push('動作テスト未登録');}
 if(window.__hcjErrors?.length){ok=false;notes.push(...window.__hcjErrors.map(x=>'実行エラー：'+x));}parent.postMessage({token,ok,notes},'*');};
 try{const doc=new DOMParser().parseFromString(data['index.html'],'text/html');doc.querySelectorAll('base,meta[http-equiv],link,script[src],iframe,object,embed,form').forEach(e=>e.remove());const meta=doc.createElement('meta');meta.httpEquiv='Content-Security-Policy';meta.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'";doc.head.prepend(meta);const pre=doc.createElement('script');pre.textContent="window.__hcjErrors=[];addEventListener('error',e=>window.__hcjErrors.push(e.message));addEventListener('unhandledrejection',e=>window.__hcjErrors.push(String(e.reason)));";meta.after(pre);const style=doc.createElement('style');style.textContent=data['style.css'].replace(/<\/style/gi,'<\\/style');doc.head.append(style);const js=doc.createElement('script');js.textContent=data['script.js'].replace(/<\/script/gi,'<\\/script');doc.body.append(js);const runner=doc.createElement('script');runner.textContent='setTimeout(()=>('+harness.toString()+')('+JSON.stringify(lesson)+','+JSON.stringify(token)+'),100);';doc.body.append(runner);frame.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;timer=setTimeout(()=>finish({ok:false,notes:['応答なし・要確認']}),3500);document.body.append(frame);}catch(e){finish({ok:false,notes:['テスト準備失敗：'+e.message]});}
 });}
