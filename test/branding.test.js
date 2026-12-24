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
