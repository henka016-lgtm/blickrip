"use strict";
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const gallery = [
 ['wings','Белые крылья и светящийся след над картой Tsunami.','White wings and a glowing trail over Tsunami.'],
 ['palette','Палитра акцента в меню Blick.','The accent color picker in the Blick menu.'],
 ['winter','Северное сияние и снег на Sunny Side Up.','Northern lights and snow on Sunny Side Up.'],
 ['weather','Снежинки, ветер и эффекты на поверхности в настройках погоды.','Snow, wind and surface effects in the weather settings.'],
 ['kagune','Красное кагуне на закате над полем подсолнухов.','Red kagune at sunset over a field of sunflowers.']
];
let current = 0, en = false;
const dialog = $('dialog');
let photoChange=0;
async function changePhoto(src,caption){
  const id=++photoChange, img=$('.photo img:not(.previous)');
  if(img.getAttribute('src')!==src){
    const next=new Image();
    next.src=src;
    try{await next.decode()}catch{return}
    if(id!==photoChange)return;
    const visible=dialog.open?$('dialog img:not(.previous)'):img;
    if(!reduce.matches && visible.complete && visible.naturalWidth){
      const old=visible.cloneNode();
      old.className='previous';
      old.alt='';
      visible.after(old);
      const fade=old.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-in-out'});
      fade.onfinish=()=>old.remove();
    }
    img.src=src;
  }
  const large=$('dialog img:not(.previous)');
  large.src=src;
  img.alt=large.alt=caption;
  $('.caption').textContent=$('dialog p').textContent=caption;
}
function show(n) {
  current = (n + gallery.length) % gallery.length;
  const photo = gallery[current], caption=photo[en?2:1];
  all('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===current));
  changePhoto(photo[0]+'.png',caption);
}
all('.tabs button').forEach((b,i)=>b.onclick=()=>show(i));
$('.photo').onclick=()=>dialog.showModal();
dialog.onclick=()=>dialog.close();
document.addEventListener('keydown',e=>{
  if(!dialog.open && !$('#gallery').contains(document.activeElement)) return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    show(current+(e.key==='ArrowLeft'?-1:1));
    if(!dialog.open) all('.tabs button')[current].focus();
  }
});
let startX;
for(const el of [dialog,$('.photo')]){
  el.addEventListener('touchstart',e=>startX=e.touches[0].clientX,{passive:true});
  el.addEventListener('touchend',e=>{
    const offset=e.changedTouches[0].clientX-startX;
    if(Math.abs(offset)>48){e.preventDefault();show(current+(offset<0?1:-1))}
  },{passive:false});
}
function language(lang){
  en=lang==='en';
  document.documentElement.lang=lang;
  document.title=en?'Blick — DDNet client':'Blick — клиент для DDNet';
  all('[data-en]').forEach(el=>{
    el.dataset.ru ??= el.textContent;
    el.textContent=en?el.dataset.en:el.dataset.ru;
  });
  all('[data-label]').forEach(el=>{
    el.dataset.original ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label',en?el.dataset.label:el.dataset.original);
  });
  all('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.lang===lang));
  show(current);
  if(phase!=='idle') renderIsland();
}
all('.lang button').forEach(b=>b.onclick=()=>{
  if(document.documentElement.lang===b.lang)return;
  language(b.lang);
  if(!reduce.matches){
    const direction=en?1:-1;
    all('[data-en], .caption').forEach(el=>{
      el.getAnimations().forEach(anim=>{if(anim.id==='translate')anim.cancel()});
      el.animate([
        {opacity:.12,translate:direction*10+'px 4px',filter:'blur(2px)'},
        {opacity:1,translate:'0 0',filter:'blur(0)'}
      ],{duration:360,easing:'cubic-bezier(.22,.8,.2,1)',id:'translate'});
    });
  }
  try{localStorage.setItem('blick-lang',b.lang)}catch{}
});
let lang;
try{lang=localStorage.getItem('blick-lang')}catch{}


const island=$('#island'), meter=$('.meter'), retry=$('.retry');
let phase='idle', percent=0, closeTimer, hideTimer, doneTimer;
function renderIsland(){
  const states={
    loading:['Загрузка началась','Download started'],


    ready:['Архив готов','Archive ready'],
    error:['Сбой загрузки','Download failed']
  };
  const label=states[phase][en?1:0];
  if($('#island strong').textContent!==label)$('#island strong').textContent=label;
  $('#island small').textContent=phase==='ready'?(en?'Check your downloads':'Проверь загрузки браузера'):release.name;
  meter.hidden=phase==='error';
  retry.hidden=!meter.hidden;
  $('.meter circle').style.strokeDashoffset=100-percent;
  $('.meter span').textContent=phase==='ready'?'✓':percent+'%';
  island.dataset.state=phase;
}
function report(state,pct=percent){
  phase=state; percent=pct;
  renderIsland();
}
function openIsland(){
  clearTimeout(closeTimer);clearTimeout(hideTimer);clearTimeout(doneTimer);
  island.hidden=false;
  island.className='';
  void island.offsetWidth;
  island.className='drop';
  report('loading',0);
}
function finishIsland(ok,started){
  doneTimer=setTimeout(()=>{
    if(ok){
      island.className='complete';
      setTimeout(()=>{if(phase==='ready')renderIsland()},260);
      phase='ready';
    }else report('error',0);
    closeTimer=setTimeout(()=>{
      island.className=ok?'complete vanish':'retract';
      hideTimer=setTimeout(()=>{island.hidden=true;phase='idle'},reduce.matches?0:620);
    },ok?2100:8500);
  },reduce.matches?0:Math.max(160,1650-(performance.now()-started)));
}
retry.onclick=download;
language(lang==='en'?'en':'ru');
async function download(){
  const buttons=all('.download');
  if(buttons[0].disabled)return;
  buttons.forEach(b=>b.disabled=true);
  const started=performance.now();
  openIsland();
  try{
    const worker=new Worker('download.js');
    const file=await new Promise((resolve,reject)=>{
      function fail(){worker.terminate();reject(new Error('Download failed'))}
      worker.onerror=worker.onmessageerror=fail;
      worker.onmessage=({data})=>{
        if(data.failed)return fail();
        if(data.file){worker.terminate();resolve(data.file);return}
        percent=data.pct;
        $('.meter circle').style.strokeDashoffset=100-percent;
        $('.meter span').textContent=percent+'%';
      };
      worker.postMessage(release);
    });
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download=release.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),90000);
    finishIsland(true,started);
  }catch{
    finishIsland(false,started);
  }finally{buttons.forEach(b=>b.disabled=false)}
}
all('.download').forEach(b=>b.onclick=download);

