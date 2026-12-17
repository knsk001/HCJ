const password = "1234";
const authCode = "583216";
let passed = false;
const $ = id => document.getElementById(id);
function checkPassword() {
  if ($("pw").value === password) {
    passed = true;
    $("second").hidden = false;
    $("sample").textContent = authCode;
    $("first").disabled = true;
    $("pw").disabled = true;
    $("result").textContent = "第1段階成功！";
  } else {
    $("result").textContent = "パスワードが違います。";
  }
}
function checkCode() {
  if (passed && $("otp").value === authCode) {
    $("result").textContent = "認証成功！";
    $("result").style.color = "#15803D";
    $("verify").disabled = true;
    $("otp").disabled = true;
  } else {
    $("result").textContent = "認証コードが違います。";
    $("result").style.color = "#DC2626";
  }
}
function resetAuth() {
  passed = false;
  $("second").hidden = true;
  for (const id of ["pw", "otp", "first", "verify"]) $(id).disabled = false;
  $("pw").value = $("otp").value = "";
  $("result").textContent = "";
  $("result").style.color = "";
}
