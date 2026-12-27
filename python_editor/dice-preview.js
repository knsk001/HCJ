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
