import * as T from 'three';
import {buildPerformance} from './performance.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// A dark studio reflected in the metallic shells. Narrow area lights keep the visor black.
function studioLights(renderer) {
  const w=512,h=256,values=new Float32Array(w*h*4);
  const lights=[
    [.665,.6,.023,.025,[6,5,6]], [.798,.635,.014,.034,[8,8,10]],
    [.966,.55,.012,.18,[8,1,23]], [.535,.52,.008,.16,[1,5,14]],
    [.64,.89,.16,.02,[6,5,10]], [.465,.43,.022,.085,[12,3,.2]],
    [.13,.52,.066,.15,[2,.25,9]], [.24,.78,.028,.07,[3,2,6]]
  ];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const off=(y*w+x)*4;
    values[off]=.014; values[off+1]=.009; values[off+2]=.046; values[off+3]=1;
    for(const [u,v,sx,sy,rgb] of lights){
      const dx=Math.abs(x/w-u)/sx,dy=Math.abs(y/h-v)/sy;
      if(dx>2 || dy>2)continue;
      const f=Math.exp(-(dx**6+dy**6));
      for(let k=0;k<3;k++)values[off+k]+=rgb[k]*f;
    }
  }
  const strip=new T.DataTexture(values,w,h,T.RGBAFormat,T.FloatType);
  strip.mapping=T.EquirectangularReflectionMapping;
  strip.needsUpdate=true;
  const pmrem=new T.PMREMGenerator(renderer);
  const baked=pmrem.fromEquirectangular(strip);
  strip.dispose();pmrem.dispose();
  return baked.texture;
}
function haloTexture(){
  const b=document.createElement('canvas');b.height=b.width=128;
  const c=b.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,1],[.06,.96],[.15,.56],[.31,.23],[.6,.055],[1,0]])g.addColorStop(at,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  return new T.CanvasTexture(b);
}
function makeBalloon(){
  const all=new T.Group(),part=(mesh,c,y)=>{
    const node=new T.Mesh(mesh,new T.MeshStandardMaterial({color:c,roughness:.38,metalness:.24}));
    node.position.y=y;all.add(node);return node;
  };
  const profile=[[.003,-.023],[.008,-.014],[.018,-.001],[.019,.007],[.016,.014],[.009,.019],[0,.021]].map(p=>new T.Vector2(...p));
  for(let i=0;i<12;i++)part(new T.LatheGeometry(profile,4,i*Math.PI/6,Math.PI/6+.002),[0xffad19,0xfff3cc,0xac2aff,0xffbe55][i%4],0);
  part(new T.CylinderGeometry(.005,.004,.007,8),0xec8914,-.03);
  part(new T.CylinderGeometry(.001,.001,.011,5),0xa64b16,-.024);
  part(new T.TorusGeometry(.0184,.0009,5,28),0xffd145,.002).rotation.x=Math.PI/2;
  return all;
}
export async function mountWorld(){
  const area=document.querySelector('.scene'),canvas=area.querySelector('canvas');
  const motion=document.querySelector('#motion'),spin=document.querySelector('#spin');
  const hero=document.querySelector('.hero'),stage=document.querySelector('.stage');
  const options={alpha:true,antialias:true,powerPreference:'low-power',premultipliedAlpha:true};
  const context=canvas.getContext('webgl2',options);
  if(!context)throw Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,...options});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,15);
  const loader=new GLTFLoader();
  const sky=new Image();
  sky.src=new URL('./images/sky.webp',import.meta.url).href;
  const [actor,isle]=await Promise.all([
    loader.loadAsync(new URL('./models/codex.glb',import.meta.url).href),
    loader.loadAsync(new URL('./models/island.glb',import.meta.url).href),sky.decode()
  ]);
  if(!actor.animations.length)throw Error('Missing performance');
  area.querySelector('.cosmos').style.backgroundImage='url("'+sky.src+'")';
  if(renderer.extensions.has('EXT_color_buffer_float'))scene.environment=studioLights(renderer);
  scene.add(new T.HemisphereLight(0xfff4ff,0x854aff,.92));
  const sun=(color,strength,x,y,z)=>{
    const l=new T.DirectionalLight(color,strength);l.position.set(x,y,z);scene.add(l);
  };
  sun(0xffebd5,2.5,-2,4,3);
  sun(0xac4bff,5.5,2,1,-1.6);
  sun(0x36bfff,3.3,-3,1,-1.8);
  sun(0xff65cd,2.4,1,-1,-2);
  const handlight=new T.PointLight(0xff9e3b,.048,.4,1.7);
  handlight.position.set(-.378,.747,.23);scene.add(handlight);
  const actorRoot=actor.scene;
  actorRoot.traverse(obj=>{
    if(!obj.isMesh)return;
    const m=obj.material;
    if(m.name==='Cyan'){
      m.emissive.set(0x36edff);m.emissiveIntensity=1.15;m.toneMapped=false;
      m.color.set(0x07232a);
    }
    if(m.name==='Lime'){
      m.emissive.set(0xc3ff2a);m.emissiveIntensity=1.1;m.toneMapped=false;
      m.color.set(0x1c2102);
    }
    if(m.name==='Amber'){
      m.emissive.set(0xff9e1b);m.emissiveIntensity=1.6;m.toneMapped=false;
      m.color.set(0x652804);
    }
    if(m.name==='Pearl')m.color.multiplyScalar(.79);
  });
  scene.add(actorRoot);
  const player=new T.AnimationMixer(actorRoot);
  player.clipAction(actor.animations[0]).play();
  player.setTime(0);
  const perform=buildPerformance(actorRoot,T);
  const head=actorRoot.getObjectByName('mixamorigHead');
  const island=new T.Group();
  island.position.set(-.443,.925,.24);island.rotation.x=.20;
  island.add(isle.scene);scene.add(island);
  const box=new T.Box3().setFromObject(isle.scene);
  const unit=.24/box.getSize(new T.Vector3()).x;
  isle.scene.scale.setScalar(unit);
  // Tiny ribbons of water follow the face of each cataract in the model's local space.
  const drops=new T.InstancedMesh(new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:0x84fcff,toneMapped:false}),96);
  drops.frustumCulled=false;
  const bead=new T.Object3D();
  island.add(drops);
  function cascade(time){
    for(let i=0;i<drops.count;i++){
      const side=i%2===0?1:-1;
      const fall=side<0?2.068:2.512,z=side<0?3.52:3.369;
      const q=(time*1.17+i*.61803399)%1;
      const stream=q<.79,progress=q/.79,foam=(q-.79)/.21;
      const offset=.47*Math.sin(i*13.44);
      const y=stream?-.05-fall*progress**1.4:-fall+.24*Math.sin(foam*Math.PI);
      const depth=z+.28-.17*offset*side+(stream ? .12*progress:.14+.29*foam);
      bead.position.set((side*1.9+offset)*unit,y*unit,depth*unit);
      bead.scale.set(.00061,stream ? .002+.0015*progress:.001,.00065);
      bead.updateMatrix();
      drops.setMatrixAt(i,bead.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  }
  const balloon=makeBalloon();scene.add(balloon);
  const haze=haloTexture();
  function glow(parent,x,y,z,color,size,opacity=1){
    const s=new T.Sprite(new T.SpriteMaterial({map:haze,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,opacity}));
    s.position.set(x,y,z);s.scale.setScalar(size);parent.add(s);return s;
  }
  const palm=glow(scene,-.378,.723,.326,0xff9131,.20,1);
  glow(scene,-.382,.726,.326,0xffefba,.09,.98);
  glow(scene,-.44,.87,.045,0x9842ff,.66,.65);
  glow(scene,-.052,1.00,-.24,0x6e19ff,1.17,.9);
  const eyes=['LED_Left','LED_Right'].map(id=>actorRoot.getObjectByName(id)).filter(Boolean);
  const eyeLights=eyes.map(()=>glow(scene,0,0,0,0x00dfff,.253,.83));
  const mouth=actorRoot.getObjectByName('LED_Smile');
  const smile=glow(scene,0,0,0,0x00dbff,.17,.72);
  smile.scale.y=.105;
  glow(scene,-.001,.665,.174,0xb7ff28,.169,.6);
  // Place a soft wash over each visor LED. The bones also drive the blink.
  for(const lamp of [...eyeLights,smile]){
    lamp.material.depthTest=false;
    lamp.renderOrder=3;
  }
  const trail=new T.Group();scene.add(trail);
  const tau=2*Math.PI;
  // Two helices meet at the palm and wrap behind the island as well as in front of it.
  const routes=[];
  for(let n=0;n<2;n++){
    const path=[];
    for(let i=0;i<=110;i++){
      const t=i/110,angle=t*tau*1.76+n*Math.PI+.55,r=.003+.16*t;
      path.push(new T.Vector3(-.38-.058*t+r*Math.cos(angle),.722+t*.168+.012*t*Math.cos(angle)-.025*t*Math.sin(angle),.24+.016*(1-t)+r*Math.sin(angle)));
    }
    const line=new T.CatmullRomCurve3(path);routes.push(line);
    const tint=n?0x65eaff:0xff8cf4;
    for(const [radius,alpha] of [[.00087,.94],[.0027,.23],[.0068,.072]]){
      const mesh=new T.Mesh(new T.TubeGeometry(line,140,radius,5,false),
        new T.MeshBasicMaterial({color:tint,transparent:true,opacity:alpha,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
      trail.add(mesh);
    }
  }
  const fireflies=Array.from({length:6},(_,i)=>glow(trail,0,0,0,[0xffb640,0x26bcff,0xff6ae5][i%3],i<2 ? .063:.034));
  const dustCount=520,dots=new T.BufferGeometry();
  const pos=new Float32Array(dustCount*3),colors=new Float32Array(dustCount*3);
  const base=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){
    const v=routes[i%2].getPoint(Math.random());
    const noise=i<390 ? .026:.14;
    for(let k=0;k<3;k++)base[i*3+k]=v.getComponent(k)+(Math.random()-.5)*noise;
    new T.Color([0xfba14f,0xff62ed,0x40ddff,0xffefb1][i%4]).toArray(colors,i*3);
  }
  const vertices=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage);
  dots.setAttribute('position',vertices);dots.setAttribute('color',new T.BufferAttribute(colors,3));
  const sparkles=new T.Points(dots,new T.PointsMaterial({map:haze,size:5,sizeAttenuation:false,vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));
  sparkles.frustumCulled=false;trail.add(sparkles);
  const touch=new T.Vector2(),look=new T.Vector2();
  let t=0,previous=0,frame=0,onScreen=true,playing=true,ok=true,turn=-12;
  function size(){
    const w=area.clientWidth,h=area.clientHeight;
    if(w<2||h<2)return;
    const portrait=innerWidth<=760 && !(innerWidth>=600 && matchMedia('(orientation:landscape)').matches);
    const width=portrait ? .933:Math.max(1.57,.728*w/h);
    const height=width*h/w,cx=portrait?-.178:-.029-.286*width,cy=portrait ? .916:.908;
    camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;
    camera.position.set(cx,cy+.165,4.6);camera.lookAt(cx,cy,0);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2050000/(w*h))));
    renderer.setSize(w,h,false);
    const s=stage.getBoundingClientRect(),a=area.getBoundingClientRect();
    const talk=document.querySelector('#face-talk');
    Object.assign(talk.style,{
      left:(a.left-s.left+w*(.5+(-.03-cx-.266)/width))+'px',
      top:(a.top-s.top+h*(.5+(cy-1.24)/height))+'px',
      width: w*.532/width+'px', height:h*.50/height+'px'
    });
    Object.assign(spin.style,{
      left:(a.left-s.left+w*(.5+(-.438-cx-.146)/width))+'px',
      top:(a.top-s.top+h*(.5+(cy-.925-.16)/height))+'px',
      width:w*.292/width+'px',height:h*.32/height+'px'
    });
    if(!playing || !onScreen)renderer.render(scene,camera);
  }
  size();new ResizeObserver(size).observe(area);
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    const b=area.getBoundingClientRect();
    touch.set(T.MathUtils.clamp(2.6*((e.clientX-b.left)/b.width-.67),-1,1),T.MathUtils.clamp(2*((e.clientY-b.top)/b.height-.43),-1,1));
  });
  hero.addEventListener('pointerleave',()=>touch.set(0,0));
  function render(now){
    if(!ok||!playing||!onScreen||document.hidden)return;
    frame=requestAnimationFrame(render);
    if(previous && now-previous<1000/48-1)return;
    const dt=previous?Math.min((now-previous)*.001,.066):.016;
    previous=now;t+=dt;
    const age=t-turn,u=Math.min(1,age/1.75),pulse=Math.sin(u*Math.PI)**2;
    look.lerp(touch,1-Math.exp(-dt*3.9));
    player.update(dt);
    if(head){
      head.rotateY(look.x*.139);
      head.rotateX(look.y*.093);
      head.rotateZ(pulse*.067);
    }
    perform(dt,t);
    for(let i=0;i<eyes.length;i++){
      const m=eyeLights[i];
      eyes[i].getWorldPosition(m.position);
      m.position.z+=.033;
      m.material.opacity=1.28*Math.min(1,Math.abs(eyes[i].scale.y));
    }
    if(mouth)mouth.getWorldPosition(smile.position);
    cascade(t);
    island.position.y=.925+.009*Math.sin(t*1.8)+pulse*.035;
    island.rotation.y=-.105+.26*Math.sin(t*.57)+look.x*.23+u*u*(3-2*u)*tau;
    island.rotation.z=.023*Math.sin(t*1.3);
    balloon.position.set(-.524+.016*Math.sin(t*.49),1.056+.014*Math.sin(t*1.02)+pulse*.025,.215+.084*Math.cos(t*.49));
    balloon.rotation.y=t*.33;balloon.rotation.z=.095*Math.sin(.86*t);
    handlight.intensity=.045+.009*Math.sin(t*3.4)+pulse*.082;
    palm.material.opacity=.84+.11*Math.cos(t*4)+pulse;
    for(let i=0;i<fireflies.length;i++){
      const life=(.38*t+i/6)%1;
      routes[i%2].getPoint(life,fireflies[i].position);
      fireflies[i].material.opacity=Math.min(1,(1-life)*7)*(.85+pulse);
    }
    for(let i=0;i<dustCount;i++){
      const p=3*i;
      pos[p]=base[p]+.004*Math.sin(t*2+i);
      pos[p+1]=base[p+1]+(.007+.04*pulse)*Math.cos(t*2+(p%37));
      pos[p+2]=base[p+2];
    }
    vertices.needsUpdate=true;
    renderer.render(scene,camera);
  }
  function refresh(){
    cancelAnimationFrame(frame);previous=0;
    if(playing&&onScreen&&!document.hidden&&ok)render(performance.now());
  }
  function controls(){
    motion.hidden=!ok;spin.hidden=!ok||!playing;
    motion.title=playing?'Pause animation':'Play 3D animation';
    motion.setAttribute('aria-label',motion.title);
    motion.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="'+(playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M5 3v18l16-9z')+'"/></svg>';
    area.classList.toggle('still',!playing);
  }
  document.addEventListener('visibilitychange',refresh);
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refresh()}).observe(area);
  new MutationObserver(()=>{onScreen=!document.querySelector('dialog[open]') && area.getBoundingClientRect().bottom>0;refresh()}).observe(document.querySelector('main').parentElement,{attributes:true,attributeFilter:['open'],subtree:true});
  spin.onclick=()=>{if(t-turn>=1.75)turn=t;};
  motion.onclick=()=>{playing=!playing;controls();refresh();};
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',ev=>{if(ev.matches){playing=false;controls();refresh();}});
  canvas.addEventListener('webglcontextlost',()=>{ok=false;area.classList.remove('live');controls();refresh()});
  canvas.addEventListener('webglcontextrestored',()=>{ok=true;controls();refresh();area.classList.add('live')});
  refresh();controls();
  if(ok)area.classList.add('live');
  const booth=document.querySelector('.booth');
  if(booth){
    const lazy=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      lazy.disconnect();
      mountBooth(booth).catch(err=>console.warn('Booth illustration active',err));
    },{rootMargin:'350px'});
    lazy.observe(booth);
  }
}

