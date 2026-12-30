'use strict';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const num = n => String(n).padStart(2, '0');
const still = (k, small = false) => 'assets/stills/' + k + (small ? '-sm' : '') + '.webp';
const series = [
  { id:'neon-hours', title:'Neon Hours', frames:[
    ['red','Red light','Красный свет','A woman lowers her sunglasses and looks into the camera under red neon.'],
    ['glasses','Reflections','Отражения','A smile in profile, shop lights reflected in dark glasses.'],
    ['pavement','After dark','После заката','A woman holding her sunglasses walks in the light of a sign.']
  ]},
  { id:'passing-light',title:'Passing Light', frames:[
    ['suspended','Suspended, Khibiny Mountains','Хибины','Three empty chairs hang above a lone figure on the snow in the Khibiny Mountains.'],
    ['study','Light Study, film','Этюд света, плёнка','A strip of sunlight crosses a seated woman’s face as she lifts her hands to her hair.'],
    ['waterline','Waterline, Montenegro','Берег, Черногория','A woman walks along the shore in Montenegro. A white sail is just visible across the water.']
  ]},
  { id:'parked',title:'Parked', frames:[
    ['window','At the window','У окна','A man wearing a bandana turns towards the camera by a car window.'],
    ['road','The open boot','Открытый багажник','A man in a striped shirt and a friend sit in the boot of a parked car at night.']
  ]},
  { id:'between-songs',title:'Between Songs',frames:[
    ['session','Live, silent film loop','Выступление, видео без звука','A singer turns to the musicians on stage. Silent loop.'],
    ['live','At the microphone','У микрофона','A musician sings into a microphone on an outdoor stage.'],
    ['interlude','Interlude','Интерлюдия','The same musician smiles between songs.'],
    ['mic','In the studio','В студии','A close portrait of the singer and a microphone.'],
    ['keys','Keys','Клавиши','A musician in glasses at a keyboard.'],
    ['duet','Duet','Дуэт','A keyboard player and guitarist in a recording studio.']
  ]}
];
const viewer = $('#viewer');
const shots = $$('.shot'), tabs = $$('.thumbnails button');
let current = 0, collection = -1, frame = 0, language = 'en', heroVisible = true;
let returnFocus = null, lastSection = '', enteredFromSite = false;
const wrap = (i, n) => (i + n) % n;

function loopVideo(lead) {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.loop = true;
  v.poster = still('session');
  v.src = 'assets/session.mp4';
  v.preload = 'metadata';
  v.controls = !lead;
  v.setAttribute('aria-label', language === 'ru' ? 'Музыканты на сцене, без звука' : 'Live performance, silent loop');
  return v;
}
function syncVideo() {
  const clip = $('.reel video');
  if (clip) {
    if (document.hidden || viewer.open || reduced.matches || !heroVisible || current !== 3) clip.pause();
    else clip.play().catch(() => {});
  }
  if (document.hidden) $('.picture video')?.pause();
}
const cover = $('.cover');
new IntersectionObserver(([entry]) => {
  heroVisible = entry.intersectionRatio > .25;
  syncVideo();
}, {threshold:[0,.25]}).observe(cover);
document.addEventListener('visibilitychange',syncVideo);
reduced.addEventListener('change',syncVideo);
function feature(index) {
  current = wrap(index, series.length);
  const target = shots[current], key = target.dataset.key;
  if (!target.children.length) {
    if(key === 'session') target.append(loopVideo(true));
    else {
      const image = new Image();
      image.src = still(key);
      image.alt = '';
      target.append(image);
    }
  }
  shots.forEach((shot,i) => {
    shot.classList.toggle('is-active',i === current);
    tabs[i].setAttribute('aria-pressed', i === current);
  });
  $('#number').textContent = num(current+1);
  $('.counter').style.setProperty('--bar', (25 * current) + '%');
  $('#feature span').textContent = series[current].title;
  $('#feature').href = '#' + series[current].id;
  syncVideo();
}
tabs.forEach((b,i) => b.onclick = () => feature(i));
$('.steps .next').onclick = () => feature(current+1);
$('.steps .prev').onclick = () => feature(current-1);

