'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const games = [
  {id:'pop', title:'Pop It Up', full:'Pop It Up: Balloon Challenge', type:'Arcade', text:'A screen full of balloons and one more combo to go. Pop the right colours in quick succession to trigger Overdrive.'},
  {id:'merge', title:'Merge Lab', type:'Monster puzzles', portrait:true, text:'Match the little monsters, break the crystals and watch one move set off a whole cascade.'},
  {id:'ferri', title:'Pocket-Ferri', type:'Harbour management', portrait:true, text:'Guide each boat to its matching dock. Reload supplies and keep the queue moving as the harbour fills up.', page:'pocket-ferri'},
  {id:'paw', title:'PawZulle', type:'Rescue puzzles', portrait:true, text:'Tap groups of matching supplies to break through crates and reach a stranded pup. This clip shows an earlier build.', page:'pawzulle'},
  {id:'crucible', title:'Crucible Drift', type:'Physics puzzle', text:'Pour a stream of grains over a tipping beam. A small change in balance sends the whole flow in a new direction.'},
  {id:'bramble', title:'Bramblebell Village', type:'Cosy adventure', text:'Tend your crops, help your neighbours and follow the villagers towards the mist at the edge of town.'},
  {id:'blockz', title:'BlockZ: Reactor', type:'Block puzzle', full:'BlockZ: Reactor', portrait:true, text:'Fit shapes onto the board and clear lines to set off a Nova Chain. Leave just enough room for the next piece.'}
];

