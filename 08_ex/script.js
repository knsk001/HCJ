// 誕生日の候補の日数と、最初に選ぶ試行回数
const days = 365;
const initialTrials = 100;
const peopleInput = document.getElementById("people");
const trialsInput = document.getElementById("trials");
trialsInput.value = initialTrials;

// 1試行：架空のクラスを1つ作る
function createClass(people) {
  const birthdays = [];
  for (let i = 0; i < people; i++) {
    const birthday = Math.floor(Math.random() * days) + 1;
    birthdays.push(birthday);
  }
  return birthdays;
}

// Setは重複した値を1つにまとめる。個数が減れば一致あり。
function hasMatch(birthdays) {
  return new Set(birthdays).size < birthdays.length;
}

// クラスを何度も作り、一致があるクラスの回数を数える
function simulate() {
  const people = Number(peopleInput.value);
  const trials = Number(trialsInput.value);
  let matched = 0;
  let sample = [];
  for (let i = 0; i < trials; i++) {
    sample = createClass(people);
    if (hasMatch(sample)) {
      matched++;
    }
  }
  show(people, trials, matched, sample);

  // 発展課題：ここで理論上の確率を計算して表示する。
}

// 実験の集計と、最後の1クラスの例を表示する
function show(people, trials, matched, sample) {
  const rate = trials > 0 ? matched / trials * 100 : 0;
  document.getElementById("summary").textContent =
    trials > 0 ? people + "人 × " + trials + "回" : "条件を選んで実行してください。";
  document.getElementById("total").textContent = trials;
  document.getElementById("matched").textContent = matched;
  document.getElementById("unmatched").textContent = trials - matched;
  document.getElementById("rate").textContent = trials > 0 ? rate.toFixed(2) + "%" : "—";
  document.getElementById("matchBar").style.width = rate + "%";
  document.getElementById("noMatchBar").style.width = (trials > 0 ? 100 - rate : 0) + "%";
  document.getElementById("theory").textContent = "";

  let cards = "";
  for (const birthday of sample) {
    // 同じ番号が2回以上現れたら★を付ける
    const duplicate = sample.indexOf(birthday) !== sample.lastIndexOf(birthday);
    cards += duplicate
      ? '<span class="duplicate">' + birthday + '★</span>'
      : '<span>' + birthday + '</span>';
  }
  document.getElementById("sample").innerHTML = cards;
  document.getElementById("sampleStatus").textContent = trials === 0
    ? "まだ実験していません。"
    : hasMatch(sample) ? "一致あり（★）" : "一致なし";
}

function reset() {
  show(0, 0, 0, []);
}
document.getElementById("run").onclick = simulate;
document.getElementById("reset").onclick = reset;
reset();
