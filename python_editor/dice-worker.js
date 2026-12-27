// Pyodide 0.27.7: classic Worker for opaque-origin iframe compatibility.
// Keep all student code isolated from the HCJ origin.
// The pinned 0.27.7 classic script provides self.loadPyodide.

const indexURL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let py, active = null, activeConfig = null, output = "";
const maxOutput = 2000;
function capture(s) {
  if (output.length < maxOutput) output = (output + String(s).slice(0, maxOutput) + "\n").slice(0, maxOutput);
}
function destroy(x) {
  if (x && typeof x.destroy === "function") x.destroy();
}
function validTrial(n){return Number.isInteger(n)&&n>=1&&n<=120000;}
function validateConfig(value) {
  const {sides, initial_trials}=value;
  if(!Number.isInteger(sides)||sides<2||sides>30)throw Error("sidesは2～30の整数にしてください。");
  if(!validTrial(initial_trials))throw Error("initial_trialsは1～120000の整数にしてください。");
  return {sides,initial_trials};
}
// Pythonの集計結果を検証して返す。JavaScriptでは乱数・度数・確率を計算しない。
function resultFor(config,trials,values){
  if(!validTrial(trials)||!Array.isArray(values)||values.length!==3)throw Error("戻り値は度数・相対度数・理論上の確率の3つにしてください。");
  const [counts,rates,theory]=values;
  if(!Array.isArray(counts)||counts.length!==config.sides||!counts.every(c=>Number.isInteger(c)&&c>=0&&c<=trials)||
     counts.reduce((a,b)=>a+b,0)!==trials)throw Error("各目の度数と、合計が試行回数と一致するか確認してください。");
  if(!Array.isArray(rates)||rates.length!==config.sides||!rates.every(r=>typeof r==="number"&&Number.isFinite(r)&&r>=0&&r<=100)||
     typeof theory!=="number"||!Number.isFinite(theory)||theory<0||theory>100)throw Error("相対度数・理論値は0～100の数値で返してください。");
  return {sides:config.sides,trials,counts,rates,theory};
}
function compute(namespace,config,trials){
  if(!validTrial(trials))throw Error("試行回数は1～120000の整数にしてください。");
  namespace.set("_hcj_n",trials);
  const json=py.runPython(
    "import json as _hcj_json\n_hcj_json.dumps(simulate(_hcj_n, sides), allow_nan=False)",
    {globals:namespace}
  );
  return resultFor(config,trials,JSON.parse(json));
}
let loading;
async function init() {
  self.postMessage({type:"progress",message:"Pythonの実行環境を読み込んでいます…"});
  try {
    importScripts(indexURL+"pyodide.js");
  } catch (e) {
    throw Error("Pyodideの読み込み失敗（"+String(e.message||e).slice(0,350)+"）。通信環境を確認してください。");
  }
  if (typeof self.loadPyodide!=="function") throw Error("Python実行環境の初期化関数が見つかりません。");
  self.postMessage({type:"progress",message:"Pythonを起動しています。初回は時間がかかります…"});
  py = await self.loadPyodide({indexURL,stdout:capture,stderr:capture});
  self.postMessage({type:"ready"});
}
loading = init().catch(e => {
  self.postMessage({type:"fatal",message:"Pythonの起動に失敗しました：" + String(e.message || e).slice(0,500)});
  throw e;
});
// Avoid an unhandled rejection if the initial download fails before a job arrives.
loading.catch(()=>{});
let busy=false;
self.onmessage = async e => {
  const m=e.data;
  if (!m || busy || !Number.isInteger(m.id) || !["apply","calculate"].includes(m.type)) return;
  busy=true; output="";
  let candidate=null;
  try {
    await loading;
    if (m.type === "apply") {
      if (typeof m.code !== "string" || m.code.length > 16000) throw Error("コードが長すぎます。");
      const dict=py.globals.get("dict");
      try { candidate=dict(); } finally {destroy(dict);}
      destroy(py.runPython(m.code,{globals:candidate}));
      const config=validateConfig(JSON.parse(py.runPython(
        "import json as _hcj_json\n_hcj_json.dumps({'sides': sides, 'initial_trials': initial_trials}, allow_nan=False)",
        {globals:candidate}
      )));
      // model.py の最後の呼び出し結果を使って、初期の画面を表示する。
      const values=JSON.parse(py.runPython(
        "_hcj_json.dumps([counts, rates, theory], allow_nan=False)",
        {globals:candidate}
      ));
      const result=resultFor(config,config.initial_trials,values);
      destroy(active);active=candidate;candidate=null;activeConfig=config;
      self.postMessage({type:"result",id:m.id,config,result,output});
    } else {
      if (!active) throw Error("先にPythonコードを実行してください。");
      self.postMessage({type:"result",id:m.id,result:compute(active,activeConfig,m.trials),output});
    }
  } catch (ex) {
    self.postMessage({type:"error",id:m.id,message:String(ex.message||ex).slice(0,2500),output});
  } finally { destroy(candidate);busy=false; }
};
