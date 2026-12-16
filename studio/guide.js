import { lines, guard, localChoice } from './answers.js';
import { openCall } from './call.js';

const $ = s=>document.querySelector(s);
const guide=$('#guide'),talk=$('#face-talk'),intro=$('.intro'),form=$('#guide-form');
const line=$('#guide-line'),input=$('#ask-guide'),note=$('#guide-note'),mic=$('#dictate');
const replay=$('#say-again'),quiet=$('#quiet'),go=$('#guide-visit'),score=$('#score');
const voice=new Audio();
voice.preload='none';
const links={
  games:['Preview the games','#games'],idea:['Pitch your game','#community'],youtube:['Visit the channel','https://www.youtube.com/@lockdownstudios1'],
  film:['Play the film','#film'],art:['Turn the models in 3D','/3d-models#showroom'],ai:['AI services','/ai-automation'],
  studio:['Inside the studio','#studio'],web:['Website options','/websites-apps'],apps:['Explore apps','/apps'],
  contact:['Send a project brief','#contact'],book:['Choose a preferred time','#call'],price:['Explore services','/services'],
  music:['Listen to Bladestone','https://bladestone.app/'],forge:['Explore SpriteForge','/spriteforge/studio'],
  learn:['Meet EarlyLearn','/earlylearn-launch'],private:['Public projects','/work'],unknown:['Explore the studio','#studio'],
  thanks:['More on YouTube','https://www.youtube.com/@lockdownstudios1']
};
let muted=false,turn=0,current='hello',playing=false;
let recording,context,analyser,samples,frame;
function expression(active,level=0){
  window.dispatchEvent(new CustomEvent('codex-speech',{detail:{active,level}}));
}
function unlock(){
  if(!window.AudioContext)return;
  try{
    if(!context){
      context=new AudioContext();
      analyser=context.createAnalyser();analyser.fftSize=1024;
      const source=context.createMediaElementSource(voice);
      source.connect(analyser);analyser.connect(context.destination);
      samples=new Uint8Array(analyser.fftSize);
    }
    if(context.state==='suspended')context.resume().catch(()=>{});
  }catch{analyser=null;}
}
function listenToAudio(){
  if(voice.paused||voice.ended||voice.muted||guide.hidden)return;
  let sum=0;
  if(analyser){
    analyser.getByteTimeDomainData(samples);
    for(const sample of samples)sum+=((sample-128)/128)**2;
  }
  const magnitude=analyser ? Math.min(1,Math.sqrt(sum/samples.length)*5.6) : 0;
  expression(true,magnitude);
  frame=requestAnimationFrame(listenToAudio);
}
function idle(){
  cancelAnimationFrame(frame);playing=false;
  guide.classList.remove('speaking');
  replay.textContent='Replay';expression(false);
}
function stop(){voice.pause();idle();}
function cancelMic(){if(recording){recording.abort();recording=null;mic.classList.remove('listening');}}
function quietAll(){turn++;cancelMic();stop();form.removeAttribute('aria-busy');$('#send-guide').disabled=false;}
voice.onplaying=()=>{
  if(guide.hidden||muted){stop();return;}
  playing=true;replay.textContent='Stop';guide.classList.add('speaking');
  cancelAnimationFrame(frame);listenToAudio();
};
voice.onpause=()=>{if(voice.paused)idle()};
voice.onended=idle;
voice.onwaiting=()=>{cancelAnimationFrame(frame);expression(false)};
function speak(id){
  quietAll();
  current=Object.hasOwn(lines,id)?id:'unknown';
  note.textContent='';
  line.textContent=lines[current];
  const link=links[current];
  go.hidden=!link;
  if(link){
    go.textContent=link[0]+' ↗';go.href=link[1];go.target=link[1].startsWith('https:')?'_blank':'_self';go.rel='noopener';
  }
  if(muted)return;
  const mine=turn;
  unlock();score.pause();
  voice.src='/studio/voice/'+current+'.mp3';
  voice.play().catch(()=>{
    if(mine===turn){idle();note.textContent='Audio paused. Tap Replay to listen.';}
  });
}
function show(){
  intro.hidden=true;guide.hidden=false;
  talk.setAttribute('aria-expanded','true');
  document.querySelector('.hero').classList.add('talking');
  speak('hello');
  $('#dismiss-guide').focus({preventScroll:true});
}
function dismiss(focus=true){
  quietAll();guide.hidden=true;intro.hidden=false;
  document.querySelector('.hero').classList.remove('talking');
  talk.setAttribute('aria-expanded','false');
  input.value='';note.textContent='';
  if(focus)talk.focus({preventScroll:true});
}
talk.onclick=()=>guide.hidden?show():speak('hello');
$('#dismiss-guide').onclick=()=>dismiss();
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!guide.hidden&&!document.querySelector('dialog[open]'))dismiss()});
document.querySelectorAll('[data-topic]').forEach(el=>el.onclick=()=>speak(el.dataset.topic));
function book(){quietAll();openCall();}
$('#codex-book').onclick=book;
go.addEventListener('click',e=>{
  const target=links[current]?.[1];
  if(target==='#call'){e.preventDefault();book();return;}
  if(target==='#film'){e.preventDefault();dismiss(false);$('#watch').click();return;}
  dismiss(false);
});
quiet.onclick=()=>{
  muted=!muted;quiet.textContent=muted?'Unmute':'Mute';
  quiet.setAttribute('aria-pressed',String(muted));
  if(muted)stop();else speak(current);
};
replay.onclick=()=>{
  if(playing){stop();return;}
  muted=false;quiet.setAttribute('aria-pressed','false');quiet.textContent='Mute';speak(current);
};
form.addEventListener('submit',async e=>{
  e.preventDefault();
  const question=input.value.trim();
  if(question.length<2){note.textContent='Please type a question first.';return;}
  quietAll();unlock();
  const locked=guard(question);
  if(locked){input.value='';speak(locked);return;}
  const mine=turn;
  form.setAttribute('aria-busy','true');$('#send-guide').disabled=true;
  note.textContent='Finding a studio answer…';
  let id;
  try{
    const r=await fetch('/api/codex',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),signal:AbortSignal.timeout(7000)});
    if(r.ok)id=(await r.json()).id;
  }catch{ /* The same public lines also work with local routing. */ }
  if(mine!==turn||guide.hidden)return;
  if(input.value.trim()===question)input.value='';
  speak(Object.hasOwn(lines,id)?id:localChoice(question));
});
const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
if(Recognizer && window.isSecureContext && document.permissionsPolicy?.allowsFeature?.('microphone')!==false){
  mic.hidden=false;
  mic.onclick=()=>{
    if(recording){recording.stop();return;}
    quietAll();
    const rec=new Recognizer();
    recording=rec;rec.lang='en-ZA';rec.interimResults=false;rec.continuous=false;
    mic.classList.add('listening');
    note.textContent='Listening… Review your words before you send.';
    rec.onresult=e=>{
      if(recording!==rec)return;
      input.value=e.results[0][0].transcript.slice(0,250);
      note.textContent='Review your question, then tap the arrow.';
    };
    rec.onerror=()=>{if(recording===rec)note.textContent='Voice input unavailable. Type your question instead.';};
    rec.onend=()=>{if(recording===rec){recording=null;mic.classList.remove('listening');if(note.textContent.startsWith('Listening'))note.textContent='';}};
    try{rec.start();}catch{cancelMic();note.textContent='Please type your question.';}
  };
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)quietAll()});
document.addEventListener('play',e=>{if(e.target!==voice&&!guide.hidden)quietAll();},true);
new IntersectionObserver(([entry])=>{if(!entry.isIntersecting&&!guide.hidden)quietAll();}).observe(guide);
window.addEventListener('pagehide',quietAll);
$('#nav-talk').addEventListener('click',()=>{if(guide.hidden)show()});
window.addEventListener('hashchange',()=>{
  if(location.hash==='#talk'&&guide.hidden)show();
  else if(!guide.hidden&&location.hash!=='#talk')dismiss(false);
});
if(location.hash==='#talk'&&guide.hidden)show();