// Align the virtual lens to the same 1536x1024 plate on every breakpoint.
// One unit of world space is 124 design pixels at the center of the hologram.
async function mountBooth(frame) {
  const canvas=frame.querySelector('canvas'),button=frame.querySelector('#greet');
  const stage=frame.querySelector('.hologram');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)return;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.1;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,4,-4,.1,32);
  const loader=new GLTFLoader(),plate=new Image();
  plate.src=new URL('./images/booth.webp',import.meta.url).href;
  const [ghost,token]=await Promise.all([
    loader.loadAsync(new URL('./models/ghost.glb',import.meta.url).href),
    loader.loadAsync(new URL('./models/coin.glb',import.meta.url).href),plate.decode()
  ]);
  if(renderer.extensions.has('EXT_color_buffer_float'))scene.environment=studioLights(renderer);
  stage.style.backgroundImage='url("'+plate.src+'")';
  scene.add(new T.HemisphereLight(0xfffaff,0xbd50ff,1.44));
  for(const [color,i,x,y,z] of [[0xffe598,3.2,-3,5,2],[0xff8412,3,2,-3,1],[0xfdceff,5,1,1,-3],[0xfff6cc,1.2,2,1,4]]){
    const light=new T.DirectionalLight(color,i);light.position.set(x,y,z);scene.add(light);
  }
  const mixer=new T.AnimationMixer(ghost.scene);
  mixer.clipAction(ghost.animations[0]).play();
  const spirit=ghost.scene;
  scene.add(spirit);
  // Fresnel emission on the curved grid follows the moving arms and the rippling hem.
  spirit.traverse(part=>{
    const m=part.material;
    if(!m || !m.name.endsWith('Lattice'))return;
    m.metalness=0;m.roughness=.72;
    m.color.multiplyScalar(.17);m.emissiveIntensity=1.09;
    m.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
        'float edge = 1.0 - saturate(dot(normalize(normal),normalize(vViewPosition)));',
        'outgoingLight += vec3(0.,.42,1.)*pow(edge,2.6)*2.5+vec3(.2,1.,1.)*pow(edge,9.)*6.;',
        '#include <opaque_fragment>'
      ].join('\n'));
    };
  });
  const glowMap=haloTexture();
  function lightDot(parent,color,w,alpha,x,y,z){
    const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,blending:T.AdditiveBlending,opacity:alpha,transparent:true,toneMapped:false,depthWrite:false}));
    glow.position.set(x,y,z);glow.scale.setScalar(w);parent.add(glow);return glow;
  }
  for(const id of ['GhostEyeL','GhostEyeR']){
    const eye=spirit.getObjectByName(id);
    if(eye)lightDot(eye,0x0dfcff,.87,.88,0,0,.115);
  }
  lightDot(spirit,0x159bff,5.45,.87,0,0,-.92);
  lightDot(scene,0x00ccff,1.7,.96,-.59,-2.37,0);
  const gold=Array.from({length:3},(_,i)=>{
    const coin=token.scene.clone(true);
    lightDot(coin,0xffad29,1.24,.82,0,0,-.035);
    scene.add(coin);
    return coin;
  });
  const tau=2*Math.PI;
  const orbit=(angle,v,radius=1)=>{
    const x=Math.cos(angle),z=Math.sin(angle);
    return v.set(1.83*x*radius,-.26-.73*z-.31*x,1.59*z);
  };
  const orbitPoints=Array.from({length:120},(_,i)=>orbit(tau*i/120,new T.Vector3()));
  const rim=new T.CatmullRomCurve3(orbitPoints,true);
  const path=[[-.62,-2.47,0],[-.28,-2.14,.15],[.42,-1.83,.02],[.85,-1.46,-.52],[.32,-1.21,-.58],[-.31,-1.30,.16],[-.56,-1.19,.43],[.12,-.96,.01]];
  const curl=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)));
  function ribbon(curve,colour,closed){
    for(const [w,a] of [[.005,.89],[.021,.16],[.055,.055]]){
      const obj=new T.Mesh(new T.TubeGeometry(curve,126,w,5,closed),new T.MeshBasicMaterial({color:colour,transparent:true,opacity:a,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
      scene.add(obj);
    }
  }
  ribbon(rim,0xffb544,true);ribbon(curl,0x4bcdff,false);
  const s=new T.BufferGeometry(),count=303,positions=new Float32Array(count*3),shades=new Float32Array(count*3);
  const attr=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);s.setAttribute('position',attr);
  const rand=Array.from({length:count},(_,i)=>{
    new T.Color(i<150?0xffcc63:i%2?0x2eeaff:0xbe87ff).toArray(shades,i*3);
    return new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5);
  });
  s.setAttribute('color',new T.BufferAttribute(shades,3));
  const sparks=new T.Points(s,new T.PointsMaterial({map:glowMap,vertexColors:true,size:5.6,sizeAttenuation:false,depthWrite:false,blending:T.AdditiveBlending,transparent:true,toneMapped:false}));
  sparks.frustumCulled=false;scene.add(sparks);
  let active=true,onScreen=false,raf=0,last=0,t=0,celebrate=-5,ok=true,tilt=0,goal=0;
  const v=new T.Vector3();
  function resize(){
    const w=frame.clientWidth,h=frame.clientHeight;
    if(!w||!h)return;
    const scale=Math.max(w/1536,h/1024);
    const ox=(w-1536*scale)*parseFloat(getComputedStyle(frame.querySelector('img')).objectPosition)/100,oy=(h-1024*scale)*.5;
    const gx=ox+1000*scale,gy=oy+369*scale,px=124*scale;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(1250000/(w*h))));
    renderer.setSize(w,h,false);
    camera.left=-gx/px;camera.right=(w-gx)/px;camera.top=gy/px;camera.bottom=(gy-h)/px;
    camera.position.z=12;camera.updateProjectionMatrix();
    Object.assign(button.style,{left:gx-px*1.6+'px',top:gy-px*1.75+'px',width:3.2*px+'px',height:3*px+'px'});
    if(!active)renderer.render(scene,camera);
  }
  function animate(now){
    if(!ok||document.hidden||!active||!onScreen||document.querySelector('dialog[open]'))return;
    raf=requestAnimationFrame(animate);
    if(last&&now-last<1000/40-1)return;
    const dt=last?Math.min((now-last)*.001,.06):.016;
    last=now;t+=dt;
    const u=Math.min(1,(t-celebrate)/1.4),jump=Math.sin(Math.PI*u)**2,ease=u*u*(3-2*u);
    mixer.update(dt*(1+.8*jump));
    tilt+=(goal-tilt)*(1-Math.exp(-dt*5.5));
    spirit.rotation.y=-.16+.078*Math.sin(t*.97)+tilt*.3;
    spirit.rotation.z=.07+.045*Math.cos(t*1.8)+.19*jump;
    spirit.position.y=.046*Math.sin(t*2)+.22*jump;
    const phase=t*.51+tau*ease;
    for(let i=0;i<3;i++){
      const coin=gold[i],angle=phase+tau*i/3;
      orbit(angle,coin.position,1+.055*jump);
      coin.rotation.set(-.37+.38*Math.cos(angle),.54*Math.sin(angle)+Math.PI*2*Math.pow(.5+.5*Math.cos(.98*t+i*2),5)+tau*ease,.29+.23*Math.cos(t+i));
    }
    for(let i=0;i<count;i++){
      if(i<150){
        orbit(tau*i/150+phase,v).addScaledVector(rand[i],.16+.06*Math.sin(i+t));
      }else if(i<260){
        curl.getPoint((i*.61803+t*.52)%1,v).addScaledVector(rand[i],.16+.2*Math.sin(i+t*2)**2);
      }else {
        v.copy(rand[i]).multiplyScalar(4.1+1.5*jump);
        v.y+=.17*Math.sin(i+t*2);
      }
      v.toArray(positions,i*3);
    }
    attr.needsUpdate=true;
    renderer.render(scene,camera);
    frame.classList.add('awake');
  }
  const pause=frame.querySelector('#pause-ghost');
  function refresh(){
    cancelAnimationFrame(raf);last=0;
    pause.hidden=!ok;button.hidden=!ok||!active;
    pause.title=active?'Pause ghost animation':'Play ghost animation';
    pause.setAttribute('aria-label',pause.title);
    pause.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="'+(active?'M6 4h4v16H6zm8 0h4v16h-4z':'M5 3v18l16-9z')+'"/></svg>';
    animate(performance.now());
  }
  const wave=()=>{if(t-celebrate>1.4)celebrate=t;};
  button.onclick=wave;
  button.onpointermove=e=>{goal=(e.offsetX/button.clientWidth-.5)*2;};
  button.onpointerleave=()=>{goal=0};
  pause.onclick=()=>{active=!active;refresh()};
  for(const selector of ['#remix','#copy-btn'])document.querySelector(selector).addEventListener('click',wave);
  document.querySelector('#idea').addEventListener('input',e=>{if(e.target.value.length===1)wave()});
  resize();
  new ResizeObserver(resize).observe(frame);
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refresh()}).observe(frame);
  document.addEventListener('visibilitychange',refresh);
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('close',refresh));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches){active=false;refresh()}});
  canvas.addEventListener('webglcontextlost',()=>{ok=false;frame.classList.remove('awake');refresh()});
  canvas.addEventListener('webglcontextrestored',()=>{ok=true;refresh()});
}
