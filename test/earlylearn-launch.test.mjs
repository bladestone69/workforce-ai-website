import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('homepage placement adds one teaser without changing any existing public content or tracking',()=>{
 const home=read('index.html').replaceAll('\r\n','\n');
 const teaser=/        <section class="section earlylearn-teaser"[\s\S]+?<\/section>\n\n/;
 assert.match(home,teaser);
 assert.equal((home.match(/id="earlylearn-news"/g)??[]).length,1);
 assert.match(home,/id="contact-form"/);
 assert.ok(home.includes("spriteforge/promo.js"));
 assert.match(home,/Explore Games in Progress/);
 assert.match(home,/href="earlylearn-launch\.html">Read the EarlyLearn launch story/);
});
test('story preserves the supplied artwork, uses honest launch terms, and only sends visitors to the approved free browser path',()=>{
 const source=read('earlylearn-launch.html'), bytes=readFileSync(new URL('../images/studio/earlylearn/launch-poster.png',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'200f7a12bb5427419f51f426bdb5d25aff6b5e825d408c67dbffc67733a1fa31');
 assert.match(source,/rel="canonical" href="https:\/\/www\.lockdownstudios\.com\/earlylearn-launch"/);
 assert.match(source,/property="og:image"[^>]+launch-poster\.png/);
 assert.match(source,/img src="images\/studio\/earlylearn\/launch-poster\.png" alt="[^"]+" width="720" height="720"/);
 assert.match(source,/Nine games in one Android app/);
 assert.match(source,/R49<\/strong> once-off at launch/);
 assert.match(source,/not on sale yet; purchase details will follow/);
 assert.deepEqual([...source.matchAll(/<a[^>]+href="(https:\/\/[^"]+)"/g)].map(x=>x[1]),['https://earlylearn.fun/play']);
 assert.doesNotMatch(source,/<form|<script|<iframe|checkout|\.apk|Buy now|limited time/i);
});
