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
// モデルごとの設定・表示用データへの変換。実際の計算はPython。
function jumpAdapter() {
function validateConfig(value) {
  const { places, initial_place, initial_speed } = value;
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
  if (typeof initial_place !== "string" || !names.has(initial_place)) throw Error("initial_placeにはplacesに登録されている天体名を指定してください。");
  return {places, initial_place, initial_speed};
}
// Python側の計算結果を確認し、表示用の形式にする（ここでは高さを計算しない）。
function resultFor(config, name, speed, numbers) {
  const selected = config.places.find(item => item[0] === name);
  if (!selected || typeof speed !== "number" || !Number.isFinite(speed) || speed < 1 || speed > 5) throw Error("場所または初速度が不正です。");
  if (!Array.isArray(numbers) || numbers.length !== 3 || !numbers.every(v => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1000000) || numbers[0] <= 0) {
    throw Error("計算結果が表示可能な範囲ではありません。計算式を確認してください。");
  }
  return {name, speed, gravity: selected[1], earth:numbers[0], jump:numbers[1], ratio:numbers[2]};
}
// 天体や初速度を画面で変更したら、生徒に見える simulate 関数を呼び出す。
function compute(namespace, config, name, speed) {
  if (!config.places.some(p => p[0] === name) || typeof speed !== "number" || !Number.isFinite(speed) || speed < 1 || speed > 5) throw Error("場所または初速度が不正です。");
  namespace.set("_hcj_place", name);
  namespace.set("_hcj_v", speed);
  const json = py.runPython(
    "import json as _hcj_json\n_hcj_json.dumps(simulate(_hcj_place, _hcj_v), allow_nan=False)",
    {globals: namespace}
  );
  return resultFor(config, name, speed, JSON.parse(json));
}
  function apply(namespace) {
    const config=validateConfig(JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps({'places': list(places.items()), 'initial_place': initial_place, 'initial_speed': initial_speed}, allow_nan=False)",{globals:namespace}
    )));
    // model.py の最終行が実際に計算した値を表示する。
    const values=JSON.parse(py.runPython(
      "_hcj_json.dumps([earth, jump, ratio], allow_nan=False)",{globals:namespace}
    ));
    return {config,result:resultFor(config,config.initial_place,config.initial_speed,values)};
  }
  return {apply,calculate:(namespace,config,m)=>compute(namespace,config,m.name,m.speed)};
}

function diceAdapter() {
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
  function apply(namespace) {
    const config=validateConfig(JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps({'sides': sides, 'initial_trials': initial_trials}, allow_nan=False)",{globals:namespace}
    )));
    // model.py の最終行が実際に計算した値を表示する。
    const values=JSON.parse(py.runPython(
      "_hcj_json.dumps([counts, rates, theory], allow_nan=False)",{globals:namespace}
    ));
    return {config,result:resultFor(config,config.initial_trials,values)};
  }
  return {apply,calculate:(namespace,config,m)=>compute(namespace,config,m.trials)};
}


