'use strict';
const $id=id=>document.getElementById(id),send=(type,data)=>window.ganadiSend(type,data);
const names=['할 일','달력','브리핑','메모','뽀모도로'];
// 손가락으로 쓰는 기기(휴대폰)에서는 입력칸을 직접 눌렀을 때만 키보드가 뜨도록, 알아서 입력칸을 잡지 않는다
const touchDevice=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches;
const autoFocus=box=>{if(!touchDevice)box.focus()};
let state={todos:[],marks:{},notes:[],noteId:'',due:0,draftMinutes:0},active=0;
function save(){send('save',state);queueSync()}
function restore(data){Object.assign(state,data);initNotes();renderTodos();drawMonth();state.due=0;state.draftMinutes=0;initPomo();syncStart()}
function showTab(i){active=i;document.querySelectorAll('section').forEach((el,n)=>el.hidden=n!==i);$id('titleText').textContent=names[i];if(i===0)autoFocus($id('todo'));if(i===3)autoFocus($id('memo'));if(typeof markTab==='function')markTab(i);if(i===2)loadBriefing();if(i===4&&typeof drawPomo==='function')drawPomo()}
// 가나디를 클릭해 나오는 메뉴(exe 안의 글자와 순서도 탭과 같게 고쳐 둠)의 번호가 그대로 탭 번호다.
function openTool(n){showTab(n>=0&&n<5?n:0)}
function renderTodos(){let list=$id('list');list.replaceChildren();state.todos.forEach((item,i)=>{let li=document.createElement('li'),box=document.createElement('input'),label=document.createElement('label'),del=document.createElement('button');li.classList.toggle('done',item.done);box.type='checkbox';box.id='task'+i;box.checked=item.done;label.htmlFor=box.id;label.textContent=item.text;del.textContent='×';del.setAttribute('aria-label',item.text+' 삭제');box.onchange=()=>{item.done=box.checked;save();renderTodos()};del.onclick=()=>{state.todos.splice(i,1);save();renderTodos()};li.append(box,label,del);list.append(li)});$id('count').textContent=state.todos.length?'완료 '+state.todos.filter(t=>t.done).length+' / '+state.todos.length:'아직 등록한 할 일이 없어요.'}
$id('add').onsubmit=e=>{e.preventDefault();let text=$id('todo').value.trim();if(!text)return;state.todos.push({id:newId(),text,done:false});$id('todo').value='';save();renderTodos()};
const pad=x=>String(x).padStart(2,'0'),dateKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
let selected=new Date(),page=new Date(selected.getFullYear(),selected.getMonth(),1);
document.querySelector('.week').innerHTML=[...'일월화수목금토'].map(s=>'<span>'+s+'</span>').join('');
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ko',{granularity:'grapheme'}):null;
function shortName(value){
 const text=value.normalize('NFC');
 const letters=segmenter?Array.from(segmenter.segment(text),part=>part.segment):Array.from(text);
 return letters.slice(0,5).join('');
}
const nameField=$id('eventName');
function limitName(){const next=shortName(nameField.value);if(next!==nameField.value)nameField.value=next}
nameField.oninput=e=>{if(!e.isComposing)limitName()};
nameField.oncompositionend=limitName;
function drawMonth(){
 const y=page.getFullYear(),m=page.getMonth(),grid=document.querySelector('.grid');
 $id('month').textContent=y+'년 '+(m+1)+'월';
 grid.replaceChildren();
 for(let i=0;i<page.getDay();i++)grid.append(document.createElement('i'));
 for(let n=1;n<=new Date(y,m+1,0).getDate();n++){
  const d=new Date(y,m,n),k=dateKey(d),el=document.createElement('button');
  const number=document.createElement('span'),name=document.createElement('span');
  number.className='day-number';number.textContent=n;
  name.className='day-name';name.textContent=shortName(state.marks[k]||'');
  el.append(number,name);el.classList.toggle('mark',k in state.marks);
  el.classList.toggle('sel',k===dateKey(selected));el.classList.toggle('today',k===dateKey(new Date()));
  el.title=state.marks[k]||k;el.setAttribute('aria-label',k+(k in state.marks?' '+(state.marks[k]||'기념일'):''));
  el.onclick=()=>{selected=d;drawMonth()};grid.append(el);
 }
 const k=dateKey(selected);
 $id('chosen').textContent=k;nameField.value=shortName(state.marks[k]||'');$id('unmark').hidden=!(k in state.marks);
}
function changeMonth(delta){page=new Date(page.getFullYear(),page.getMonth()+delta,1);selected=page;drawMonth()}
$id('prev').onclick=()=>changeMonth(-1);$id('next').onclick=()=>changeMonth(1);$id('mark').onclick=()=>{state.marks[dateKey(selected)]=shortName(nameField.value.trim());save();drawMonth()};$id('unmark').onclick=()=>{delete state.marks[dateKey(selected)];save();drawMonth()};
showTab(0);send('toolsReady');