function showFrame(index) {
  const group = series[collection];
  frame = wrap(index,group.frames.length);
  const [key,en,ru,alt] = group.frames[frame];
  const pane = $('.picture');
  $('.picture video')?.pause();
  let media;
  if (key === 'session') {
    media = loopVideo(false);
  } else {
    media = new Image();
    media.src = still(key);
    media.alt = language === 'ru' ? ru : alt;
    media.draggable = false;
    media.onclick = () => showFrame(frame+1);
  }
  pane.replaceChildren(media);
  if (key === 'session' && !reduced.matches) media.play().catch(()=>{});
  $('.legend .meta').textContent = num(frame+1)+' / '+num(group.frames.length);
  $('.caption-text').textContent = language === 'ru' ? ru : en;
  $$('.frames button').forEach((b,i) => b.setAttribute('aria-pressed',frame === i));
  const nextKey = group.frames[wrap(frame+1,group.frames.length)][0];
  if (nextKey !== 'session') new Image().src = still(nextKey);
}
function displaySeries(i){
  const group=series[i];
  collection=i;
  $('#series-title').textContent=group.title;
  document.title=group.title+' — Mark Kaliuzhnyi';
  $('.next-series').href='#'+series[wrap(i+1,series.length)].id;
  $('.frames').replaceChildren(...group.frames.map(([k,en,ru],j)=>{
    const btn=document.createElement('button');
    btn.setAttribute('aria-label',num(j+1)+' · '+(language==='ru'?ru:en));
    const img=new Image();
    img.src=still(k,true);
    img.alt='';
    btn.append(img);
    btn.onclick=()=>showFrame(j);
    return btn;
  }));
  if(!viewer.open) viewer.showModal();
  syncVideo();
  showFrame(0);
}
function dismiss(){
  if(!viewer.open) return;
  $('.picture video')?.pause();
  $('.picture').replaceChildren();
  viewer.close();
  document.title='Mark Kaliuzhnyi — Photography & Film';
  syncVideo();
}
function exitViewer(){
  if(enteredFromSite) history.back();
  else {
    history.replaceState(null,'',location.pathname+location.search+lastSection);
    dismiss();
  }
}
function route() {
  const idx=series.findIndex(({id})=>'#'+id===location.hash);
  if(idx>=0) displaySeries(idx);
  else {
    dismiss();
    if (returnFocus) returnFocus.focus({preventScroll:true});
    returnFocus=null;
    enteredFromSite=false;
    lastSection=location.hash;
  }
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if (!link || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  if(link.classList.contains('return')){
    e.preventDefault();
    dismiss();
    history.replaceState(null,'','#work');
    enteredFromSite=false;
    lastSection='#work';
    returnFocus=null;
    $('#work').scrollIntoView();
    return;
  }
  if(!series.some(g=>link.hash==='#'+g.id)) return;
  e.preventDefault();
  if(viewer.open) history.replaceState(null,'',link.hash);
  else {
    returnFocus=link;
    enteredFromSite=true;
    lastSection=location.hash;
    history.pushState(null,'',link.hash);
  }
  route();
});
window.addEventListener('hashchange',route);
viewer.addEventListener('cancel',e=>{e.preventDefault();exitViewer()});
$('.close').onclick=exitViewer;
$('.screen .prev').onclick=()=>showFrame(frame-1);
$('.screen .next').onclick=()=>showFrame(frame+1);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.tagName==='VIDEO') return;
  const direction=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if (!direction) return;
  if(viewer.open){e.preventDefault();showFrame(frame+direction)}
  else if(heroVisible){e.preventDefault();feature(current+direction)}
});
function swipe(node, move) {
  let start=null;
  node.addEventListener('touchstart', e=>{
    start=e.touches.length===1&&!e.target.closest('button,a')?e.touches[0]:null;
  },{passive:true});
  node.addEventListener('touchend', e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.6)move(dx<0?1:-1);
  },{passive:true});
  node.addEventListener('touchcancel',()=>{start=null});
}
swipe(cover,dir=>feature(current+dir));
swipe($('.screen'),dir=>showFrame(frame+dir));
function localise(lang) {
  language=lang;
  document.documentElement.lang=lang;
  $$('[data-ru]').forEach(el=>{
    el.dataset.en??=el.textContent;
    el.textContent=el.dataset[lang];
  });
  $$('[data-label]').forEach(el=>{
    el.dataset.orig??=el.getAttribute('aria-label');
    el.setAttribute('aria-label',lang==='ru'?el.dataset.label:el.dataset.orig);
  });
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
}
$$('[data-lang]').forEach(b=>b.onclick=()=>{
  localise(b.dataset.lang);
  const url=new URL(location.href);
  if(language==='ru')url.searchParams.set('lang','ru');
  else url.searchParams.delete('lang');
  history.replaceState(null,'',url);
});
if(new URLSearchParams(location.search).get('lang')==='ru')localise('ru');
route();
