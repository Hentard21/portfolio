'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const num = n => String(n).padStart(2, '0');
const wrap = (i,n) => (i+n)%n;
const still = (key,small=false) => 'assets/stills/'+key+(small?'-sm':'')+'.webp';
const film = {id:'reel',title:'Showreel',en:'Photography & Film',ru:'Фото и видео'};
const projects = [film,...photographs];
const featured = ['neon-hours','reel','passing-light','fog-line'].map(id=>projects.find(g=>g.id===id));
const viewer = $('#viewer'), cover = $('.cover'), shots = $$('.shot'), tabs = $$('.thumbnails button');
let current = 0, active = null, frame = 0, filter = 'all';
let language = new URLSearchParams(location.search).get('lang')==='ru'?'ru':'en';
let heroVisible = true, returnFocus = null, enteredFromSite = false;
const txt = (en,ru) => language==='ru'?ru:en;
const description = g=>txt(g.en,g.ru);
const groupFor = hash=>projects.find(g=>hash==='#'+g.id);
const filtered = () => photographs.filter(p=>filter==='all'||p.type===filter);
function card(group,i) {
  const link=document.createElement('a');
  link.className='project'; link.href='#'+group.id;
  const summary = num(group.frames.length);
  const img = new Image(),key=group.frames[0];
  img.loading='lazy'; img.decoding='async'; img.alt='';
  img.src=still(key,true);
  if (innerWidth>730 && filter==='all' && i%5<2) img.src=still(key);
  img.style.objectPosition=group.position;
  link.innerHTML='<figure><span class="duration"><svg aria-hidden="true"><use href="#grid"/></svg>'+summary+'</span></figure><div class="caption"><span class="meta"></span><h3></h3><svg class="up-right" aria-hidden="true"><use href="#arrow"/></svg></div><p></p>';
  link.querySelector('figure').prepend(img);
  link.querySelector('.caption .meta').textContent=num(i+1);
  link.querySelector('h3').textContent=group.title;
  link.querySelector('p').textContent=description(group);
  link.setAttribute('aria-label',group.title+' · '+description(group)+' · '+summary);
  return link;
}
function renderPhotos() {
  const groups=filtered();
  $('#stills').classList.toggle('all',filter==='all');
  $('#stills').replaceChildren(...groups.map(card));
  $('#count').textContent=num(groups.length)+' '+txt('series',groups.length===1?'серия':(groups.length%10>=2&&groups.length%10<=4?'серии':'серий'));
  $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter));
}
$$('[data-filter]').forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;renderPhotos()});
new IntersectionObserver(([entry])=>{heroVisible=entry.intersectionRatio>.25},{threshold:[0,.25]}).observe(cover);
document.addEventListener('visibilitychange',()=>{if(document.hidden) $('.picture video')?.pause()});
function feature(index) {
  current=wrap(index,featured.length);
  const target=shots[current],key=target.dataset.key;
  if(!target.children.length){
    const image=new Image(); image.alt=''; image.src=key==='reel'?'assets/films/reel.webp?v=4':still(key); target.append(image);
  }
  shots.forEach((shot,i)=>{
    shot.classList.toggle('is-active',i===current);
    tabs[i].setAttribute('aria-pressed',i===current);
  });
  $('#number').textContent=num(current+1);
  $('.counter').style.setProperty('--bar',(25*current)+'%');
  $('#feature span').textContent=featured[current].title;
  $('#feature').href='#'+featured[current].id;
}
tabs.forEach((b,i)=>b.onclick=()=>feature(i));
$('.steps .next').onclick=()=>feature(current+1);
$('.steps .prev').onclick=()=>feature(current-1);
function showFrame(index) {
  if(!active?.frames)return;
  const keys=active.frames;
  frame=wrap(index,keys.length);
  const key=keys[frame], note=notes[key];
  const image=new Image();
  image.src=still(key);
  image.draggable=false;
  image.alt=note?txt(note[2],note[1]):active.title+' · '+description(active)+' · '+num(frame+1);
  image.onclick=()=>showFrame(frame+1);
  $('.picture').replaceChildren(image);
  $('.legend .meta').textContent=num(frame+1)+' / '+num(keys.length);
  $('.caption-text').textContent=note?txt(note[0],note[1]):description(active);
  $$('.frames button').forEach((b,i)=>b.setAttribute('aria-pressed',frame===i));
  new Image().src=still(keys[wrap(frame+1,keys.length)]);
}
function display(group,autoplay=false){
  active=group;
  const movie=group===film;
  $('.picture video')?.pause();
  $('.picture').replaceChildren();
  viewer.classList.toggle('cinema',movie);
  $('#series-title').textContent=movie?txt('Showreel','Шоурил'):group.title;
  document.title=group.title+' — Mark Kaliuzhnyi';
  $('.frames').replaceChildren();
  if(!viewer.open) viewer.showModal();
  if(movie){
    const v=document.createElement('video');
    v.controls=true; v.playsInline=true; v.preload='metadata';
    v.poster='assets/films/reel.webp?v=4';
    v.src='assets/films/reel.mp4?v=4';
    v.setAttribute('aria-label',txt('Silent showreel by Mark Kaliuzhnyi','Шоурил без звука'));
    $('.picture').append(v);
    $('.legend .meta').textContent='00:20';
    $('.caption-text').textContent=txt('Silent showreel','Шоурил без звука');
    $('.next-series').href='#photography';
    $('.next-series span').textContent=txt('Photography','Фотографии');
    if(autoplay)v.play().catch(()=>{});
    return;
  }
  const options=filtered().includes(group)?filtered():photographs;
  const next=options[wrap(options.indexOf(group)+1,options.length)];
  $('.next-series').href='#'+next.id;
  $('.next-series span').textContent=txt('Next series','Следующая серия');
  $('.frames').style.setProperty('--n',group.frames.length);
  $('.frames').replaceChildren(...group.frames.map((key,i)=>{
    const b=document.createElement('button'),img=new Image();
    b.setAttribute('aria-label',txt('Photo ','Фото ')+num(i+1));
    img.src=still(key,true); img.alt=''; b.append(img);
    b.onclick=()=>showFrame(i);
    return b;
  }));
  showFrame(0);
}
function dismiss(){
  if(!viewer.open)return;
  $('.picture video')?.pause();
  $('.picture').replaceChildren();
  viewer.close();
  active=null;
  document.title='Mark Kaliuzhnyi — Photography & Film';
}
function exitViewer(){
  if(enteredFromSite) history.back();
  else {
    history.replaceState(null,'',location.pathname+location.search);
    dismiss();
  }
}
function route() {
  const group=groupFor(location.hash);
  if(group) display(group);
  else {
    dismiss();
    returnFocus?.focus({preventScroll:true});
    returnFocus=null;
    enteredFromSite=false;
  }
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if (!link||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey) return;
  if(viewer.open && link.hash==='#photography'){
    e.preventDefault();
    dismiss();
    history.replaceState(null,'','#photography');
    enteredFromSite=false;returnFocus=null;
    $('#photography').scrollIntoView();
    return;
  }
  const group=groupFor(link.hash);
  if(!group)return;
  e.preventDefault();
  if(viewer.open)history.replaceState(null,'',link.hash);
  else {
    returnFocus=link;enteredFromSite=true;
    history.pushState(null,'',link.hash);
  }
  display(group,true);
});
window.addEventListener('hashchange',route);
viewer.addEventListener('cancel',e=>{e.preventDefault();exitViewer()});
$('.close').onclick=exitViewer;
$('.screen .prev').onclick=()=>showFrame(frame-1);
$('.screen .next').onclick=()=>showFrame(frame+1);
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.target.tagName==='VIDEO'||active===film)return;
  const direction=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
  if(!direction)return;
  if(viewer.open){e.preventDefault();showFrame(frame+direction)}
  else if(heroVisible){e.preventDefault();feature(current+direction)}
});
function swipe(node,move) {
  let start=null;
  node.addEventListener('touchstart',e=>{
    start=e.touches.length===1&&!e.target.closest('button,a,video')?e.touches[0]:null;
  },{passive:true});
  node.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.6)move(dx<0?1:-1);
  },{passive:true});
  node.addEventListener('touchcancel',()=>{start=null});
}
swipe(cover,d=>feature(current+d));
swipe($('.screen'),d=>showFrame(frame+d));
function localise(lang) {
  language=lang;document.documentElement.lang=lang;
  $$('[data-ru]').forEach(el=>{
    el.dataset.en??=el.textContent;
    el.textContent=el.dataset[lang];
  });
  $$('[data-label]').forEach(el=>{
    el.dataset.orig??=el.getAttribute('aria-label');
    el.setAttribute('aria-label',lang==='ru'?el.dataset.label:el.dataset.orig);
  });
  $$('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  renderPhotos();
}
$$('[data-lang]').forEach(b=>b.onclick=()=>{
  localise(b.dataset.lang);
  const url=new URL(location.href);
  if(language==='ru')url.searchParams.set('lang','ru');
  else url.searchParams.delete('lang');
  history.replaceState(null,'',url);
});

const notes = {
  red: ['Red light','Красный свет','A woman lowers her sunglasses and looks into the camera under red neon.'],
  glasses: ['Reflections','Отражения','A smile in profile, shop lights reflected in dark glasses.'],
  pavement: ['After dark','После заката','A woman holding her sunglasses walks in the light of a sign.'],
  suspended: ['Suspended, Khibiny Mountains','Хибины','Three empty chairs hang above a lone figure on the snow in the Khibiny Mountains.'],
  study: ['Light Study, film','Этюд света, плёнка','A strip of sunlight crosses a seated woman’s face as she lifts her hands to her hair.'],
  waterline: ['Waterline, Montenegro','Берег, Черногория','A woman walks along the shore in Montenegro. A white sail is just visible across the water.'],
  live: ['At the microphone','У микрофона','A musician sings into a microphone on an outdoor stage.'],
  interlude: ['Interlude','Интерлюдия','The same musician smiles between songs.'],
  mic: ['In the studio','В студии','A close portrait of the singer and a microphone.'],
  keys: ['Keys','Клавиши','A musician in glasses at a keyboard.'],
  duet: ['Duet','Дуэт','A keyboard player and guitarist in a recording studio.'],
};

localise(language);
route();