const menu = $('#menu');
const navigation = $('#nav');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open',open);
}
menu.onclick = () => toggleMenu(!navigation.classList.contains('open'));
const studioMenu = document.querySelector('.studio-menu');
document.addEventListener('click', event => {
  if (!studioMenu.contains(event.target) || event.target.closest('a')) studioMenu.open = false;
  if (!menu.contains(event.target) && !event.target.closest('summary')) toggleMenu(false);
});
document.addEventListener('focusin', event => {
  if (!studioMenu.contains(event.target)) studioMenu.open = false;
});
document.addEventListener('keydown', event => {
  if(event.key==='Escape' && studioMenu.open) {
    studioMenu.open=false;
    studioMenu.querySelector('summary').focus();
    return;
  }
  if(event.key==='Escape' && navigation.classList.contains('open')) {toggleMenu(false); menu.focus();}
});
const tabs = $$('#nav > a[href^="#"], #nav a[href="#studio"]');
function markSection() {
  const current = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3
    ? tabs.at(-1)
    : tabs.filter(a => $(a.hash).getBoundingClientRect().top <= innerHeight * .36).at(-1) || tabs[0];
  studioMenu.classList.toggle('current',current.hash==='#studio');
  tabs.forEach(link => {
    if (current === link) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll',markSection,{passive:true});
addEventListener('resize',()=>{markSection();if(innerWidth>760)toggleMenu(false)});
markSection();
for (const a of $$('.directory a, .links a')) {

  if(a.closest('.directory')) a.insertAdjacentHTML('beforeend',icon('out'));
}
if(!reducedMotion.matches){
  for (const [x,y] of [[14,8],[36,16],[45,33],[49,67],[62,50],[68,7],[92,19],[94,64],[40,82],[26,90],[60,13],[90,42],[7,78],[52,23],[59,69],[72,66],[3,30]]) {
    const point=document.createElement('i');
    point.style.cssText='left:'+x+'%;top:'+y+'%;--glow:'+(x%3?'#834eff':'#ffc454')+';animation-delay:-'+(x*y%46)/10+'s';
    $('.sparks').append(point);
  }
}

const score=$('#score'), sound=$('#sound'), film=$('#film'), clip=$('#game-video');
const cinema=$('#film-dialog'), details=$('#game-dialog');
score.volume=.48;
function reflectAudio() {
  const playing=!score.paused;
  sound.setAttribute('aria-pressed',String(playing));
  sound.title = playing ? 'Pause Signal at Dawn' : 'Play Signal at Dawn';
  sound.setAttribute('aria-label',sound.title);
  $('.sound-label').textContent = playing ? 'Signal at Dawn' : 'Sound off';
}
score.onplay=score.onpause=score.onended=reflectAudio;
sound.onclick=async()=>{
  if(!score.paused) return score.pause();
  try{await score.play()}catch{ $('.sound-label').textContent='Audio unavailable'; }
};
function startVideo(video) {
  if (video === clip && reducedMotion.matches) return;
  video.play().catch(()=>{ /* The native controls remain available. */ });
}
$('#watch').onclick=()=>{
  score.pause();
  cinema.showModal();
  startVideo(film);
};
for (const modal of [cinema,details]) {
  modal.querySelector('.close').onclick=()=>modal.close();
  modal.addEventListener('click',e=>{
    const rect=modal.getBoundingClientRect();
    if(e.target===modal && (e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)) modal.close();
  });
  modal.addEventListener('close',()=>modal.querySelector('video').pause());
}
$('.modal-foot a[href="#community"]').onclick=()=>cinema.close();

let gameIndex=0;
const shelf=$('#shelf');
function openGame(index){
  gameIndex=(index+games.length)%games.length;
  const game=games[gameIndex];
  details.classList.toggle('portrait',Boolean(game.portrait));
  $('#game-title').textContent=game.full||game.title;
  $('#genre').textContent=game.type;
  $('#game-copy').textContent=game.text;
  $('#counter').textContent=(gameIndex+1)+' / '+games.length;
  $('#more').hidden=!game.page;
  if(game.page)$('#more').href=game.page+'.html';
  else $('#more').removeAttribute('href');
  clip.src='studio/media/'+game.id+'.mp4';
  clip.setAttribute('aria-label',game.title+' gameplay');
  clip.preload='metadata';
  if(!details.open)details.showModal();
  details.scrollTop=0;
  startVideo(clip);
}
games.forEach((game,i)=>{
  const card=document.createElement('button');
  card.className='card';
  card.dataset.id=game.id;
  card.setAttribute('aria-label','Preview '+(game.full||game.title)+' gameplay');
  card.setAttribute('aria-haspopup','dialog');
  card.innerHTML='<span class="cover"><img src="studio/images/games/'+game.id+'.webp" alt="" '+(i>3?'loading="lazy"':'')+'></span>'+
    '<span class="caption"><span><strong>'+game.title+'</strong><small>'+game.type+'</small></span><span class="round outline">'+icon('play')+'</span></span>';
  card.onclick=()=>openGame(i);
  shelf.append(card);
});
function moveShelf(dir) {
  const distance=shelf.children[1].offsetLeft-shelf.children[0].offsetLeft;
  const limit=shelf.scrollWidth-shelf.clientWidth;
  const position=shelf.scrollLeft;
  let target=position+dir*distance;
  if(dir<0 && position<=2) target=limit;
  if(dir>0 && position>=limit-2) target=0;
  shelf.scrollTo({left:Math.min(limit,Math.max(0,target))});
}
shelf.addEventListener('scrollend',()=>{
  const frame=shelf.getBoundingClientRect();
  const visible=[...shelf.children].filter(c=>c.getBoundingClientRect().left>=frame.left-2 && c.getBoundingClientRect().right<=frame.right+2);
  $('#gallery-status').textContent='Showing '+visible.map(c=>c.querySelector('strong').textContent).join(', ');
});
for(const [selector, step] of [['.prev',-1],['.next',1]]) {
  $('#games '+selector).onclick=()=>moveShelf(step);
  $('#game-dialog '+selector).onclick=()=>openGame(gameIndex+step);
}
details.addEventListener('keydown',e=>{
  if(e.target===clip) return;
  if(e.key==='ArrowLeft') openGame(gameIndex-1);
  if(e.key==='ArrowRight') openGame(gameIndex+1);
});

const pitches=[
  'A platformer where a tiny ghost can only fly when it’s scared.',
  'A racing game where a taxi-driving tortoise gets faster every time a passenger falls asleep.',
  'A puzzle game where a lighthouse keeper can move islands by turning the light.',
  'A rhythm game where a robot DJ has to keep a volcano asleep with the perfect beat.',
  'A farming game where a baby dragon grows flowers by sneezing.',
  'A stealth game where a penguin leaves squeaky footprints that you can pick up and move.'
];
let sample=0,draft='',lastSuggestion='';
const idea=$('#idea'), statusText=$('#pitch-status'), copyButton=$('#copy-btn');
const defaultHint=statusText.textContent;
function updateIdea(){
  statusText.textContent=defaultHint;
  copyButton.disabled=!idea.value.trim();
  $('#copy-btn span').textContent='Copy idea';
  $('#remix').innerHTML=icon('shuffle')+(draft && lastSuggestion===idea.value?'Restore my idea':idea.value===lastSuggestion && !!lastSuggestion?'Another idea':'Try an example');
}
idea.oninput=updateIdea;
$('#remix').onclick=()=>{
  if(draft && idea.value===lastSuggestion){
    idea.value=draft;
    draft='';lastSuggestion='';
  } else {
    if(idea.value!==lastSuggestion)draft=idea.value;
    lastSuggestion=pitches[sample++ % pitches.length];
    idea.value=lastSuggestion;
  }
  updateIdea();
  idea.focus();
  idea.setSelectionRange(idea.value.length,idea.value.length);
};
copyButton.onclick=async()=>{
  const value=idea.value.trim();
  if(!value)return;
  try {
    await navigator.clipboard.writeText(value);
    $('#copy-btn span').textContent='Copied';
    statusText.textContent='Copied. Open the post and paste your idea into a comment.';
  }catch{
    idea.focus();idea.select();
    statusText.textContent='Your idea is selected. Copy it, then paste it on YouTube.';
  }
};
updateIdea();

// Keep the original illustration instantly available and avoid loading 3D on metered connections.
const motion = document.querySelector('#motion');
const start = async () => {
  motion.disabled = true;
  try {
    const {mountWorld} = await import('./world.js');
    await mountWorld();
  } catch (err) {
    document.querySelector('.scene').classList.remove('live');
    motion.hidden = true;
    console.warn('Studio illustration active',err);
  } finally { motion.disabled = false; }
};
if (reducedMotion.matches || navigator.connection?.saveData) {
  motion.hidden = false;
  motion.title = 'Play 3D animation';
  motion.setAttribute('aria-label',motion.title);
  motion.innerHTML = icon('play');
  motion.onclick = start;
} else if ('WebGL2RenderingContext' in window) {
  if ('requestIdleCallback' in window) requestIdleCallback(start, {timeout:1500});
  else setTimeout(start, 300);
}
