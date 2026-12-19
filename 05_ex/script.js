const original = document.getElementById("original");
const output = document.getElementById("output");
const ctx = original.getContext("2d");
const out = output.getContext("2d");
const gradient = ctx.createLinearGradient(0, 0, 128, 128);
gradient.addColorStop(0, "#FF3300");
gradient.addColorStop(0.5, "#33CC66");
gradient.addColorStop(1, "#0033FF");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 128, 128);
function convert() {
  const size = Number(document.getElementById("size").value);
  const levels = Number(document.getElementById("levels").value);
  output.width = output.height = size;
  out.drawImage(original, 0, 0, size, size);
  const image = out.getImageData(0, 0, size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      image.data[i+c] = Math.round(Math.round(image.data[i+c] * (levels-1) / 255) * 255 / (levels-1));
    }
  }
  out.putImageData(image, 0, 0);
  const bits = size * size * 3 * Math.log2(levels);
  document.getElementById("result").textContent = "情報量：" + bits + " bit";
}
document.getElementById("convert").onclick = convert;
document.getElementById("photo").onchange = function () {
  const file = this.files[0];
  if (!file || file.size > 10000000) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => { ctx.fillStyle = "#FFFFFF"; ctx.fillRect(0,0,128,128); const scale = Math.min(128/img.width,128/img.height); ctx.drawImage(img,(128-img.width*scale)/2,(128-img.height*scale)/2,img.width*scale,img.height*scale); convert(); };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
};
convert();
