// 天体名と重力加速度（m/s²）
const places = [
  ["地球", 9.81],
  ["月", 1.62],
  ["火星", 3.71],
  ["水星", 3.70],
  ["金星", 8.87],
  ["木星", 24.79]
];

// 最初に表示する初速度（m/s）
const initialSpeed = 3;
const earthGravity = 9.81;
const place = document.getElementById("place");
const speed = document.getElementById("speed");

// 天体の選択肢を作る
for (const [name, gravity] of places) {
  const option = document.createElement("option");
  option.textContent = name;
  option.value = gravity;
  place.append(option);
}
place.selectedIndex = 1; // 最初は月を選ぶ
speed.value = initialSpeed;

// ジャンプの高さを求める
function height(v, g) {
  return v * v / (2 * g);
}

function show() {
  const v = Number(speed.value);
  const g = Number(place.value);
  const name = place.options[place.selectedIndex].textContent;
  const earth = height(v, earthGravity);
  const jump = height(v, g);
  // 地球と選択した天体で同じ目盛りを使う
  const max = Math.max(1, Math.ceil(Math.max(earth, jump)));

  document.getElementById("gravity").textContent = g.toFixed(2);
  document.getElementById("speedValue").textContent = v.toFixed(1);
  document.getElementById("placeName").textContent = name;
  document.getElementById("earthHeight").textContent = earth.toFixed(2) + " m";
  document.getElementById("jumpHeight").textContent = jump.toFixed(2) + " m";
  document.getElementById("ratio").textContent = (jump / earth).toFixed(2);
  document.getElementById("earthBar").style.width = earth / max * 100 + "%";
  document.getElementById("jumpBar").style.width = jump / max * 100 + "%";
  document.getElementById("scale").textContent = max + " m";
}

place.onchange = show;
speed.oninput = show;
show();
