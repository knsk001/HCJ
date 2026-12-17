function check() {
  const ip = document.getElementById("ip").value;
  const mask = document.getElementById("mask").value;
  const router = document.getElementById("router").value;
  const result = document.getElementById("result");
  const valid = s => /^\d{1,3}(\.\d{1,3}){3}$/.test(s)
    && s.split(".").every(n => Number(n) <= 255);
  const binary = s => s.split(".").map(n => Number(n).toString(2).padStart(8, "0")).join(".");
  if (![ip, mask, router].every(valid) || !/^1*0*$/.test(binary(mask).replace(/\./g, ""))) {
    result.textContent = "入力を確認してください。";
    return;
  }
  const network = s => s.split(".").map((n, i) => Number(n) & Number(mask.split(".")[i])).join(".");
  const message = network(ip) === network(router) ? "同一ネットワークです。" : "異なるネットワークです。";
  result.textContent = "IP（2進数）：" + binary(ip) + "\n"
    + "マスク（2進数）：" + binary(mask) + "\n"
    + "ネットワーク：" + network(ip) + "\n" + message;
}
