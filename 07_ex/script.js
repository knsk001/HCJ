// サイコロの面の数と最初の試行回数
const sides = 6;
const initialTrials = 60;
const trials = document.getElementById("trials");
trials.value = initialTrials;

// サイコロを振って、各目の度数を数える
function simulate() {
  const n = Number(trials.value);
  const counts = Array(sides).fill(0);
  for (let i = 0; i < n; i++) {
    // 乱数から1～sidesの整数を作る
    const dice = Math.floor(Math.random() * sides) + 1;
    counts[dice - 1]++;
  }
  show(counts, n);
}

// 度数・相対度数・棒グラフを表示する
function show(counts, n) {
  const theory = 100 / sides;
  const rates = counts.map(count => n > 0 ? count / n * 100 : 0);
  // 全ての棒で同じ目盛りを使う（通常は0～40%）。
  const scale = Math.max(40, Math.ceil(Math.max(theory, ...rates) / 10) * 10);

  document.getElementById("total").textContent = n;
  document.getElementById("faceCount").textContent = sides;
  document.getElementById("theory").textContent = theory.toFixed(2);
  document.getElementById("scale").textContent = scale;

  let rows = "";
  for (let i = 0; i < sides; i++) {
    const rate = rates[i];
    rows += `<tr>
      <th scope="row">${i + 1}</th>
      <td>${counts[i]}</td>
      <td>${n > 0 ? rate.toFixed(2) + "%" : "—"}</td>
      <td><div class="track" aria-hidden="true">
        <div class="bar" style="width:${rate / scale * 100}%"></div>
        <div class="reference" style="left:${theory / scale * 100}%"></div>
      </div></td>
    </tr>`;
  }
  document.getElementById("results").innerHTML = rows;
}

// リセットすると結果だけを消す
function reset() {
  show(Array(sides).fill(0), 0);
}

document.getElementById("roll").onclick = simulate;
document.getElementById("reset").onclick = reset;
reset();
