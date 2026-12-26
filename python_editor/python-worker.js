// Pyodide v0.27.7 (pinned release): execute Python in a separate worker.
// This source is loaded into an opaque-origin sandbox by app.js.
import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.mjs";

const indexURL = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/";
let py, active = null, activeConfig = null, output = "";
const maxOutput = 2000;
function capture(s) {
  if (output.length < maxOutput) output = (output + String(s).slice(0, maxOutput) + "\n").slice(0, maxOutput);
}
function destroy(x) {
  if (x && typeof x.destroy === "function") x.destroy();
}
function validateConfig(value) {
  const { places, initial_speed } = value;
  if (!Array.isArray(places) || places.length < 1 || places.length > 30) throw Error("placesには1～30件の天体を記述してください。");
  const names = new Set();
  for (const item of places) {
    if (!Array.isArray(item) || item.length !== 2 || typeof item[0] !== "string" || !item[0].trim() || item[0].length > 40 ||
        names.has(item[0]) || typeof item[1] !== "number" || !Number.isFinite(item[1]) || item[1] <= 0 || item[1] > 1000) {
      throw Error("天体名と正の重力加速度を確認してください。");
    }
    names.add(item[0]);
  }
  if (typeof initial_speed !== "number" || !Number.isFinite(initial_speed) || initial_speed < 1 || initial_speed > 5 ||
      Math.abs(initial_speed * 10 - Math.round(initial_speed * 10)) > 1e-7) throw Error("initial_speedは1～5の0.1刻みにしてください。");
  return {places, initial_speed};
}
function compute(namespace, config, name, speed) {
  const selected = config.places.find(item => item[0] === name);
  if (!selected || typeof speed !== "number" || !Number.isFinite(speed) || speed < 1 || speed > 5) throw Error("場所または初速度が不正です。");
  namespace.set("_hcj_v", speed);
  namespace.set("_hcj_g", selected[1]);
  const json = py.runPython(
    "import json as _hcj_json\n_hcj_earth = height(_hcj_v, 9.81)\n_hcj_jump = height(_hcj_v, _hcj_g)\n_hcj_json.dumps([_hcj_earth, _hcj_jump, _hcj_jump / _hcj_earth], allow_nan=False)",
    {globals: namespace}
  );
  const numbers = JSON.parse(json);
  if (!Array.isArray(numbers) || numbers.length !== 3 || !numbers.every(v => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1000000) || numbers[0] <= 0) {
    throw Error("計算結果が表示可能な範囲ではありません。計算式を確認してください。");
  }
  return {name, speed, gravity: selected[1], earth:numbers[0], jump:numbers[1], ratio:numbers[2]};
}
let loading;
async function init() {
  py = await loadPyodide({indexURL,stdout:capture,stderr:capture});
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
        "import json as _hcj_json\n_hcj_json.dumps({'places': list(places.items()), 'initial_speed': initial_speed}, allow_nan=False)",
        {globals:candidate}
      )));
      const name=config.places.find(p=>p[0]==="月")?.[0] || config.places[0][0];
      const result=compute(candidate,config,name,config.initial_speed);
      destroy(active);active=candidate;candidate=null;activeConfig=config;
      self.postMessage({type:"result",id:m.id,config,result,output});
    } else {
      if (!active) throw Error("先にPythonコードを実行してください。");
      self.postMessage({type:"result",id:m.id,result:compute(active,activeConfig,m.name,m.speed),output});
    }
  } catch (ex) {
    self.postMessage({type:"error",id:m.id,message:String(ex.message||ex).slice(0,2500),output});
  } finally { destroy(candidate);busy=false; }
};
