'use strict';
(function(){
 const root=document.documentElement;
 const timer=setTimeout(()=>{
  if(root.dataset.ready)return;
  const line=document.getElementById('loadText');
  if(line)line.textContent='正在准备画面和原声，请稍候…';
 },6800);
 function recover(){
  if(root.dataset.ready)return;
  clearTimeout(timer);
  const holder=document.getElementById('loading');
  const retry=document.createElement('a');
  retry.href='./';retry.className='gold';retry.textContent='再试一次';
  const back=document.createElement('a');
  back.href='../#game';back.textContent='回到短片';
  holder.replaceChildren('载入有点慢。',retry,back);
  root.dataset.ready='failed';document.getElementById('shell').inert=false;
 }
 window.addEventListener('error',e=>{if(e.target instanceof HTMLScriptElement)recover()},true);
 setTimeout(recover,44000);
})();