function birthdayAdapter() {
  const validPeople=n=>Number.isInteger(n)&&n>=1&&n<=100;
  const validTrials=n=>Number.isInteger(n)&&n>=1&&n<=10000;
  const percent=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=100;
  function validateConfig(c){
    if(c.days!==365)throw Error("この教材のdaysは365にしてください。");
    if(!validPeople(c.initial_people))throw Error("initial_peopleは1～100の整数にしてください。");
    if(!validTrials(c.initial_trials))throw Error("initial_trialsは1～10000の整数にしてください。");
    return {days:c.days,initial_people:c.initial_people,initial_trials:c.initial_trials};
  }
  function resultFor(config,people,trials,values){
    if(!validPeople(people)||!validTrials(trials)||!Array.isArray(values)||values.length!==6)throw Error("人数・試行回数・simulateの戻り値を確認してください。");
    const [matched,unmatched,rate,sample,duplicates,probability]=values;
    if(!Number.isInteger(matched)||matched<0||!Number.isInteger(unmatched)||unmatched<0||matched+unmatched!==trials||
       !percent(rate)||Math.abs(rate-matched/trials*100)>1e-7)throw Error("一致あり・なしの回数と割合を確認してください。");
    if(!Array.isArray(sample)||sample.length!==people||!sample.every(n=>Number.isInteger(n)&&n>=1&&n<=config.days)||
       !Array.isArray(duplicates)||duplicates.length>people||!duplicates.every(n=>Number.isInteger(n)&&sample.includes(n)))throw Error("最後のクラスの誕生日番号を確認してください。");
    if(probability!==null&&!percent(probability))throw Error("theoryはNoneまたは0～100の数値を返してください。");
    return {people,trials,matched,unmatched,rate,sample,duplicates,probability};
  }
  function apply(namespace){
    const config=validateConfig(JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps({'days': days, 'initial_people': initial_people, 'initial_trials': initial_trials}, allow_nan=False)",{globals:namespace}
    )));
    // 最初の画面では model.py の最後の呼び出しで計算された値を使う。
    const values=JSON.parse(py.runPython(
      "_hcj_json.dumps([matched, unmatched, rate, sample, duplicates, probability], allow_nan=False)",{globals:namespace}
    ));
    return {config,result:resultFor(config,config.initial_people,config.initial_trials,values)};
  }
  function calculate(namespace,config,m){
    if(!validPeople(m.people)||!validTrials(m.trials))throw Error("人数は1～100、試行回数は1～10000の整数にしてください。");
    namespace.set("_hcj_people",m.people);
    namespace.set("_hcj_n",m.trials);
    const values=JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps(simulate(_hcj_people, _hcj_n), allow_nan=False)",{globals:namespace}
    ));
    return resultFor(config,m.people,m.trials,values);
  }
  return {apply,calculate};
}

function statsAdapter() {
  const minute=n=>Number.isInteger(n)&&n>=0&&n<=300;
  const number=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=300;
  function validateConfig(c){
    if(!Array.isArray(c.datasets)||c.datasets.length<1||c.datasets.length>12)throw Error("datasetsには1～12種類のデータを記述してください。");
    const names=new Set();
    for(const d of c.datasets){
      if(!Array.isArray(d)||d.length!==2||typeof d[0]!=="string"||!d[0].trim()||d[0].length>60||names.has(d[0])||
         !Array.isArray(d[1])||d[1].length<1||d[1].length>50||!d[1].every(minute))throw Error("データ名と通学時間を確認してください。1～50人分、0～300分の整数を入力します。");
      names.add(d[0]);
    }
    if(!names.has(c.initial_data))throw Error("initial_dataには登録済みのデータ名を指定してください。");
    return {datasets:c.datasets,initial_data:c.initial_data};
  }
  function resultFor(c,name,values){
    const selected=c.datasets.find(d=>d[0]===name);
    if(!selected||!Array.isArray(values)||values.length!==5)throw Error("analyzeの戻り値を確認してください。");
    const raw=selected[1],n=raw.length;
    const [average,median,modes,ordered,frequencies]=values;
    if(!number(average)||!number(median)||!Array.isArray(ordered)||ordered.length!==n||!ordered.every(minute)||
       !Array.isArray(modes)||modes.length>n||!modes.every(v=>minute(v)&&ordered.includes(v))||
       !Array.isArray(frequencies)||frequencies.length<1||frequencies.length>n||
       !frequencies.every(f=>Array.isArray(f)&&f.length===2&&minute(f[0])&&ordered.includes(f[0])&&Number.isInteger(f[1])&&f[1]>=1&&f[1]<=n)||
       frequencies.reduce((a,f)=>a+f[1],0)!==n)throw Error("代表値・並べ替え・度数の戻り値を確認してください。");
    return {name,average,median,modes,ordered,frequencies,raw};
  }
  function apply(namespace){
    const config=validateConfig(JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps({'datasets': list(datasets.items()), 'initial_data': initial_data}, allow_nan=False)",{globals:namespace}
    )));
    const values=JSON.parse(py.runPython(
      "_hcj_json.dumps([average, median, modes, ordered, frequencies], allow_nan=False)",{globals:namespace}
    ));
    return {config,result:resultFor(config,config.initial_data,values)};
  }
  function calculate(namespace,config,m){
    if(!config.datasets.some(d=>d[0]===m.name))throw Error("登録済みのデータを選んでください。");
    namespace.set("_hcj_name",m.name);
    const values=JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps(analyze(datasets[_hcj_name]), allow_nan=False)",{globals:namespace}
    ));
    return resultFor(config,m.name,values);
  }
  return {apply,calculate};
}

