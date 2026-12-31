'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const num = n => String(n).padStart(2, '0');
const wrap = (i,n) => (i+n)%n;
const still = (key,small=false) => 'assets/stills/'+key+(small?'-sm':'')+'.webp';
const film = {id:'reel',title:'Showreel',en:'Photography & Film',ru:'Фото и видео'};
const projects = [film,...photographs];
const featured = [{id:'about',title:'Mark Ponomarenko',pick:'mark'},...photographs];
const viewer = $('#viewer'), cover = $('.cover'), strip = $('.thumbnails'), spot = $('.spotlight');
let layout = new URLSearchParams(location.search).get('view')==='sheet'?'sheet':'series';
let current = 0, active = null, frame = 0, filter = 'all';
let language = new URLSearchParams(location.search).get('lang')==='ru'?'ru':'en';
let heroVisible = true, returnFocus = null, enteredFromSite = false;
const txt = (en,ru) => language==='ru'?ru:en;
const description = g=>txt(g.en,g.ru);
const groupFor = hash=>projects.find(g=>hash.split('/')[0]==='#'+g.id);
const filtered = () => photographs.filter(p=>filter==='all'||p.type===filter);
function card(group,i) {
  const link=document.createElement('a');
  link.className='project'; link.href='#'+group.id;
  const single = group.frames.length===1;
  const summary = num(group.frames.length);
  const img = new Image(),key=group.usePickAsCover?group.pick:group.frames[0];
  if(group.usePickAsCover)link.href+='/'+(group.frames.indexOf(key)+1);
  img.loading='lazy'; img.decoding='async'; img.alt='';
  const large=filter==='all' && i%5<2;
  img.sizes='(max-width: 900px) 46vw, '+(large?'52vw':'30vw');
  img.srcset=still(key,true)+' '+group.widths[0]+'w, '+still(key)+' '+group.widths[1]+'w';
  img.src=still(key,true);
  img.style.objectPosition=group.position;
  link.innerHTML='<figure><span class="duration"><svg aria-hidden="true"><use href="#grid"/></svg>'+summary+'</span></figure><div class="caption"><span class="meta"></span><h3></h3><svg class="up-right" aria-hidden="true"><use href="#arrow"/></svg></div><p></p>';
  link.querySelector('figure').prepend(img);
  if(single)link.querySelector('.duration').remove();
  link.querySelector('.caption .meta').textContent=num(photographs.indexOf(group)+1);
  link.querySelector('h3').textContent=group.title;
  link.querySelector('p').textContent=description(group);
  link.setAttribute('aria-label',group.title+' · '+description(group)+' · '+summary);
  return link;
}
function contactPrint(group,key,index) {
  const link=document.createElement('a'), img=new Image();
  link.className='proof';
  link.href='#'+group.id+'/'+(index+1);
  const id=num(photographs.indexOf(group)+1)+' / '+num(index+1);
  link.setAttribute('aria-label',group.title+txt(', frame ',', кадр ')+(index+1));
  img.src=still(key,true); img.alt=''; img.loading='lazy'; img.decoding='async';
  link.innerHTML='<figure></figure><div><span></span><b></b></div>';
  link.querySelector('figure').append(img);
  link.querySelector('span').textContent=group.title;
  link.querySelector('b').textContent=id;
  return link;
}
$$('[data-view]').forEach(btn=>btn.onclick=()=>{
  layout=btn.dataset.view;
  const url=new URL(location.href);
  if(layout==='sheet')url.searchParams.set('view','sheet');
  else url.searchParams.delete('view');
  url.hash='photography';
  history.replaceState(null,'',url);
  renderPhotos();
});
function renderPhotos() {
  const groups=filtered();
  $('#stills').classList.toggle('all',filter==='all');
  $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===layout));
  $('#stills').classList.toggle('sheet',layout==='sheet');
  $('#stills').replaceChildren(...(layout==='series'?groups.map(card):
    groups.flatMap(g=>g.frames.map((key,index)=>contactPrint(g,key,index)))));
  updatePosition();
  const count=groups.reduce((n,g)=>n+g.frames.length,0);
  const plural=count%100>=11&&count%100<=14?'фотографий':count%10===1?'фотография':[2,3,4].includes(count%10)?'фотографии':'фотографий';
  $('#count').textContent=num(count)+' '+txt(count===1?'photograph':'photographs',plural);
  $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===filter));
}
$$('[data-filter]').forEach(btn=>btn.onclick=()=>{filter=btn.dataset.filter;renderPhotos()});
new IntersectionObserver(([entry])=>{heroVisible=entry.intersectionRatio>.25},{threshold:[0,.25]}).observe(cover);
document.addEventListener('visibilitychange',()=>{if(document.hidden) $('.picture video')?.pause()});
const tabs=featured.map((g,i)=>{
  const button=document.createElement('button'), img=new Image();
  button.setAttribute('aria-label',g.title);
  button.title=g.title;
  img.src=g.usePickAsCover?still(g.pick,true):g.pick?still(g.pick+'-strip'):still(g.frames[0],true);
  img.alt=''; img.draggable=false;
  img.style.objectPosition=g.position||'50% 44%';
  button.append(img);
  button.onclick=()=>feature(i);
  strip.append(button);
  return button;
});
$('#total').textContent=num(featured.length);
function alignStrip(smooth=false){
  const tab=tabs[current];
  const left=tab.getBoundingClientRect().left-strip.getBoundingClientRect().left+
    strip.scrollLeft+(tab.offsetWidth-strip.clientWidth)/2;
  strip.scrollTo({left,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
}
new ResizeObserver(()=>alignStrip()).observe(strip);
// Drag the film with a mouse. Touch devices use native scrolling.
let drag=null;
strip.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button===0)drag={id:e.pointerId,x:e.clientX,left:strip.scrollLeft};
});
strip.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId||!e.buttons)return;
  const delta=e.clientX-drag.x;
  if(!strip.hasPointerCapture(e.pointerId)){
    if(Math.abs(delta)<6)return;
    strip.setPointerCapture(e.pointerId);
  }
  strip.scrollLeft=drag.left-delta;
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  strip.addEventListener(event,()=>{drag=null});
}
function feature(index,animate=true) {
  const previous=current;
  current=wrap(index,featured.length);
  if(animate&&current!==previous&&!reduced.matches){
    const target=current===0?$('.reel'):spot;
    target.animate([{clipPath:'inset(45% 0)'},{clipPath:'inset(0)'}],{duration:290,easing:'cubic-bezier(.16,.75,.24,1)'});
  }
  const g=featured[current],intro=current===0;
  $('.opening').hidden=!intro;
  $('.reel').hidden=!intro;
  spot.hidden=intro;
  if(!intro){
    const key=g.pick||g.frames[0];
    const image=new Image();
    image.className='print';
    image.alt=notes[key]?txt(notes[key][2],notes[key][1]):description(g);
    image.src=still(key);
    image.style.backgroundImage='url("'+still(key,true)+'")';
    image.onload=()=>image.style.removeProperty('background-image');
    spot.querySelector('img').replaceWith(image);
    spot.href='#'+g.id;
    spot.querySelector('h2').textContent=g.title;
    spot.querySelector('.project-link span').textContent=g.frames.length===1?
      txt('View photograph','Открыть фотографию'):txt('View series','Смотреть серию');
  }
  tabs.forEach((tab,i)=>{
    tab.setAttribute('aria-pressed',i===current);
    tab.tabIndex=i===current?0:-1;
  });
  if(strip.contains(document.activeElement))tabs[current].focus({preventScroll:true});
  alignStrip(animate);
  $('#number').textContent=num(current+1);
  $('.counter').style.setProperty('--bar',100*current/(featured.length-1)+'%');
  $('#feature span').textContent=intro?txt('About me','Обо мне'):g.title;
  $('#feature').href='#'+g.id;
}
$('.brand').addEventListener('click',()=>feature(0));
$('footer a').addEventListener('click',()=>feature(0));
$('.steps .next').onclick=()=>feature(current+1);
$('.steps .prev').onclick=()=>feature(current-1);
function showFrame(index) {
  if(!active?.frames)return;
  const keys=active.frames;
  if(keys.length===1&&$('.picture img'))return;
  frame=wrap(index,keys.length);
  if(groupFor(location.hash)===active&&(frame>0||location.hash.includes('/'))){
    history.replaceState(null,'','#'+active.id+'/'+(frame+1));
  }
  const key=keys[frame], note=notes[key];
  const image=new Image();
  image.src=still(key);
  image.draggable=false;
  image.alt=note?txt(note[2],note[1]):active.title+' · '+description(active)+' · '+num(frame+1);
  if(keys.length>1)image.onclick=()=>showFrame(frame+1);
  $('.picture').replaceChildren(image);
  $('.legend .meta').textContent=num(frame+1)+' / '+num(keys.length);
  $('.caption-text').textContent=note?txt(note[0],note[1]):description(active);
  $$('.frames button').forEach((b,i)=>b.setAttribute('aria-pressed',frame===i));
  if(keys.length>1)new Image().src=still(keys[wrap(frame+1,keys.length)]);
}
function display(group,autoplay=false,first=0){
  active=group;
  const movie=group===film;
  $('.picture video')?.pause();
  $('.picture').replaceChildren();
  viewer.classList.toggle('cinema',movie);
  $('.legend').setAttribute('aria-live',movie?'off':'polite');
  viewer.classList.toggle('single',!movie&&group.frames.length===1);
  $('#series-title').textContent=movie?txt('Showreel','Шоурил'):group.title;
  document.title=group.title+' — Mark Ponomarenko';
  $('.frames').replaceChildren();
  if(!viewer.open) viewer.showModal();
  if(movie){
    const v=document.createElement('video');
    v.controls=true; v.playsInline=true; v.preload='metadata';
    v.poster='assets/films/reel.webp?v=4';
    v.src='assets/films/reel.mp4?v=10';
    v.setAttribute('aria-label',txt('Showreel by Mark Ponomarenko with music','Шоурил Марка Пономаренко с музыкой'));
    $('.picture').append(v);
    const tc=$('.legend .meta');
    const tick=(_,info)=>{
      if(!v.isConnected)return;
      tc.textContent=timecode(Math.round((info?.mediaTime??v.currentTime)*25));
      if(info)v.requestVideoFrameCallback(tick);
    };
    tick();
    if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(tick);
    else v.ontimeupdate=()=>tick();
    v.onended=()=>tc.textContent=timecode(500);
    $('.caption-text').textContent='Nocturnal Tension · Suno';
    $('.next-series').href='#photography';
    $('.next-series span').textContent=txt('Photography','Фотографии');
    if(autoplay)v.play().catch(()=>{});
    return;
  }
  const options=filtered().includes(group)?filtered():photographs;
  const next=options[wrap(options.indexOf(group)+1,options.length)];
  $('.next-series').href=options.length===1?'#photography':'#'+next.id;
  $('.next-series span').textContent=options.length===1?txt('Photography','Фотографии'):txt('Next project','Следующая работа');
  if(group.frames.length===1){showFrame(0);return}
  $('.frames').style.setProperty('--n',group.frames.length);
  $('.frames').replaceChildren(...group.frames.map((key,i)=>{
    const b=document.createElement('button'),img=new Image();
    b.setAttribute('aria-label',txt('Photo ','Фото ')+num(i+1));
    img.src=still(key,true); img.alt=''; b.append(img);
    b.onclick=()=>showFrame(i);
    return b;
  }));
  showFrame(first);
}
function dismiss(){
  if(!viewer.open)return;
  $('.picture video')?.pause();
  $('.picture').replaceChildren();
  viewer.close();
  active=null;
  document.title='Mark Ponomarenko — Photography & Film';
}
function exitViewer(){
  if(enteredFromSite) history.back();
  else {
    const destination=active===film?'#top':'#photography';
    history.replaceState(null,'',destination);
    dismiss();
    $(destination).scrollIntoView({behavior:'instant'});
  }
}
function startAt(hash,group){
  const n=Number(hash.split('/')[1]);
  return Number.isInteger(n)&&n>0&&n<=group.frames?.length?n-1:0;
}
function route() {
  const group=groupFor(location.hash);
  if(group) display(group,false,startAt(location.hash,group));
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
  const fromCover=link===spot||link.id==='feature';
  display(group,true,fromCover?Math.max(0,group.frames.indexOf(group.pick)):startAt(link.hash,group));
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
    start=e.touches.length===1&&!e.target.closest('button,a:not(.spotlight),video,.thumbnails')?e.touches[0]:null;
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
  const name=txt('Mark Ponomarenko','Марк Пономаренко');
  $('[data-author]').alt=name;
  tabs[0].title=name; tabs[0].setAttribute('aria-label',name);
  feature(current,false);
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
  liftprofile: ["By the lift","У подъёмника","A figure in blue goggles in profile beside the chairlift."],
  warmth: ["Warming hands","Согреть руки","A skier holds gloved hands close to her face in the fading light."],
  ridgeframe: ["On the ridge","На гребне","A lone metal frame stands on a snowy ridge beneath low clouds."],
  slopelights: ["Slope lights","Огни на трассе","A dark figure faces a line of lights disappearing into the snow."],
  lastrun: ["Last run","Последний спуск","A skier passes below a glowing lamp as mist fills the valley."],
  topstation: ["Upper station","Верхняя станция","A silhouette walks past the railing against the blue evening sky."],
  satin: ["Black satin","Чёрный атлас","A woman in a dark satin shirt turns towards the camera."],
  temple: ["Hand to temple","У виска","A woman in a loose dark shirt holds one hand to her hair."],
  aside: ["Looking away","В сторону","Seated on a white chair, a woman looks past the edge of the frame."],
  arbour: ["In the pavilion","В беседке","A woman in a white dress looks down beneath the patterned arch of a pavilion."],
  noonsun: ["In the sun","На солнце","A woman in a light dress tilts her face into the sun, one arm behind her head."],
  highsteps: ["At the top of the steps","На ступенях","A woman dressed in black shades her eyes at the top of a stairway."],
  windowlight: ["By the window","У окна","A woman covers her mouth with her hand in the cool light of a window."],
  twolights: ["Between lights","Между огнями","Blue light falls across a woman’s shoulder with two amber lights behind her."],
  cobalt: ["Cobalt","Кобальт","A man in dark glasses looks down under deep blue light."],
  fromshade: ["From the shadows","Из тени","Silhouettes in the shade face a sunlit building across the street."],
  misttower: ["In the fog","В тумане","People photograph a tower barely visible through the fog."],
  citrus: ["Citrus","Долька","A hand holds up a slice of citrus against a string of warm lights."],
  amberdoor: ["The open door","Открытая дверь","Amber light crosses a wooden floor and an open door leads into a dark room."],
  awning: ["Under the awning","Под красным навесом","Two women pass a bar framed by a narrow stone alley."],
  pier: ["The pier","Пирс","A sunlit pier reaches into the bay towards a dark headland."],
  halo: ["Backlight","Контровой свет","Low light outlines a solitary figure on a pebble beach."],
  islet: ["White dress","Белое платье","A woman in white faces a rocky island across the bay."],
  shoulder: ["Over the shoulder","Через плечо","A seated woman in a white top turns towards the camera."],
  circles: ["Two circles","Два круга","A circular arch and a footbridge reflected in still water by the sea."],
  ontherocks: ["On the rocks","На скалах","A woman sits beside a bronze dancer on the rocks above the Adriatic."],
  softbox: ["Before the shoot","До начала","Beneath a large softbox, a woman stands with her back to the camera."],
  pause: ["Pause","Пауза","A woman in a black top rests her head on one arm, her other hand raised."],
  rangefinder: ["The camera","Камера","A black camera catches the light against a ribbed dress."],
  reach: ["Arms raised","Руки вверх","A blunt bob framed by two black sleeves."],
  markings: ["Road markings","Разметка","A figure stands on the road beneath a lit tower."],
  rider:['In the saddle','В седле','A rider turns towards the camera as the horse passes a bank of bright windows.'],
  rein:['At the reins','Узда','Two women adjust a bridle on either side of a piebald horse.'],
  arena:['The riding hall','Манеж','A rider pauses beneath the high windows of an indoor arena.'],
  iris:['Carmine','Кармин','A woman looks back over her shoulder, a line of red beneath each eye.'],
  sparks:['Sparks','Искры','A couple embraces under an arch of golden sparks.'],
  rim:['Backlight','Контровой свет','A woman’s hair catches the light in a dark room.'],
  double:['Double Take','Два взгляда','A painted face looks over a man’s shoulder at the bar.'],
  red: ['Red light','Красный свет','A woman lowers her sunglasses and looks into the camera under red neon.'],
  glasses: ['Reflections','Отражения','A smile in profile, shop lights reflected in dark glasses.'],
  suspended: ['Suspended, Khibiny Mountains','Хибины','Three empty chairs hang above a lone figure on the snow in the Khibiny Mountains.'],
  study: ['Light Study, film','Этюд света, плёнка','A strip of sunlight crosses a seated woman’s face as she lifts her hands to her hair.'],
  waterline: ['Waterline, Montenegro','Берег, Черногория','A woman walks along the shore in Montenegro. A white sail is just visible across the water.'],
  flight: ['Birds above the cornice','Птицы над карнизом','A flock circles a sunlit arcade high above the corner of a building.'],
  aster: ['Fujifilm X-Pro1, 2024','Fujifilm X-Pro1, 2024','Purple flowers and their reflection against distant city lights.'],
  'fountains-1': ['A single line on water','Линия на воде','A duck cuts a bright wake across dark, still water.'],
  slit: ['Stripes','Полосы света','One eye looks out from behind a sleeve in slanting light.'],
  'cover-hand': ['Averted','Отворот','A man covers his face with one hand beside a row of diagonal shadows.'],
  chiaroscuro: ['Half light','Полутень','A hand rests at the temple, one side of the face in deep shadow.'],
  'slats-1': ['Eye','Взгляд','A close view of one eye, cheek and the bridge of a nose.'],
  turn: ['Back turned','Со спины','A woman in a black top against a white wall, both hands behind her back.'],
  seated: ['Seated','На полу','A barefoot woman sits in profile and turns towards the camera.'],
  sofa: ['The empty seat','Свободное место','A woman sits at one end of a black sofa beside a tall plant.'],
  backdrop: ['Outside the frame, film','За кадром, плёнка','A studio light hangs over a woman on a stool.'],
  strand: ['Film','Плёнка','Her hair falls across her face as she looks down.'],
  'window-seat': ['By the window','У окна','She rests her cheek on her hand in front of a bright studio window.'],
  roofs: ['Rooftops','Крыши','Red roofs framed by a narrow opening above Kotor.'],
  belfry: ['Two towers','Две башни','A pair of bell towers rise above the tiled roofs of Kotor.'],
  wake: ['The bay','Бухта','A motorboat draws a diagonal line across green water.'],
  voice: ['Voice','Голос','A musician holds a microphone against a plain warm backdrop.'],
  keyboard: ['Hands','Руки','A hand over the keys, the keyboard receding into the frame.'],
  guitar: ['Duet','Дуэт','A guitarist in the foreground turns towards the keyboard player.'],
};

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const mast=$('.mast'), bar=$('.timeline'), clock=$('.clock'), portrait=$('.shot img');
function timecode(frames){
  return [Math.floor(frames/90000),Math.floor(frames/1500)%60,Math.floor(frames/25)%60,frames%25].map(num).join(':');
}
function updatePosition(){
  const y=Math.max(0,window.scrollY);
  const progress=Math.min(1,y/Math.max(1,document.documentElement.scrollHeight-innerHeight));
  mast.classList.toggle('compact',y>36);
  bar.style.transform='scaleX('+progress+')';
  clock.textContent=timecode(Math.round(progress*500));
  portrait.style.transform=reduced.matches?'none':'scale('+(1+.065*Math.min(1,y/innerHeight))+')';
}
window.addEventListener('scroll',updatePosition,{passive:true});
new ResizeObserver(updatePosition).observe(document.body);
reduced.addEventListener('change',updatePosition);
localise(language);
route();
