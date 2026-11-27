import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read = name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('the Projects catalogue adds one accessible Bladestone link without labeling it a fictional demo',()=>{
 const html=read('work.html');
 assert.match(html,/href="#live-websites">Live websites/);
 assert.match(html,/href="project-live-site\.css\?v=2"/);
 const live=html.split('id="live-websites"')[1].split('</section>')[0];
 assert.match(live,/id="live-websites-title"/);
 assert.match(live,/<a href="https:\/\/bladestone\.app\/" class="project-live-card">/);
 assert.match(live,/<h3>Bladestone<\/h3>/);
 assert.match(live,/Visit bladestone\.app/);
 assert.doesNotMatch(live,/fictional|buy|licensed|download|iframe/i);
 assert.equal((html.match(/href="https:\/\/bladestone\.app\//g)??[]).length,1);
 const demos=html.split('id="demos"')[1].split('</section>')[0];
 assert.match(demos,/Three fictional businesses/);
 assert.doesNotMatch(demos,/bladestone\.app/);
});
test('the live-site card fits narrow screens and retains a visible keyboard focus',()=>{
 const css=read('project-live-site.css');
 assert.match(css,/grid-template-columns:\s*repeat\(auto-fit, minmax\(min\(100%, 17rem\), 1fr\)\)/);
 assert.match(css,/\.project-live-card:focus-visible/);
 assert.doesNotMatch(css,/@import|https?:/);
});

test('EarlyLearn appears beside Bladestone and redirects no visitors automatically',()=>{
 const work=read('work.html');
 const live=work.split('id="live-websites"')[1].split('</section>')[0];
 assert.match(live,/<a href="https:\/\/earlylearn\.fun\/" class="project-live-card project-earlylearn-card">/);
 assert.match(live,/<h3>EarlyLearn<\/h3>/);
 assert.match(live,/<h3>Bladestone<\/h3>/);
 assert.equal((live.match(/href="https:\/\/earlylearn\.fun\//g)??[]).length,1);
});

test('only public test signup links point to the club; fallback and game feedback stay available',()=>{
 const work=read('work.html'), drift=read('drift-protocol.html'), service=read('games-interactive.html');
 const club=/href="https:\/\/gametester\.club\//g;
 assert.equal((work.match(club)??[]).length,1);
 assert.equal((drift.match(club)??[]).length,2);
 assert.equal((service.match(club)??[]).length,1);
 assert.match(work,/href="games-interactive\.html#testing-pool">Mobile testing interest form/);
 assert.match(service,/id="testing-pool"/);
 assert.match(service,/<form id="testing-pool-form"/);
 assert.match(drift,/id="feedback"/);
 assert.match(drift,/data-drift-start/);
 assert.match(drift,/drift-project\.js/);
});

test('homepage has a single music spotlight immediately after EarlyLearn and links to the live artist site',()=>{
 const home=read('index.html');
 assert.match(home,/<section class="bf-home"[\s\S]*?<\/section>\s*<section class="earlylearn-teaser"[\s\S]*?<\/section>\s*<section class="section bladestone-home"/);
 const spot=home.split('aria-labelledby="bladestone-home-title"')[1].split('</section>')[0];
 assert.match(spot,/<h2 id="bladestone-home-title">Bladestone: Music for Every World<\/h2>/);
 assert.match(spot,/href="https:\/\/bladestone\.app\/">Listen on Bladestone/);
 assert.doesNotMatch(spot,/buy|order|licensed|download|stream free/);
 assert.equal((home.match(/href="https:\/\/bladestone\.app\//g)??[]).length,1);
});