// 表示形式を共通化したデータ分析教材。すべての分析は生徒のPythonで実行する。
function dataAdapter() {
  const text = (v,max=100)=>typeof v==="string"&&v.length<=max;
  const num = n=>typeof n==="number"&&Number.isFinite(n)&&Math.abs(n)<=1000000000;
  const cell = v=>text(v,160)||num(v);
  function validateConfig(c){
    if(!Array.isArray(c.names)||c.names.length<1||c.names.length>12||
      !c.names.every(n=>text(n,60)&&n.trim())||new Set(c.names).size!==c.names.length||
      !c.names.includes(c.initial_data))throw Error("datasetsのデータ名とinitial_dataを確認してください（1～12種類）。");
    return {names:c.names,initial_data:c.initial_data};
  }
  function resultFor(c,name,r){
    if(!c.names.includes(name)||!r||typeof r!=="object"||
       !Array.isArray(r.metrics)||r.metrics.length<1||r.metrics.length>8||
       !r.metrics.every(a=>Array.isArray(a)&&a.length===2&&text(a[0],60)&&cell(a[1]))||
       !Array.isArray(r.headers)||r.headers.length<1||r.headers.length>8||!r.headers.every(v=>text(v,60))||
       !Array.isArray(r.rows)||r.rows.length>100||!r.rows.every(a=>Array.isArray(a)&&a.length===r.headers.length&&a.every(cell)))throw Error("集計結果のmetrics、headers、rowsを確認してください。");
    const g=r.chart;
    if(!g||!["bar","histogram"].includes(g.kind)||!Array.isArray(g.labels)||g.labels.length<1||g.labels.length>50||
       !g.labels.every(v=>text(v,60))||!Array.isArray(g.values)||g.values.length!==g.labels.length||
       !num(g.y_min)||!num(g.y_max)||g.y_max<=g.y_min||
       !g.values.every(v=>num(v)&&v>=g.y_min&&v<=g.y_max)||!text(g.unit,20))throw Error("グラフの値、縦軸の最小値・最大値を確認してください。");
    return {name,metrics:r.metrics,headers:r.headers,rows:r.rows,chart:{kind:g.kind,labels:g.labels,values:g.values,y_min:g.y_min,y_max:g.y_max,unit:g.unit}};
  }
  function apply(namespace){
    const config=validateConfig(JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps({'names': list(datasets.keys()), 'initial_data': initial_data}, allow_nan=False)",{globals:namespace}
    )));
    const values=JSON.parse(py.runPython("_hcj_json.dumps(result, allow_nan=False)",{globals:namespace}));
    return {config,result:resultFor(config,config.initial_data,values)};
  }
  function calculate(namespace,config,m){
    if(!config.names.includes(m.name))throw Error("登録済みのデータを選んでください。");
    namespace.set("_hcj_name",m.name);
    const values=JSON.parse(py.runPython(
      "import json as _hcj_json\n_hcj_json.dumps(analyze(datasets[_hcj_name]), allow_nan=False)",{globals:namespace}
    ));
    return resultFor(config,m.name,values);
  }
  return {apply,calculate};
}

const adapter=HCJ_KIND==="jump"?jumpAdapter():HCJ_KIND==="dice"?diceAdapter():HCJ_KIND==="birthday"?birthdayAdapter():HCJ_KIND==="stats"?statsAdapter():HCJ_KIND==="data"?dataAdapter():null;
if(!adapter)throw Error("未対応のPythonモデルです。");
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
      const {config,result}=adapter.apply(candidate);
      destroy(active);active=candidate;candidate=null;activeConfig=config;
      self.postMessage({type:"result",id:m.id,config,result,output});
    } else {
      if (!active) throw Error("先にPythonコードを実行してください。");
      self.postMessage({type:"result",id:m.id,result:adapter.calculate(active,activeConfig,m),output});
    }
  } catch (ex) {
    self.postMessage({type:"error",id:m.id,message:String(ex.message||ex).slice(0,2500),output});
  } finally { destroy(candidate);busy=false; }
};
