// 完成見本・従来のJavaScript版
const datasets = {
  "A：ばらつきが小さい": [18, 19, 20, 21, 22],
  "B：ばらつきが大きい": [0, 10, 20, 30, 40]
};
const initialData = "A：ばらつきが小さい";
const round = n => Math.round(n*100)/100;
function analyze(data) {
  if(!data.length||data.length>50||!data.every(v=>Number.isInteger(v)&&v>=0&&v<=50))throw Error("学習時間は0～50分の整数、50件まで");
  const average = data.reduce((s,x)=>s+x,0)/data.length;
  const spread = Math.max(...data)-Math.min(...data);
  let total=0;
  const labels=[], rows=[];
  data.forEach((value,i)=>{
    const diff=value-average, label=(i+1)+"日目";
    total+=diff**2; labels.push(label);
    rows.push([label,value,round(diff),round(diff**2)]);
  });
  const variance=total/data.length, sd=Math.sqrt(variance);
  return {metrics:[["平均値",round(average)],["範囲",spread],
    ["分散",round(variance)],["標準偏差",round(sd)]],
    headers:["日","時間(分)","平均との差","差の2乗"],rows,
    chart:{kind:"bar",labels,values:data,y_min:0,y_max:50,unit:"分"}};
}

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

// 完成見本・JS制作室：同じ条件で実際にJavaScriptで計算する。
const view=makeDataView();
if(view){
  view.options(Object.keys(datasets),initialData);
  function show(){
    try {view.show({name:view.select.value,...analyze(datasets[view.select.value])});}
    catch(e){view.show(null);document.getElementById("analysisStatus").textContent="入力を確認してください："+e.message;}
  }
  view.select.onchange=view.run.onclick=show;
  show();
}