/* ---- 탭 줄과 브리핑 탭 (연구 브리핑 봇이 assets/briefing.js 를 매일 새로 쓴다) ---- */
['할 일','달력','브리핑','메모','뽀모도로'].forEach((t,n)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>showTab(n);$id('tabs').append(b)});
markTab(active);
function markTab(i){document.querySelectorAll('#tabs button').forEach((b,n)=>b.classList.toggle('main',n===i))}
let briefDays=[],briefIndex=0;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
function loadBriefing(){
 const old=$id('briefData');if(old)old.remove();
 const s=el('script');s.id='briefData';s.src='briefing.js?t='+Date.now();
 s.onload=()=>{briefDays=(window.BRIEFING_DATA||{}).days||[];briefIndex=0;drawBriefing()};
 s.onerror=()=>{briefDays=[];drawBriefing()};
 document.head.append(s);
}
function drawBriefing(){
 const body=$id('briefBody'),day=briefDays[briefIndex];body.replaceChildren();
 $id('briefPrev').disabled=briefIndex>=briefDays.length-1;$id('briefNext').disabled=briefIndex<=0;
 if(!day){$id('briefDate').textContent='';body.append(el('p','hint','아직 브리핑이 없어요. 매일 오전 7시에 도착해요.'));return}
 $id('briefDate').textContent=day.label;
 body.append(el('p','brief-head',day.headline));
 for(const sec of day.sections){
  const h=el('h2','',sec.label);h.append(el('small','',sec.items.length+'건'));body.append(h);
  const ul=el('ul');
  for(const it of sec.items){
   const li=el('li');
   if(it.pick)li.append(el('span','pick','추천'));
   const a=el('a','',it.title_ko||it.title);
   if(/^https?:\/\//.test(it.link)){a.href=it.link;a.target='_blank';a.rel='noopener'}
   li.append(a);
   if(it.title_ko&&it.title&&it.title_ko!==it.title)li.append(el('span','orig',it.title));
   const meta=[it.source,it.authors,it.date].filter(Boolean).join(' · ');
   if(meta)li.append(el('span','meta',meta));
   if(it.summary)li.append(el('p','sum',it.summary));
   if(it.why)li.append(el('p','why',it.why));
   ul.append(li);
  }
  body.append(ul);
 }
 window.scrollTo(0,0);
}
$id('briefPrev').onclick=()=>{if(briefIndex<briefDays.length-1){briefIndex++;drawBriefing()}};
$id('briefNext').onclick=()=>{if(briefIndex>0){briefIndex--;drawBriefing()}};

/* ---- 뽀모도로: 집중과 휴식을 번갈아 잰다. 네 번 집중하면 긴 휴식(휴식의 3배) ---- */
const POMO={focus:25,rest:5,phase:'focus',running:false,endsAt:0,left:25*60,round:0,done:0,day:''};
const phaseName={focus:'집중 시간',rest:'쉬는 시간',long:'긴 휴식'};
let audio=null;
function initPomo(){
 state.pomo=Object.assign({},POMO,state.pomo||{});
 const today=dateKey(new Date());
 if(state.pomo.day!==today){state.pomo.day=today;state.pomo.done=0}
 drawPomo();
}
function phaseSeconds(p){const m=state.pomo;return (p==='focus'?m.focus:p==='rest'?m.rest:m.rest*3)*60}
function pomoLeft(){const m=state.pomo;return m.running?Math.max(0,Math.ceil((m.endsAt-Date.now())/1000)):m.left}
function beep(times){
 if(!audio)return;
 for(let i=0;i<times;i++){
  const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*0.35;
  o.frequency.value=880;g.gain.setValueAtTime(0.25,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.28);
  o.connect(g).connect(audio.destination);o.start(t);o.stop(t+0.3);
 }
}
function nextPhase(counted,keepRunning){
 const m=state.pomo;
 if(m.phase==='focus'){if(counted){m.done++;m.round++}m.phase=counted&&m.round%4===0?'long':'rest'}
 else m.phase='focus';
 m.left=phaseSeconds(m.phase);m.running=keepRunning;m.endsAt=Date.now()+m.left*1000;
 save();drawPomo();
}
function tickPomo(){
 const m=state.pomo;if(!m)return;
 if(m.running&&pomoLeft()<=0){
  // 창이 한동안 멈춰 있었다면(절전 등) 다음 단계를 자동으로 이어 가지 않고 멈춰 둔다
  const late=Date.now()-m.endsAt>60000;
  beep(m.phase==='focus'?3:1);nextPhase(true,!late);
 }else if(active===4)drawPomo();
}
function drawPomo(){
 const m=state.pomo;if(!m)return;
 const left=pomoLeft(),full=phaseSeconds(m.phase);
 $id('pomoClock').textContent=pad(Math.floor(left/60))+':'+pad(left%60);
 $id('pomoPhase').textContent=phaseName[m.phase]+(m.phase==='focus'?' · '+(m.round%4+1)+'번째':'');
 $id('pomoStart').textContent=m.running?'일시정지':left<full?'계속':'시작';
 $id('pomoCount').textContent='오늘 끝낸 뽀모도로 '+m.done+'개';
 document.querySelectorAll('#pomoPresets button').forEach(b=>b.classList.toggle('main',b.dataset.pomo===m.focus+','+m.rest));
}
$id('pomoStart').onclick=()=>{
 const m=state.pomo;
 if(!audio){try{audio=new AudioContext()}catch(e){}}
 if(m.running){m.left=pomoLeft();m.running=false}else{m.endsAt=Date.now()+m.left*1000;m.running=true}
 save();drawPomo();
};
$id('pomoSkip').onclick=()=>nextPhase(false,state.pomo.running);
$id('pomoReset').onclick=()=>{const m=state.pomo;m.phase='focus';m.round=0;m.running=false;m.left=phaseSeconds('focus');save();drawPomo()};
document.querySelectorAll('#pomoPresets button').forEach(b=>b.onclick=()=>{
 const m=state.pomo,[f,r]=b.dataset.pomo.split(',').map(Number);
 m.focus=f;m.rest=r;if(!m.running)m.left=phaseSeconds(m.phase);
 save();drawPomo();
});
initPomo();setInterval(tickPomo,500);


/* ---- 기기 동기화: 할 일·달력·메모를 내 GitHub 비공개 저장소의 workspace.json 한 파일에 두고 PC 와 휴대폰이 함께 쓴다 (메모는 여러 장) ----
   연결 정보(저장소 이름, 토큰)와 마지막으로 맞춘 내용(base)은 state.sync 에 들어 이 기기에만 저장되고, 저장소에는 올라가지 않는다.
   뽀모도로는 기기마다 따로 돈다. */
const SYNC_API='https://api.github.com/repos/',SYNC_FILE='workspace.json',SYNC_NOTE='\n\n── 다른 기기에서 쓴 내용 ──\n';
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
let syncBusy=false,syncAgain=false,syncTimer=0,syncError='';
function ensureIds(){let changed=false;state.todos.forEach(t=>{if(!t.id){t.id=newId();changed=true}});return changed}
// 저장소에서 읽은 것이든 이 기기 것이든, 같이 쓰는 세 가지만 정해진 모양으로 추린다
function cleanData(d){
 d=d&&typeof d==='object'?d:{};
 const todos=(Array.isArray(d.todos)?d.todos:[]).filter(t=>t&&typeof t.text==='string'&&t.text).slice(0,2000).map(t=>({id:String(t.id||newId()),text:t.text.slice(0,300),done:!!t.done}));
 const marks={},src=d.marks&&typeof d.marks==='object'?d.marks:{};
 Object.keys(src).filter(k=>/^\d{4}-\d\d-\d\d$/.test(k)).sort().forEach(k=>{marks[k]=String(src[k]||'')});
 // 예전에는 메모가 한 덩이(memo)였다. 그 자료는 id 가 'memo' 인 메모 한 장으로 본다
 const raw=Array.isArray(d.notes)?d.notes:typeof d.memo==='string'&&d.memo?[{id:'memo',title:'',text:d.memo}]:[];
 const notes=raw.filter(n=>n&&typeof n==='object').slice(0,300).map(n=>({id:String(n.id||newId()),title:String(n.title||'').slice(0,40),text:typeof n.text==='string'?n.text:''}));
 return {todos,marks,notes};
}
// L: 이 기기, R: 저장소, B: 지난번에 맞춘 내용. 양쪽에서 따로 고친 것을 둘 다 살린다(같은 것을 둘 다 고쳤으면 이 기기 쪽).
function mergeData(L,R,B){
 B=B||{todos:[],marks:{},notes:[]};
 const inB=new Map(B.todos.map(t=>[t.id,t])),inR=new Map(R.todos.map(t=>[t.id,t])),mine=L.todos.map(t=>({...t}));
 // 처음 맞출 때 양쪽에 같은 글의 할 일이 있으면 하나로 본다
 for(const t of mine){
  if(inR.has(t.id)||inB.has(t.id))continue;
  const twin=R.todos.find(r=>r.text===t.text&&!inB.has(r.id)&&!mine.some(x=>x.id===r.id));
  if(twin)t.id=twin.id;
 }
 const inL=new Map(mine.map(t=>[t.id,t])),todos=[];
 for(const r of R.todos){
  const l=inL.get(r.id),b=inB.get(r.id);
  if(l)todos.push({id:r.id,text:l.text,done:b?(l.done===b.done?r.done:l.done):(l.done||r.done)});
  else if(!b)todos.push({...r});          // 다른 기기에서 새로 넣은 것 (b 가 있으면 이 기기에서 지운 것)
 }
 for(const l of mine)if(!inR.has(l.id)&&!inB.has(l.id))todos.push(l);   // 이 기기에서 새로 넣은 것
 const marks={};
 for(const k of [...new Set([...Object.keys(L.marks),...Object.keys(R.marks)])].sort()){
  const l=L.marks[k],v=l===B.marks[k]?R.marks[k]:l;
  if(v!==undefined)marks[k]=v;
 }
 // 메모: 장마다 제목과 본문을 따로 합친다. 본문을 양쪽에서 고쳤으면 둘을 이어 붙인다.
 // 한쪽에서 지웠어도 다른 쪽에서 그 뒤에 고친 메모는 지우지 않고 남긴다.
 const nB=new Map(B.notes.map(n=>[n.id,n])),nR=new Map(R.notes.map(n=>[n.id,n])),nL=new Map(L.notes.map(n=>[n.id,n])),notes=[];
 const mix=(l,r,b,join)=>l===b?r:(r===b||r===l)?l:join?l+SYNC_NOTE+r:l;
 for(const r of R.notes){
  const l=nL.get(r.id),b=nB.get(r.id);
  if(l)notes.push({id:r.id,title:mix(l.title,r.title,b?b.title:'',false),text:mix(l.text,r.text,b?b.text:'',true)});
  else if(!b||!same(r,b))notes.push({...r});
 }
 for(const l of L.notes)if(!nR.has(l.id)&&(!nB.has(l.id)||!same(l,nB.get(l.id))))notes.push({...l});
 // 순서: 이 기기에서 탭을 옮겼으면 이 기기 순서를, 아니면 저장소 순서를 따른다 (새로 생긴 장은 뒤에 붙는다)
 const lIds=L.notes.map(n=>n.id),at=new Map(lIds.map((id,i)=>[id,i])),rank=n=>at.has(n.id)?at.get(n.id):1e9;
 if(!same(lIds.filter(id=>nB.has(id)),B.notes.map(n=>n.id).filter(id=>nL.has(id))))notes.sort((a,b)=>rank(a)-rank(b));
 return {todos,marks,notes};
}
const b64=s=>{const u=new TextEncoder().encode(s);let x='';for(let i=0;i<u.length;i+=8192)x+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(x)};
const unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),ch=>ch.charCodeAt(0)));
async function syncCall(c,method,body){
 let r;
 try{r=await fetch(SYNC_API+c.repo+'/contents/'+SYNC_FILE,{method,cache:'no-store',headers:{Authorization:'Bearer '+c.token,Accept:'application/vnd.github+json'},body:body?JSON.stringify(body):undefined})}
 catch(e){throw new Error('인터넷에 연결되지 않았어요')}
 if(r.status===401)throw new Error('토큰이 맞지 않거나 기한이 지났어요');
 if(r.status===403)throw new Error('토큰에 이 저장소를 쓸 권한이 없어요');
 return r;
}
async function syncRead(c){
 const r=await syncCall(c,'GET');
 if(r.status===404)return {data:null,sha:null};
 if(!r.ok)throw new Error('저장소를 읽지 못했어요 ('+r.status+')');
 const j=await r.json();
 try{return {data:cleanData(JSON.parse(unb64(j.content))),sha:j.sha}}
 catch(e){throw new Error('저장소의 '+SYNC_FILE+' 내용을 읽을 수 없어요')}
}
async function syncWrite(c,data,sha){
 const body={message:'sync',content:b64(JSON.stringify(data))};if(sha)body.sha=sha;
 const r=await syncCall(c,'PUT',body);
 if(r.status===409||r.status===422)return false;        // 그 사이 다른 기기가 먼저 올림 → 다시 읽어서 합친다
 if(r.status===404)throw new Error('저장소를 찾지 못했어요. 이름과 토큰 권한을 확인해 주세요');
 if(!r.ok)throw new Error('저장소에 올리지 못했어요 ('+r.status+')');
 return true;
}
function applyShared(next,now){
 if(!same(next.todos,now.todos)){state.todos=next.todos;renderTodos()}
 if(!same(next.marks,now.marks)){
  const typing=document.activeElement===nameField,typed=nameField.value;
  state.marks=next.marks;drawMonth();if(typing)nameField.value=typed;
 }
 if(!same(next.notes,now.notes)){
  const m=$id('memo'),at=m.selectionStart,typing=document.activeElement===m;
  state.notes=next.notes;if(!curNote())state.noteId=state.notes[0]?state.notes[0].id:'';
  drawNotes();if(typing){try{m.setSelectionRange(at,at)}catch(e){}}
 }
}
async function syncNow(){
 const c=state.sync;
 if(!c||!c.repo||!c.token)return;
 if(syncBusy){syncAgain=true;return}
 syncBusy=true;clearTimeout(syncTimer);syncLabel();
 try{
  for(let attempt=0;;attempt++){
   ensureIds();
   const snap=cleanData(state),got=await syncRead(c);
   const merged=got.data?mergeData(snap,got.data,c.base?cleanData(c.base):null):snap;
   if((!got.data||!same(merged,got.data))&&!(await syncWrite(c,merged,got.sha))){
    if(attempt<3)continue;
    throw new Error('다른 기기와 계속 겹쳐서 올리지 못했어요');
   }
   if(state.sync!==c)return;                               // 기다리는 동안 연결을 끊었거나 바꿈
   // 주고받는 동안 이 기기에서 더 고친 것이 있으면 그것도 살린다
   const now=cleanData(state),next=same(now,snap)?merged:mergeData(now,merged,snap);
   c.base=JSON.parse(JSON.stringify(merged));c.last=Date.now();applyShared(next,now);   // base 는 화면 자료와 따로 떨어진 사본이어야 한다
   if(!same(next,merged))syncAgain=true;
   break;
  }
  syncError='';
 }catch(e){syncError=e.message||'동기화 실패'}
 finally{
  syncBusy=false;send('save',state);syncLabel();
  if(syncAgain){syncAgain=false;if(!syncError)queueSync()}
 }
}
function queueSync(){if(!state.sync||!state.sync.token)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,2500)}
function syncLabel(){
 const c=state.sync,on=c&&c.token,t=on&&c.last?new Date(c.last):null,when=t?pad(t.getHours())+':'+pad(t.getMinutes()):'';
 $id('syncOpen').textContent=!on?'동기화 꺼짐':syncBusy?'동기화 중…':syncError?'동기화 실패':when?'동기화됨 '+when:'동기화 켜짐';
 $id('syncState').textContent=!on?'아직 연결하지 않았어요.':syncBusy?'맞추는 중이에요…':syncError?syncError:when?'마지막으로 맞춘 시각 '+when:'연결됐어요.';
 $id('syncOff').hidden=!on;
}
function syncStart(){if(ensureIds())send('save',state);syncLabel();syncNow()}
$id('syncOpen').onclick=()=>{
 const c=state.sync||{};
 $id('syncRepo').value=c.repo||'';$id('syncToken').value='';
 $id('syncToken').placeholder=c.token?'토큰 저장됨 (바꿀 때만 입력)':'접근 토큰 (github_pat_…)';
 syncLabel();$id('syncBox').showModal();
};
$id('syncSave').onclick=()=>{
 const old=state.sync||{};
 const repo=$id('syncRepo').value.trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$/,'').replace(/\/+$/,'');
 const token=$id('syncToken').value.trim()||old.token||'';
 if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){$id('syncState').textContent='저장소는 아이디/저장소이름 꼴로 적어 주세요.';return}
 if(!token){$id('syncState').textContent='접근 토큰을 넣어 주세요.';return}
 state.sync={repo,token,base:repo===old.repo?old.base||null:null,last:repo===old.repo?old.last||0:0};
 $id('syncToken').value='';syncError='';send('save',state);syncNow();
};
$id('syncOff').onclick=()=>{delete state.sync;syncError='';clearTimeout(syncTimer);send('save',state);syncLabel()};
$id('syncClose').onclick=()=>$id('syncBox').close();
// 창을 다시 볼 때와 보고 있는 동안 1분마다 다른 기기의 변경을 가져오고, 창을 떠날 때는 밀린 변경을 바로 올린다
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'||syncTimer)syncNow()});
setInterval(()=>{if(document.visibilityState==='visible')syncNow()},60000);
syncLabel();

