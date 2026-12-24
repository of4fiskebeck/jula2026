import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const name='Espen Quiz 2027';

test('all five entry pages use the new app name and home-screen metadata',()=>{
 for(const file of ['index.html','multi.html','single.html','solo.html','team.html']){
  const html=read(file);
  assert.ok(html.includes('<title>'+name+' – '),file);
  assert.ok(html.includes('aria-label="'+name+' – hovedmeny"'),file);
  assert.ok(html.includes('content="'+name+'"'),file);
  assert.ok(html.includes('Espen Quiz <b>2027</b>'),file);
  assert.doesNotMatch(html,/Jula 2026|Jula <b>2026/);
 }
});
test('installed app changes display name without changing app identity or launch URL',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.name,name);
 assert.equal(manifest.short_name,name);
 assert.equal(manifest.id,'/multi.html');
 assert.equal(manifest.start_url,'/multi.html');
 assert.equal(manifest.scope,'/');
});
test('app branding, invites, offline screen and installation help agree',()=>{
 for(const file of ['app.js','multi.js','team.js','install.js','sw.js','room-scanner.js']){
  const source=read(file);
  assert.ok(source.includes(name),file);
  assert.doesNotMatch(source,/Jula 2026|JULA 2026|JULA <span>2026/);
 }
 assert.ok(read('room-scanner.js').includes('jula2026-1754b.web.app'));
 assert.ok(read('app.js').includes('jula2026-v1:'));
 assert.ok(read('multi.js').includes('jula2026-room:'));
 assert.ok(read('solo.js').includes('jula2026-solo-v1:'));
});

test('year-round quiz logo is used by all entry pages and the installed app',()=>{
 for(const file of ['index.html','multi.html','single.html','solo.html','team.html']){
  const html=read(file);
  assert.ok(html.includes('/icons/espen-quiz-192.png'),file);
  assert.ok(html.includes('/icons/espen-quiz-180.png'),file);
  assert.doesNotMatch(html,/\/icons\/jula-\d+\.png/);
 }
 const manifest=JSON.parse(read('manifest.webmanifest'));
 for(const size of [180,192,512]){
  const path='icons/espen-quiz-'+size+'.png';
  const image=readFileSync(new URL('../public/'+path,import.meta.url));
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(image.readUInt32BE(16),size);
  assert.equal(image.readUInt32BE(20),size);
  if(size!==180) assert.ok(manifest.icons.some(i=>i.src==='/'+path&&i.sizes===size+'x'+size));
 }
 assert.doesNotMatch(read('multi.js'),/\/icons\/jula-\d+\.png/);
});

test('all game screens and instructions use numbered lukes rather than December dates',()=>{
 for(const file of ['calendar-ui.js','app.js','intro.js','multi.js','team.js','solo.js','surprise.js']){
  const source=read(file);
  assert.doesNotMatch(source,/desember|julaften|MÅLDATO/i,file);
 }
 assert.match(read('statistics-ui.js'),/1\. desember 2026–6\. januar 2027/);
});
