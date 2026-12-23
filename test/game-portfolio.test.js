import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const slugs = ["pawzulle","little-monsters","zombie-city","pearl-cove","echoes-of-the-void","dino-copycat","santas-magical-maths-workshop","monster-match","pocket-ferri"];
const escapeRegExp = s => s.replaceAll('.', '\\.');
const screenshotSlugs = slugs.filter(slug => slug !== 'zombie-city');

test('home leads to the nine clearly marked development cards, while released and existing prototypes stay available', () => {
 const home = read('index.html'), work = read('work.html');
 assert.match(home, /href="work\.html#prototypes">Explore Games in Progress/);
 assert.match(home, /href="world-war-toonz\.html"/);
 const prototypes = work.split('id="prototypes">')[1].split('</section>')[0];
 assert.match(work.split('id="prototypes">')[0], /href="world-war-toonz\.html"/);
 assert.match(prototypes, /href="drift-protocol\.html"/);
 assert.match(prototypes, /PopItUp/);
 assert.equal((prototypes.match(/game-wip-card portfolio-card/g) ?? []).length,9);
 for (const slug of slugs) {
   assert.match(prototypes, new RegExp(`class="game-wip-card portfolio-card" href="${escapeRegExp(slug)}\\.html"[\\s\\S]*?Work in Progress`));
   const page = read(slug+'.html');
   assert.match(page, new RegExp(`rel="canonical" href="https://www\\.lockdownstudios\\.com/${slug}"`));
   assert.equal((page.match(/<h1\b/g) ?? []).length,1);
   assert.match(page, /href="work\.html#prototypes"/);
   if (slug === 'pocket-ferri') {
     assert.match(page, /Have a playtest invitation/);
     assert.match(page, /TestFlight/);
     assert.match(page, /Google Play testing link/);
   } else {
     assert.match(page,/class="portfolio-badge">Work in Progress/);
     assert.match(page,/There is no public build or download on this page\./);
   }
   assert.doesNotMatch(page, /https?:\/\/[^" ]+\.apk|\.unitypackage|sandbox:|codex:\/\/|file:\/\/|download="/i);
 }
});

test('CSS checks: mobile naturally stacks legible content and game screenshots; desktop uses zero-min tracks', () => {
 const css=read('game-portfolio.css');
 assert.match(css,/\.portfolio-hero > \*\s*\{ min-width: 0/);
 assert.match(css,/\.portfolio-hero h1[^}]*overflow-wrap: break-word/);
 assert.match(css,/\.portfolio-back[^}]*min-height: 44px/);
 assert.match(css,/\.portfolio-image img[^}]*object-fit: contain/);
 assert.match(css,/@media \(min-width: 720px\)[\s\S]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, \.95fr\)/);
 for (const slug of slugs) {
   const page = read(slug+'.html');
   assert.match(page,/name="viewport" content="width=device-width, initial-scale=1.0"/);
   if(screenshotSlugs.includes(slug)) {
     const src = `images/studio/portfolio/${slug}.jpg`;
     assert.match(page, new RegExp(`<figure class="portfolio-image"><img src="${escapeRegExp(src)}" width="\\d+" height="\\d+" alt="[^"]+"`));
     const jpeg = readFileSync(new URL(src, root));
     assert.ok(jpeg.length<250000, slug);
     assert.equal(jpeg.readUInt16BE(0), 0xFFD8);
     assert.equal(jpeg.includes(Buffer.from('Exif\0\0')), false);
   } else {
     assert.match(page,/class="portfolio-art" aria-hidden="true"/);
     assert.doesNotMatch(page,/class="portfolio-image"/);
   }
 }
});

test('showcase pictures, exact advisor link and Pocket-Ferri gallery', () => {
 const w=read('work.html'), page=read('pocket-ferri.html'), overview=read('websites-apps.html');
 assert.match(overview,/href="https:\/\/www\.financial-advisor\.co\.za\/" target="_blank" rel="noopener noreferrer"/);
 assert.doesNotMatch(overview,/fairbairn-consult\.vercel\.app/);
 const section=w.split('id="prototypes">')[1].split('</section>')[0];
 const pictures=[...section.matchAll(/<img src="([^"]+)" width="\d+" height="\d+" alt="[^"]+"/g)];
 assert.equal(pictures.length,10);
 for(const [,src] of pictures) assert.ok(readFileSync(new URL(src,root)).length>0,src);
 const zombie=section.split('href="zombie-city.html"')[1].split('</a>')[0];
 assert.doesNotMatch(zombie,/<img/);
 assert.match(section,/Android · Submitted for production review<\/span><h3>Pop It Up!<\/h3>/);
 assert.match(section,/Coming soon on Android<\/span><h3>Night Override<\/h3>/);
 assert.match(section,/Android submitted for review · Coming to iPhone and iPad<\/span>/);
 assert.ok(w.includes('https://play.google.com/store/apps/details?id=com.lockdownstudios.mergelab'));
 for(const name of ['pocket-ferri','pocket-ferri-dock','pocket-ferri-postcard']){
   assert.match(page,new RegExp('/'+name+'\\.jpg'));
   const jpeg=readFileSync(new URL('images/studio/portfolio/'+name+'.jpg',root));
   assert.ok(jpeg.length<250000);
   assert.equal(jpeg.readUInt16BE(0),0xFFD8);
   assert.equal(jpeg.includes(Buffer.from('Exif\0\0')),false);
 }
 assert.match(page,/20 ferries, earned 870 tips and finished with three stars/);
});

test('Pocket-Ferri marketing page covers both stores with real gameplay and support', () => {
 const page = read('pocket-ferri.html');
 assert.match(page, /<title>Pocket-Ferri for iOS and Android/);
 assert.match(page, /iPhone, iPad and Android/);
 assert.match(page, /href="\/pocket-ferri-privacy"/);
 assert.match(page, /href="mailto:lockdownstudio021@gmail\.com/);
 assert.match(read('work.html'), /href="pocket-ferri\.html"[^]*?iOS &amp; Android/);
 assert.match(read('sitemap.xml'), /<loc>https:\/\/www\.lockdownstudios\.com\/pocket-ferri<\/loc>/);
 for (const asset of ['images/studio/portfolio/pocket-ferri-iphone.webp', 'images/studio/portfolio/pocket-ferri-ipad.webp', 'studio/media/ferri.mp4', 'studio/pocket-ferri.css']) {
   assert.ok(page.includes('/'+asset));
   assert.ok(readFileSync(new URL(asset, root)).length > 0);
 }
});
