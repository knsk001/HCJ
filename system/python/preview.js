// 表示の橋渡し。計算は model.py のみ。
if (HCJ_KIND === "jump") {
/* The student edits only the HTML/CSS inside this isolated preview. */
(() => {
  "use strict";
  // The parent origin is injected as a literal before this script is serialized.
  const parentOrigin = HCJ_OWNER_ORIGIN;
  const $=id=>document.getElementById(id);
  const place=$("place"), speed=$("speed");
  const fields=["gravity","earthHeight","jumpHeight","ratio","scale","speedValue","placeName","earthBar","jumpBar"];
  const valid=place?.tagName==="SELECT" && speed?.tagName==="INPUT" && speed.type==="range" && fields.every(id=>$(id));
  const send=m=>parent.postMessage(m,parentOrigin);
  if(!valid){send({type:"preview-error",message:"HTMLの計算結果や入力欄に必要なidが見つかりません。元のコードを確認してください。"});return;}
  const write=(id,value)=>{$(id).textContent=value;};
  function clear(){
    for(const id of ["gravity","earthHeight","jumpHeight","ratio","scale"])write(id,"—");
    write("placeName","選択した天体");
    $("earthBar").style.width=$("jumpBar").style.width="0%";
  }
  function show(r){
    if(!r){clear();return;}
    const max=Math.max(1,Math.ceil(Math.max(r.earth,r.jump)));
    write("gravity",r.gravity.toFixed(2));write("speedValue",r.speed.toFixed(1));write("placeName",r.name);
    write("earthHeight",r.earth.toFixed(2)+" m");write("jumpHeight",r.jump.toFixed(2)+" m");write("ratio",r.ratio.toFixed(2));
    $("earthBar").style.width=r.earth/max*100+"%";$("jumpBar").style.width=r.jump/max*100+"%";
    write("scale",max+" m");
  }
  let names="";
  window.addEventListener("message",e=>{
    if(e.source!==parent||e.origin!==parentOrigin||e.data?.type!=="preview-state")return;
    const {config,result,enabled}=e.data;
    const entries=config?.places||[];
    if(names!==JSON.stringify(entries)){
      names=JSON.stringify(entries);place.replaceChildren();
      if(!entries.length){
        const opt=document.createElement("option");opt.textContent="実行してください";place.append(opt);
      }
      for(const [name] of entries){const opt=document.createElement("option");opt.textContent=name;opt.value=name;place.append(opt);}
    }
    if(result){place.value=result.name;speed.value=result.speed;}
    place.disabled=speed.disabled=!enabled;
    show(result);
  });
  function calculate(){send({type:"preview-calculate",name:place.value,speed:Number(speed.value)});}
  place.onchange=calculate;
  speed.oninput=()=>write("speedValue",Number(speed.value).toFixed(1));
  speed.onchange=calculate;
  place.disabled=speed.disabled=true;
  send({type:"preview-ready"});
})();

} else if (HCJ_KIND === "dice") {
/* 表示用の橋渡し。実験・集計・相対度数の計算は model.py が行う。 */
(() => {
  "use strict";
  const parentOrigin=HCJ_OWNER_ORIGIN;
  const $=id=>document.getElementById(id);
  const trials=$("trials"),roll=$("roll"),reset=$("reset");
  const required=["total","faceCount","theory","scale","results"];
  const send=m=>parent.postMessage(m,parentOrigin);
  if(trials?.tagName!=="SELECT"||roll?.tagName!=="BUTTON"||reset?.tagName!=="BUTTON"||
      $("results")?.tagName!=="TBODY"||!required.every(id=>$(id))){
    send({type:"preview-error",message:"HTMLの入力欄や集計表に必要なidが見つかりません。元のコードを確認してください。"});return;
  }
  let initial=null;
  const write=(id,value)=>{$(id).textContent=value;};
  const validTrials=n=>Number.isInteger(n)&&n>=1&&n<=120000;
  function addOption(n){
    if(!Array.from(trials.options).some(o=>o.value===String(n))){
      const o=document.createElement("option");o.value=String(n);o.textContent=n+"回";trials.append(o);
    }
  }
  function cell(tag,text){
    const el=document.createElement(tag);el.textContent=String(text);return el;
  }
  function show(config,result){
    $("results").replaceChildren();
    write("total",result?result.trials:0);
    if(!config){write("faceCount","—");write("theory","—");write("scale","—");return;}
    write("faceCount",config.sides);
    // 表示する数値はPythonから返されたもの。棒の幅だけ表示に合わせて調整する。
    const theory=result?.theory;
    write("theory",theory===undefined?"—":theory.toFixed(2));
    const scale=result?Math.max(40,Math.ceil(Math.max(theory,...result.rates)/10)*10):40;
    write("scale",scale);
    for(let i=0;i<config.sides;i++){
      const row=document.createElement("tr"),head=cell("th",i+1);head.scope="row";row.append(head,cell("td",result?result.counts[i]:0),cell("td",result?result.rates[i].toFixed(2)+"%":"—"));
      const graph=cell("td",""),track=document.createElement("div"),bar=document.createElement("div");
      track.className="track";track.setAttribute("aria-hidden","true");
      bar.className="bar";bar.style.width=(result?result.rates[i]/scale*100:0)+"%";track.append(bar);
      if(result){
        const ref=document.createElement("div");ref.className="reference";ref.style.left=theory/scale*100+"%";track.append(ref);
      }
      graph.append(track);row.append(graph);$("results").append(row);
    }
  }
  window.addEventListener("message",e=>{
    if(e.source!==parent||e.origin!==parentOrigin||e.data?.type!=="preview-state")return;
    const {config,result,enabled}=e.data;
    if(config&&initial!==config.initial_trials){
      initial=config.initial_trials;addOption(initial);trials.value=String(initial);
    }
    trials.disabled=roll.disabled=reset.disabled=!enabled;
    show(config,result);
  });
  roll.onclick=()=>{
    const n=Number(trials.value);
    if(validTrials(n))send({type:"preview-calculate",trials:n});
  };
  reset.onclick=()=>send({type:"preview-reset"});
  trials.disabled=roll.disabled=reset.disabled=true;
  send({type:"preview-ready"});
})();

} else if (HCJ_KIND === "birthday") {
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const people=$("people"),trials=$("trials"),run=$("run"),reset=$("reset");
  const required=["summary","rate","matchBar","noMatchBar","matched","unmatched","total","theory","sampleStatus","sample"];
  const send=m=>parent.postMessage(m,HCJ_OWNER_ORIGIN);
  if(people?.tagName!=="SELECT"||trials?.tagName!=="SELECT"||run?.tagName!=="BUTTON"||
     reset?.tagName!=="BUTTON"||!required.every(id=>$(id))){
    send({type:"preview-error",message:"HTMLの入力欄や集計結果に必要なidが見つかりません。元のコードを確認してください。"});return;
  }
  const write=(id,value)=>{$(id).textContent=String(value);};
  const validPeople=n=>Number.isInteger(n)&&n>=1&&n<=100;
  const validTrials=n=>Number.isInteger(n)&&n>=1&&n<=10000;
  let initial=null;
  function selectValue(select,n,unit){
    if(!Array.from(select.options).some(o=>o.value===String(n))){
      const o=document.createElement("option");o.value=String(n);o.textContent=n+unit;select.append(o);
    }
    select.value=String(n);
  }
  function show(result){
    write("summary",result?result.people+"人 × "+result.trials+"回":"条件を選んで実行してください。");
    write("total",result?result.trials:0);
    write("matched",result?result.matched:0);
    write("unmatched",result?result.unmatched:0);
    write("rate",result?result.rate.toFixed(2)+"%":"—");
    // 棒の長さだけを表示用に調整する。割合はPythonの結果を使う。
    $("matchBar").style.width=(result?.rate||0)+"%";
    $("noMatchBar").style.width=(result?100-result.rate:0)+"%";
    write("theory",!result?"":result.probability===null?"理論上の確率：未計算（発展課題）":"理論上の確率："+result.probability.toFixed(2)+"%");
    $("sample").replaceChildren();
    for(const birthday of result?.sample||[]){
      const card=document.createElement("span");
      const duplicate=result.duplicates.includes(birthday);
      if(duplicate)card.className="duplicate";
      card.textContent=birthday+(duplicate?"★":"");
      $("sample").append(card);
    }
    write("sampleStatus",!result?"まだ実験していません。":result.duplicates.length?"一致あり（★）":"一致なし");
  }
  window.addEventListener("message",e=>{
    if(e.source!==parent||e.origin!==HCJ_OWNER_ORIGIN||e.data?.type!=="preview-state")return;
    const {config,result,enabled}=e.data;
    const key=config?config.initial_people+":"+config.initial_trials:null;
    if(config&&initial!==key){
      initial=key;
      selectValue(people,config.initial_people,"人");
      selectValue(trials,config.initial_trials,"回");
    }
    if(result){
      selectValue(people,result.people,"人");
      selectValue(trials,result.trials,"回");
    }
    people.disabled=trials.disabled=run.disabled=reset.disabled=!enabled;
    show(result);
  });
  run.onclick=()=>{
    const n=Number(people.value),t=Number(trials.value);
    if(validPeople(n)&&validTrials(t))send({type:"preview-calculate",people:n,trials:t});
  };
  reset.onclick=()=>send({type:"preview-reset"});
  people.disabled=trials.disabled=run.disabled=reset.disabled=true;
  send({type:"preview-ready"});
})();
} else if (HCJ_KIND === "stats") {
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const dataset=$("dataset"),analyze=$("analyze");
  const required=["average","median","modes","count","raw","ordered","scale","frequencies"];
  const send=m=>parent.postMessage(m,HCJ_OWNER_ORIGIN);
  if(dataset?.tagName!=="SELECT"||analyze?.tagName!=="BUTTON"||!required.every(id=>$(id))){
    send({type:"preview-error",message:"HTMLの入力欄や集計結果に必要なidが見つかりません。元のコードを確認してください。"});return;
  }
  let key=null;
  const write=(id,v)=>{$(id).textContent=String(v);};
  function showValues(id,values,markMiddle=false){
    $(id).replaceChildren();
    const n=values.length;
    values.forEach((v,i)=>{
      const span=document.createElement("span");span.textContent=String(v);
      if(markMiddle&&(i===Math.floor((n-1)/2)||i===Math.floor(n/2)))span.className="middle";
      $(id).append(span);
    });
  }
  function show(r){
    write("average",r?r.average.toFixed(1)+"分":"—");
    write("median",r?r.median.toFixed(1)+"分":"—");
    write("modes",!r?"—":r.modes.length?r.modes.join("・")+"分":"なし");
    write("count",r?r.raw.length:0);write("scale",r?r.raw.length:"—");
    showValues("raw",r?.raw||[]);showValues("ordered",r?.ordered||[],true);
    $("frequencies").replaceChildren();
    for(const [value,count] of r?.frequencies||[]){
      const row=document.createElement("div");row.className="frequency-row";
      const label=document.createElement("span"),track=document.createElement("div"),bar=document.createElement("div"),num=document.createElement("span");
      label.textContent=value+"分";track.className="track";bar.className="bar";
      // 棒の長さだけを調整する。度数と代表値はPythonの計算結果をそのまま使う。
      bar.style.width=count/r.raw.length*100+"%";track.append(bar);
      num.textContent=count+"人";num.className="num";
      row.append(label,track,num);$("frequencies").append(row);
    }
  }
  window.addEventListener("message",e=>{
    if(e.source!==parent||e.origin!==HCJ_OWNER_ORIGIN||e.data?.type!=="preview-state")return;
    const {config,result,enabled}=e.data;
    const updated=config?JSON.stringify([config.initial_data,config.datasets.map(d=>d[0])]):null;
    if(config&&updated!==key){
      key=updated;dataset.replaceChildren();
      for(const [name] of config.datasets){
        const option=document.createElement("option");option.value=name;option.textContent=name;dataset.append(option);
      }
      dataset.value=config.initial_data;
    }
    if(result&&enabled)dataset.value=result.name;
    dataset.disabled=analyze.disabled=!enabled;
    show(result);
  });
  const calculate=()=>{if(!dataset.disabled)send({type:"preview-calculate",name:dataset.value});};
  analyze.onclick=dataset.onchange=calculate;
  dataset.disabled=analyze.disabled=true;
  send({type:"preview-ready"});
})();
} else if (HCJ_KIND === "data") {
(() => {
  "use strict";
// 共通の表示処理：PythonまたはJavaScriptが返した結果だけを描画する。
function makeDataView() {
  const $ = id => document.getElementById(id);
  const select = $("dataset"), run = $("analyze"), plot = $("chartPlot");
  const required = ["metrics","chartPlot","chartScale","tableHead","tableBody","analysisStatus"];
  if (select?.tagName !== "SELECT" || run?.tagName !== "BUTTON" ||
      !required.every(id => $(id))) return null;
  let currentChart = null, optionKey = "";
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = String(text);
    if (cls) el.className = cls;
    return el;
  };
  function options(names, initial) {
    const key = JSON.stringify([names,initial]);
    if (key === optionKey) return;
    optionKey = key;
    select.replaceChildren();
    for (const name of names) {
      const o = node("option", name); o.value = name; select.append(o);
    }
    select.value = initial;
  }
  function draw() {
    plot.replaceChildren();
    const c = currentChart;
    if (!c) return;
    // 描画領域だけを計算する。度数・平均・分散などは計算し直さない。
    const width = Math.max(260, plot.clientWidth || 300, c.labels.length*50+54);
    const height = 240, left = 48, right = 12, top = 16, bottom = 44;
    const w = width-left-right, h = height-top-bottom;
    const canvas = node("canvas");
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(width*dpr); canvas.height = height*dpr;
    canvas.style.width = width+"px"; canvas.style.height = height+"px";
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label",c.labels.map((s,i)=>s+":"+c.values[i]+c.unit).join("、"));
    plot.append(canvas);
    const ctx = canvas.getContext("2d"); if(!ctx)return;
    ctx.scale(dpr,dpr);ctx.font="12px sans-serif";ctx.textBaseline="middle";
    const y = v => top+h*(c.y_max-v)/(c.y_max-c.y_min);
    const format = n => Number(n.toFixed(2)).toString();
    const tickCount = 5;
    ctx.lineWidth = 1;
    for(let i=0;i<=tickCount;i++){
      const value=c.y_min+(c.y_max-c.y_min)*i/tickCount, yy=y(value);
      ctx.strokeStyle="#D6DEE7";ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(left+w,yy);ctx.stroke();
      ctx.fillStyle="#334155";ctx.textAlign="right";ctx.fillText(format(value),left-6,yy);
    }
    const step=w/c.values.length, gap=c.kind==="histogram"?0:step*.24;
    const color=getComputedStyle(plot).getPropertyValue("--chart-color").trim()||"#527A9E";
    for(let i=0;i<c.values.length;i++){
      const val=c.values[i], x=left+i*step+gap/2, yy=y(val), barH=y(c.y_min)-yy;
      ctx.fillStyle=color;ctx.fillRect(x,yy,step-gap,barH);
      if(c.kind==="histogram"&&barH>0){
        ctx.strokeStyle="#FFFFFF";ctx.strokeRect(x+.5,yy+.5,Math.max(0,step-gap-1),Math.max(0,barH-1));
      }
      ctx.fillStyle="#1E293B";ctx.textAlign="center";
      if(barH>0)ctx.fillText(format(val),left+(i+.5)*step,Math.max(8,yy-7));
      ctx.fillText(c.labels[i],left+(i+.5)*step,top+h+17,step-2);
    }
    ctx.strokeStyle="#475569";ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,top+h);ctx.lineTo(left+w,top+h);ctx.stroke();
    if(c.y_min!==0){
      ctx.fillStyle="#9A3412";ctx.font="bold 11px sans-serif";ctx.textAlign="left";
      ctx.fillText("縦軸は "+format(c.y_min)+" から始まります",left, height-9);
    }
  }
  function show(r) {
    $("metrics").replaceChildren(); $("tableHead").replaceChildren(); $("tableBody").replaceChildren();
    currentChart=r?.chart||null;
    $("chartScale").textContent=currentChart ? "縦軸："+currentChart.y_min+" ～ "+currentChart.y_max+" "+currentChart.unit : "—";
    if(!r){$("analysisStatus").textContent="実行すると結果が表示されます。";draw();return;}
    $("analysisStatus").textContent=r.name;
    for(const [label,value] of r.metrics){
      const item=node("div",undefined,"metric");item.append(node("span",label),node("strong",value));$("metrics").append(item);
    }
    const header=node("tr");
    for(const label of r.headers){const th=node("th",label);th.scope="col";header.append(th);}
    $("tableHead").append(header);
    for(const row of r.rows){const tr=node("tr");for(const v of row)tr.append(node("td",v));$("tableBody").append(tr);}
    draw();
  }
  if(typeof ResizeObserver!=="undefined")new ResizeObserver(()=>{if(currentChart)draw();}).observe(plot);
  else window.addEventListener("resize",draw);
  return {select,run,options,show};
}

  const view=makeDataView();
  const send=m=>parent.postMessage(m,HCJ_OWNER_ORIGIN);
  if(!view){
    send({type:"preview-error",message:"HTMLの入力欄や結果表示に必要なidが見つかりません。元のコードを確認してください。"});return;
  }
  const {select,run,options,show}=view;
  window.addEventListener("message",e=>{
    if(e.source!==parent||e.origin!==HCJ_OWNER_ORIGIN||e.data?.type!=="preview-state")return;
    const {config,result,enabled}=e.data;
    if(config)options(config.names,config.initial_data);
    if(result&&enabled)select.value=result.name;
    select.disabled=run.disabled=!enabled;
    show(result);
  });
  const calculate=()=>{if(!select.disabled)send({type:"preview-calculate",name:select.value});};
  select.onchange=run.onclick=calculate;
  select.disabled=run.disabled=true;
  send({type:"preview-ready"});
})();
}
