function check() {
  const total = document.querySelectorAll('input[type="checkbox"]').length;
  const count = document.querySelectorAll('input:checked').length;
  let message = count + ' / ' + total + ' 項目確認済み。';
  if (count === total) {
    message += ' 投稿内容をもう一度見直そう。';
  } else {
    message += ' 未確認の項目があります。';
  }
  document.getElementById('result').textContent = message;
}