const duck=$('.duck'), forest=$('.forest');
duck.onclick=()=>{
  if(!reduce.matches) duck.animate([{transform:'none'},{transform:'translateY(-12%) rotate(9deg)',offset:.45},{transform:'none'}],{duration:550});
  const h=document.createElement('span');
  h.className='heart';h.textContent='♥';h.ariaHidden=true;
  $('.nest').append(h);setTimeout(()=>h.remove(),1200);
};
const petals=[[6,18,16,32],[46,25,25,75],[92,18,15,-14],[54,43,17,-15],[89,58,33,36],[63,76,19,15],[79,80,37,-6],[36,68,19,54],[96,76,20,-25],[57,16,13,-21],[4,66,25,40]];
petals.forEach(([x,y,w,angle],i)=>{
  const p=document.createElement('i');
  p.style.cssText='left:'+x+'%;top:'+y+'%;--angle:'+angle+'deg;--size:'+w+'px;--blur:'+(i%3===0?2:.35)+'px;--time:'+(5+i%5)+'s;animation-delay:-'+i+'s';
  $('.petals').append(p);
});
const canvas=$('canvas'), gl=canvas.getContext('webgl',{alpha:true,antialias:false});
let draw;
if(gl){
  const program=gl.createProgram();
  function attach(type,src){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,src);gl.compileShader(shader);gl.attachShader(program,shader);
  }
  attach(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }');
  attach(gl.FRAGMENT_SHADER,`precision mediump float;
  varying vec2 uv; uniform float t;
  void main(){
    float wave = sin(uv.x*4.+t*.42)*.14 + sin(uv.x*5.6+uv.y*3.-t*.24)*.10;
    float ray = exp(-18.*pow(abs(uv.y-.72+wave),2.));
    vec3 col = mix(vec3(1.,.85,.93), vec3(.78,.71,1.),smoothstep(.25,1.,uv.x));
    gl_FragColor = vec4(col*(.34*ray),.34*ray);
  }`);
  gl.linkProgram(program);
  if(gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'p'),time=gl.getUniformLocation(program,'t');
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    draw=t=>{gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLES,0,3)};
  }
}
const petalsLayer=$('.petals'),hero=$('.hero');
let x=0,y=0,currentX=0,currentY=0,offset=0,frame=0,last=0;
function paint(t){
  frame=0;
  if(scrollY>hero.offsetHeight || document.hidden){last=0;return}
  const weight=reduce.matches?1:1-Math.exp(-Math.min(50,last?t-last:16)/95);
  last=t;
  const approach=(from,to)=>Math.abs(to-from)<.015?to:from+(to-from)*weight;
  const targetX=reduce.matches?0:x, targetY=reduce.matches?0:y, targetScroll=reduce.matches?0:scrollY;
  currentX=approach(currentX,targetX);
  currentY=approach(currentY,targetY);
  offset=approach(offset,targetScroll);
  forest.style.transform='translate3d('+currentX+'px,'+(currentY+Math.min(offset*.095,72))+'px,0)';
  petalsLayer.style.transform='translate3d('+(-currentX*1.8)+'px,'+(-currentY+offset*.16)+'px,0)';
  draw?.(reduce.matches?0:t/1000);
  if(!reduce.matches&&(draw||currentX!==x||currentY!==y||offset!==scrollY))queue();
}
function queue(){if(!frame)frame=requestAnimationFrame(paint)}
window.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduce.matches)return;
  x=(.5-e.clientX/innerWidth)*16;y=(.5-e.clientY/innerHeight)*10;queue();
});
window.addEventListener('scroll',queue,{passive:true});
document.addEventListener('visibilitychange',queue);
reduce.addEventListener('change',queue);
queue();





