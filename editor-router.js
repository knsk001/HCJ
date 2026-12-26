/* 教材の設定に合わせて、制作室を自動選択する。 */
(async () => {
  const query = new URLSearchParams(location.search);
  function loadScript(src) {
    return new Promise((resolve,reject)=>{
      const s=document.createElement("script");
      s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error("制作室を読み込めません。"));
      document.head.append(s);
    });
  }
  try {
    const lesson = query.get("lesson");
    // Existing JS lessons and explicitly requested JS fallback remain unchanged.
    let python = false;
    if (query.get("mode") !== "js" && /^\d{2}_ex$/.test(lesson || "")) {
      const r = await fetch("lessons.json",{cache:"no-cache"});
      if (!r.ok) throw new Error("教材一覧を読み込めません。");
      const list=await r.json();
      python = list.some(l=>l.folder===lesson && l.language==="python");
    }
    if (!python) { await loadScript("editor.js?v=15"); document.body.hidden=false; return; }
    // 教材ごとの表示テンプレート、共通の制作室を使用する。
    const views={"06_ex":"view.html","07_ex":"dice-view.html"};
    if(!Object.hasOwn(views,lesson))throw new Error("このPython教材にはまだ対応していません。");
    const r=await fetch("python_editor/"+views[lesson],{cache:"no-cache"});
    if(!r.ok)throw new Error("Python制作室を読み込めません。");
    const view=new DOMParser().parseFromString(await r.text(),"text/html");
    const css=document.createElement("link");
    css.rel="stylesheet";css.href="python_editor/style.css?v=1";
    await new Promise((resolve,reject)=>{
      css.onload=resolve;css.onerror=()=>reject(new Error("表示設定を読み込めません。"));
      document.head.append(css);
    });
    for(const el of document.head.querySelectorAll('link[rel="stylesheet"],style'))if(el!==css)el.remove();
    document.title=view.title;
    document.body.replaceChildren(...Array.from(view.body.children));
    await loadScript("python_editor/app.js?v=4");
    document.body.hidden=false;
  }catch(e){
    const message=document.createElement("p");
    message.textContent=e.message+" 再読み込みしてください。";
    const link=document.createElement("a");
    link.href="index.html";link.textContent="教材一覧に戻る";
    document.body.replaceChildren(message,link);
    document.body.hidden=false;
  }
})();
