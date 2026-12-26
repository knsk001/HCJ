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
