import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,setPersistence,browserSessionPersistence,signInWithEmailAndPassword,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import {getFirestore,doc,setDoc,getDocFromServer,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const config={apiKey:'AIzaSyCV3wiXnj0UleJXaqya9wJbzH28aZ73xN4',authDomain:'hcjs-70bc7.firebaseapp.com',projectId:'hcjs-70bc7',storageBucket:'hcjs-70bc7.firebasestorage.app',messagingSenderId:'675786726808',appId:'1:675786726808:web:4a2aeed564d30c4b519fed'};
const teacherUid='HXQdkjGGO7Tb3BccctaY7bNDJmQ2';
const by=id=>document.getElementById(id), form=by('teacherLogin'), panel=by('teacherPanel'), msg=by('authStatus');
let loaded=false, starting=false;
function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('採点機能の読み込み失敗'));document.head.append(s);});}
try{
 const app=initializeApp(config), auth=getAuth(app), db=getFirestore(app);
 await setPersistence(auth,browserSessionPersistence);
 form.addEventListener('submit',async e=>{e.preventDefault();by('loginButton').disabled=true;msg.textContent='認証中…';try{await signInWithEmailAndPassword(auth,by('teacherEmail').value.trim(),by('teacherPassword').value);}catch(e){msg.textContent='ログインできません：'+(e.code||'接続エラー');}finally{by('teacherPassword').value='';by('loginButton').disabled=false;}});
 by('logoutButton').onclick=async()=>{if(!confirm('未保存の採点結果は失われます。ログアウトしますか？'))return;try{await signOut(auth);}catch(e){msg.textContent='ログアウト失敗。再試行してください。';}};
 by('connectionTest').onclick=async()=>{const b=by('connectionTest');b.disabled=true;const result=by('connectionStatus');result.textContent='接続確認中…';let ref,written=false;try{if(auth.currentUser?.uid!==teacherUid)throw Error('権限なし');ref=doc(db,'_hcj_connection_tests',crypto.randomUUID());await setDoc(ref,{uid:teacherUid,createdAt:serverTimestamp()});written=true;const snap=await getDocFromServer(ref);if(!snap.exists()||snap.data().uid!==teacherUid)throw Error('読み取り不一致');await deleteDoc(ref);written=false;result.textContent='成功：書き込み・読み取り・削除を確認しました。';}catch(e){result.textContent='接続テスト失敗：'+(e.code||e.message)+(written?'（テストデータが残っている可能性があります）':'');}finally{b.disabled=false;}};
 onAuthStateChanged(auth,async user=>{if(user?.uid!==teacherUid){panel.hidden=true;form.hidden=false;if(loaded||starting){location.reload();return;}if(user){await signOut(auth);msg.textContent='先生用アカウントではありません。';}else if(msg.textContent==='認証確認中…')msg.textContent='先生用アカウントでログインしてください。';return;}
 if(loaded||starting)return;starting=true;form.hidden=true;msg.textContent='採点機能を準備中…';try{for(const src of ['tests.js?v=18','script.js?v=18.1','ai.js?v=18'])await loadScript(src);if(auth.currentUser?.uid!==teacherUid)return;loaded=true;panel.hidden=false;try{const {initRoster}=await import('./roster.js?v=19.2');if(auth.currentUser?.uid===teacherUid)initRoster(db,()=>auth.currentUser?.uid===teacherUid);}catch(e){by('rosterTab').disabled=true;by('connectionStatus').textContent='名簿機能の読み込み失敗：'+e.message;}msg.textContent='先生としてログイン済み';}catch(e){msg.textContent=e.message+'。ページを再読み込みしてください。';}finally{starting=false;}});
}catch(e){msg.textContent='Firebase初期化失敗：'+(e.code||e.message);}
