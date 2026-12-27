// 完成見本・予備のJavaScript版
const datasets = {
  "A：通常のデータ": [20, 10, 30, 15, 25, 20, 35, 15, 20, 25],
  "B：長い通学時間を含む": [20, 10, 30, 15, 25, 20, 120, 15, 20, 25]
};
const initialData = "A：通常のデータ";
const $ = id => document.getElementById(id);
const select = $("dataset");

function analyze(data) {
  const ordered = [...data].sort((a,b) => a-b);
  const n = ordered.length;
  const average = ordered.reduce((a,b) => a+b,0) / n;
  const median = n%2 ? ordered[Math.floor(n/2)] : (ordered[n/2-1]+ordered[n/2])/2;
  const counts = new Map();
  for (const value of ordered) counts.set(value,(counts.get(value)||0)+1);
  const highest = Math.max(...counts.values());
  const modes = [...counts].filter(([,c])=>c===highest && highest>1).map(([value])=>value);
  return {average,median,modes,ordered,frequencies:[...counts]};
}
function showValues(id,values,markMiddle=false) {
  const n=values.length;
  $(id).replaceChildren();
  values.forEach((v,i)=>{
    const span=document.createElement("span");
    span.textContent=v;
    if(markMiddle && (i===Math.floor((n-1)/2)||i===Math.floor(n/2)))span.className="middle";
    $(id).append(span);
  });
}
function show() {
  const data=datasets[select.value];
  if(!data || !data.length)return;
  const r=analyze(data);
  $("average").textContent=r.average.toFixed(1)+"分";
  $("median").textContent=r.median.toFixed(1)+"分";
  $("modes").textContent=r.modes.length?r.modes.join("・")+"分":"なし";
  $("count").textContent=data.length;
  $("scale").textContent=data.length;
  showValues("raw",data);
  showValues("ordered",r.ordered,true);
  $("frequencies").replaceChildren();
  for(const [value,count] of r.frequencies){
    const row=document.createElement("div");
    row.className="frequency-row";
    const label=document.createElement("span"),track=document.createElement("div"),bar=document.createElement("div"),num=document.createElement("span");
    label.textContent=value+"分";
    track.className="track";bar.className="bar";
    bar.style.width=count/data.length*100+"%";track.append(bar);
    num.textContent=count+"人";num.className="num";
    row.append(label,track,num);$("frequencies").append(row);
  }
}
select.replaceChildren();
for(const name of Object.keys(datasets)){
  const option=document.createElement("option");
  option.value=option.textContent=name;select.append(option);
}
select.value=initialData;
$("analyze").onclick=show;
select.onchange=show;
show();
