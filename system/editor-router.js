/* 教材設定に応じて共通の制作室を選択する。 */
(async () => {
  const query=new URLSearchParams(location.search);
  const lesson=query.get("lesson");
  function loadScript(src) {
    return new Promise((resolve,reject)=>{
      const s=document.createElement("script");
      s.src=src;s.onload=resolve;s.onerror=()=>reject(new Error("制作室を読み込めません。"));
      document.head.append(s);
    });
  }
  try {
    const valid=/^\d{2}_ex$/.test(lesson||"");
    let entry=null;
    if(valid){
      const back=document.getElementById("lessonBack");
      if(back)back.href="index.html?lesson="+encodeURIComponent(lesson);
      if(query.get("mode")!=="js"){
        const r=await fetch("lessons.json",{cache:"no-cache"});
        if(!r.ok)throw new Error("教材一覧を読み込めません。");
        const list=await r.json();
        entry=list.find(l=>l.folder===lesson);
      }
    }
    if(entry?.language!=="python"){
      await loadScript("system/editor.js?v=1");
      document.body.hidden=false;return;
    }
    if(!["jump","dice","birthday","stats","data"].includes(entry.python?.kind)||!Number.isInteger(entry.python.storageVersion)){
      throw new Error("このPython教材の設定を確認してください。");
    }
    const r=await fetch("system/python/view.html",{cache:"no-cache"});
    if(!r.ok)throw new Error("Python制作室を読み込めません。");
    const view=new DOMParser().parseFromString(await r.text(),"text/html");
    const css=document.createElement("link");
    css.rel="stylesheet";css.href="system/python/style.css?v=1";
    await new Promise((resolve,reject)=>{
      css.onload=resolve;css.onerror=()=>reject(new Error("表示設定を読み込めません。"));
      document.head.append(css);
    });
    for(const el of document.head.querySelectorAll('link[rel="stylesheet"],style'))if(el!==css)el.remove();
    document.title="HCJ Python制作室 | "+entry.title;
    document.body.replaceChildren(...Array.from(view.body.children));
    const $=id=>document.getElementById(id);
    $("pythonBack").href="index.html?lesson="+encodeURIComponent(lesson);
    $("jsFallback").href="editor.html?lesson="+encodeURIComponent(lesson)+"&mode=js";
    $("pythonTitle").textContent="第"+Number(lesson.slice(0,2))+"回　"+entry.title+"（試作版）";
    $("pythonIntro").textContent=entry.python.intro||"Pythonのコードを変更し、実行結果を比べよう。";
    $("preview").title=entry.title;
    for(const hint of entry.python.hints||[]){
      const li=document.createElement("li");li.textContent=hint;$("pythonHints").append(li);
    }
    window.HCJ_PYTHON_LESSON=entry;
    await loadScript("system/python/app.js?v=4");
    document.body.hidden=false;
  }catch(e){
    const message=document.createElement("p");
    message.textContent=e.message+" 再読み込みしてください。";
    const link=document.createElement("a");
    link.href=/^\d{2}_ex$/.test(lesson||"")?"index.html?lesson="+encodeURIComponent(lesson):"index.html";
    link.textContent="教材に戻る";
    document.body.replaceChildren(message,link);
    document.body.hidden=false;
  }
})();
