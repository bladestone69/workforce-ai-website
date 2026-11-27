import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
const read = name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('the Projects catalogue adds one accessible Bladestone link without labeling it a fictional demo',()=>{
 const html=read('work.html');
 assert.match(html,/href="#live-websites">Live websites/);
 assert.match(html,/href="project-live-site\.css\?v=1"/);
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
 assert.match(css,/grid-template-columns:\s*minmax\(0, 28rem\)/);
 assert.match(css,/\.project-live-card:focus-visible/);
 assert.doesNotMatch(css,/@import|https?:/);
});
