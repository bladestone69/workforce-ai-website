import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer, Box3, Vector3} from 'three';
const read = name => readFileSync(new URL('../'+name,import.meta.url));
const page=read('index.html').toString();
const load = async name=>{
  const b=read('studio/models/'+name+'.glb');
  assert.ok(b.length<3500000);
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
};

test('The homepage has a first-paint illustration and independent playback controls',()=>{
  assert.match(page,/fetchpriority="high" src="studio\/images\/worldbuilder.webp"/);
  assert.match(page,/id="motion"/);
  assert.match(page,/aria-label="Spin the floating kingdom"/);
  assert.match(page,/kind="captions".*film.vtt/);
  assert.match(read('studio/media/film.vtt').toString(),/^WEBVTT/);
  assert.doesNotMatch(page,/noindex|studio-preview/);
  for(const [,url] of page.matchAll(/(?:href|src)="(studio\/(?!world.js)[^"]+)"/g)){
    assert.ok(statSync(new URL('../'+url.split('?')[0],import.meta.url)).size>0,url);
  }
  const js=read('studio/home.js').toString();
  const games=Array.from(js.matchAll(/\{id:'(\w+)', title:/g),x=>x[1]);
  assert.deepEqual(games,['pop','merge','ferri','paw','crucible','bramble','blockz']);
  for(const id of games){
    assert.equal(read('studio/media/'+id+'.mp4').toString('ascii',4,8),'ftyp');
    assert.equal(read('studio/images/games/'+id+'.webp').toString('ascii',8,12),'WEBP');
  }
});
test('The actor is skinned and animated with live eyes and a four second loop',async()=>{
  const {scene,animations}=await load('codex');
  const mixer=new AnimationMixer(scene);
  mixer.clipAction(animations[0]).play();
  assert.ok(Math.abs(animations[0].duration-4)<.01);
  assert.ok(scene.getObjectByProperty('isSkinnedMesh',true));
  const head=scene.getObjectByName('mixamorigHead'),eye=scene.getObjectByName('LED_Left');
  assert.ok(head.isBone && eye.isBone);
  let blink=false;
  for(let i=0;i<=120;i++){
    mixer.setTime(i/30);
    if(eye.scale.y<.4)blink=true;
    assert.ok(eye.getWorldPosition(new Vector3()).y>.9);
  }
  assert.ok(blink);
});
test('The castle is a self-contained mesh within the web triangle budget',async()=>{
  const {scene}=await load('island');
  const bounds=new Box3().setFromObject(scene).getSize(new Vector3());
  assert.ok(bounds.y/bounds.x>1 && bounds.y/bounds.x<1.5);
  let tris=0;
  scene.traverse(n=>{if(n.isMesh)tris+=(n.geometry.index||n.geometry.attributes.position).count/3;});
  assert.ok(tris>=10000&&tris<=52000);
});

test('The gallery includes the actor, kingdom, ghost and coin with local buffers',()=>{
  const gallery=read('3d-models.html').toString();
  for(const id of ['codex','kingdom','ghost','coin']){
    assert.ok(gallery.includes('data-model="'+id+'"'));
    const dir=['coin','ghost'].includes(id)?'':'showroom/';
    const bytes=read('studio/models/'+dir+id+'.glb');
    assert.equal(bytes.readUInt32LE(8),bytes.length);
    const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)));
    assert.ok(gltf.buffers.every(b=>!b.uri));
    assert.ok((gltf.images||[]).every(im=>!im.uri));
    if(id==='ghost'){
      assert.ok(gltf.animations?.length);
      assert.ok(gltf.nodes.some(n=>n.name==='GhostCrown'));
      assert.ok(gltf.meshes.some(m=>m.primitives.some(p=>p.targets?.length>=3)));
    }
  }
  assert.match(page,/Say hello to the crowned ghost/);
  assert.match(page,/Pause ghost animation/);
});
