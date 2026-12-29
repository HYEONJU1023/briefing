'use strict';
// 휴대폰용 연결부. PC 가나디에서는 exe 가 자료를 저장하지만, 여기서는 이 휴대폰 브라우저 안(localStorage)에 저장한다.
const KEY='ganadi-workspace';
window.ganadiSend=(type,data)=>{
 if(type==='save'){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
 else if(type==='toolsReady')setTimeout(()=>{
  let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
  restore(saved);showTab(2);
 },0);
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