/* ---- 메모: 제목을 붙인 메모 여러 장을 탭으로 오간다. 탭 이름은 제목, 제목이 없으면 본문 첫 줄. 탭은 끌거나 ‹ › 로 옮긴다 ---- */
let delTimer=0;
const curNote=()=>state.notes.find(n=>n.id===state.noteId);
const noteLabel=n=>n.title||n.text.trim().split('\n')[0].slice(0,14)||'새 메모';
function initNotes(){
 if(!Array.isArray(state.notes))state.notes=[];
 if(typeof state.memo==='string'&&state.memo&&!state.notes.length)state.notes=[{id:'memo',title:'',text:state.memo}];
 delete state.memo;
 if(!curNote())state.noteId=state.notes[0]?state.notes[0].id:'';
 drawNotes();
}
function drawNoteTabs(){
 const box=$id('noteTabs');dropDrag();box.replaceChildren();
 state.notes.forEach(n=>{
  const b=el('button',n.id===state.noteId?'main':'',noteLabel(n));
  b.setAttribute('role','tab');b.setAttribute('aria-selected',n.id===state.noteId);
  b.dataset.id=n.id;
  b.onclick=()=>{if(dragJustEnded)return;state.noteId=n.id;send('save',state);drawNotes();autoFocus($id('memo'))};box.append(b);
 });
 const add=el('button','','＋');add.setAttribute('aria-label','새 메모');
 add.onclick=()=>{const n=curNote();if(!n||n.title||n.text)newNote();drawNotes();autoFocus($id('noteTitle'))};
 box.append(add);
}
function drawNotes(){
 const n=curNote(),t=$id('noteTitle'),m=$id('memo');
 drawNoteTabs();
 if(t.value!==(n?n.title:''))t.value=n?n.title:'';
 if(m.value!==(n?n.text:''))m.value=n?n.text:'';
 noteButtons();disarmDel();
}
function newNote(){const n={id:newId(),title:'',text:''};state.notes.push(n);state.noteId=n.id;save();return n}
// 메모가 한 장도 없을 때 쓰기 시작하면 그때 첫 장을 만든다
function editNote(){const n=curNote()||newNote();n.title=$id('noteTitle').value.slice(0,40);n.text=$id('memo').value;noteButtons();save();drawNoteTabs()}
$id('noteTitle').oninput=editNote;$id('memo').oninput=editNote;
function noteButtons(){
 const i=state.notes.indexOf(curNote());
 $id('noteDel').hidden=$id('noteLeft').hidden=$id('noteRight').hidden=i<0;
 $id('noteLeft').disabled=i<=0;$id('noteRight').disabled=i>=state.notes.length-1;
}
// 보고 있는 메모의 탭을 왼쪽·오른쪽으로 한 칸 옮긴다
function moveNote(step){
 const n=curNote(),i=state.notes.indexOf(n),j=i+step;
 if(!n||j<0||j>=state.notes.length)return;
 state.notes.splice(i,1);state.notes.splice(j,0,n);save();drawNotes();
 const tab=$id('noteTabs').children[j];if(tab&&tab.scrollIntoView)tab.scrollIntoView({block:'nearest',inline:'nearest'});
}
$id('noteLeft').onclick=()=>moveNote(-1);$id('noteRight').onclick=()=>moveNote(1);
function disarmDel(){clearTimeout(delTimer);delTimer=0;$id('noteDel').textContent='지우기'}
// 내용이 있는 메모는 한 번 더 눌러야 지워진다
$id('noteDel').onclick=()=>{
 const n=curNote();if(!n)return;
 if(!delTimer&&(n.title||n.text)){$id('noteDel').textContent='정말 지울까요?';delTimer=setTimeout(disarmDel,3000);return}
 const i=state.notes.indexOf(n);state.notes.splice(i,1);
 state.noteId=(state.notes[i]||state.notes[i-1]||{id:''}).id;save();drawNotes();
};
/* ---- 메모 탭 끌어서 옮기기: 마우스는 그대로 끌고, 손가락은 길게 누른 뒤 끈다 (짧게 밀면 탭 줄이 옆으로 넘어간다) ---- */
let drag=null,dragJustEnded=false;
const noteBox=$id('noteTabs');
function dropDrag(){if(drag){clearTimeout(drag.timer);drag=null}}
function startDrag(){
 if(!drag)return;
 drag.active=true;drag.grab=drag.x-drag.el.getBoundingClientRect().left;drag.el.classList.add('dragging');
 try{drag.el.setPointerCapture(drag.pid)}catch(e){}
 if(drag.touch&&navigator.vibrate)navigator.vibrate(12);
}
noteBox.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button[data-id]');
 if(!b||e.button||drag)return;
 drag={el:b,pid:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse',active:false,timer:0};
 if(drag.touch)drag.timer=setTimeout(startDrag,350);
});
noteBox.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.pid)return;
 if(!drag.active){
  const far=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  if(drag.touch){if(far>8)dropDrag()}else if(far>6)startDrag();
  if(!drag||!drag.active)return;
 }
 const t=drag.el,edge=noteBox.getBoundingClientRect(),center=x=>{const r=x.getBoundingClientRect();return r.left+r.width/2};
 if(e.clientX<edge.left+28)noteBox.scrollLeft-=10;else if(e.clientX>edge.right-28)noteBox.scrollLeft+=10;
 // 끌고 있는 탭의 가운데가 옆 탭의 가운데를 넘으면 자리를 바꾼다
 t.style.transform='';
 const mid=e.clientX-drag.grab+t.offsetWidth/2;
 let side;
 while((side=t.previousElementSibling)&&mid<center(side))noteBox.insertBefore(t,side);
 while((side=t.nextElementSibling)&&side.dataset.id&&mid>center(side))noteBox.insertBefore(side,t);
 t.style.transform='translateX('+(e.clientX-drag.grab-t.getBoundingClientRect().left)+'px)';
});
function endDrag(e,commit){
 if(!drag||e.pointerId!==drag.pid)return;
 const was=drag;dropDrag();
 if(!was.active)return;                                    // 끌지 않았으면 그냥 탭을 누른 것
 dragJustEnded=true;setTimeout(()=>{dragJustEnded=false},0);
 if(commit){
  const ids=[...noteBox.querySelectorAll('button[data-id]')].map(b=>b.dataset.id);
  const moved=ids.map(id=>state.notes.find(n=>n.id===id)).filter(Boolean);
  if(moved.length===state.notes.length&&!same(ids,state.notes.map(n=>n.id))){state.notes=moved;save()}
 }
 drawNotes();
}
noteBox.addEventListener('pointerup',e=>endDrag(e,true));
noteBox.addEventListener('pointercancel',e=>endDrag(e,false));
noteBox.addEventListener('touchmove',e=>{if(drag&&drag.active)e.preventDefault()},{passive:false});
noteBox.addEventListener('contextmenu',e=>{if(e.target.closest('button[data-id]'))e.preventDefault()});
initNotes();
