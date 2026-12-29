'use strict';
const $id=id=>document.getElementById(id),send=(type,data)=>window.ganadiSend(type,data);
const names=['할 일','달력','브리핑','모눈 메모장','뽀모도로'];
let state={todos:[],marks:{},memo:'',due:0,draftMinutes:0},active=0;
function save(){send('save',state)}
function restore(data){Object.assign(state,data);$id('memo').value=state.memo;renderTodos();drawMonth();state.due=0;state.draftMinutes=0;initPomo()}
function showTab(i){active=i;document.querySelectorAll('section').forEach((el,n)=>el.hidden=n!==i);$id('titleText').textContent=names[i];if(i===0)$id('todo').focus();if(i===3)$id('memo').focus();if(typeof markTab==='function')markTab(i);if(i===2)loadBriefing();if(i===4&&typeof drawPomo==='function')drawPomo()}
// 가나디를 클릭해 나오는 메뉴는 exe 안에 있어 예전 번호(할 일0 계산기1 달력2 메모3 타임어택4)로 온다. 지금 탭 번호로 바꿔 준다.
function openTool(n){showTab([0,2,1,3,4][n]??0)}
function renderTodos(){let list=$id('list');list.replaceChildren();state.todos.forEach((item,i)=>{let li=document.createElement('li'),box=document.createElement('input'),label=document.createElement('label'),del=document.createElement('button');li.classList.toggle('done',item.done);box.type='checkbox';box.id='task'+i;box.checked=item.done;label.htmlFor=box.id;label.textContent=item.text;del.textContent='×';del.setAttribute('aria-label',item.text+' 삭제');box.onchange=()=>{item.done=box.checked;save();renderTodos()};del.onclick=()=>{state.todos.splice(i,1);save();renderTodos()};li.append(box,label,del);list.append(li)});$id('count').textContent=state.todos.length?'완료 '+state.todos.filter(t=>t.done).length+' / '+state.todos.length:'아직 등록한 할 일이 없어요.'}
$id('add').onsubmit=e=>{e.preventDefault();let text=$id('todo').value.trim();if(!text)return;state.todos.push({text,done:false});$id('todo').value='';save();renderTodos()};
$id('memo').oninput=e=>{state.memo=e.target.value;save()};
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
 if(!day){$id('briefDate').textContent='';body.append(el('p','hint','아직 브리핑이 없어요. 매일 오전 9시에 도착해요.'));return}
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
