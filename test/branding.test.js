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
  assert.ok(html.includes('/icons/espen-quiz-blue-192.png'),file);
  assert.ok(html.includes('/icons/espen-quiz-blue-180.png'),file);
  assert.doesNotMatch(html,/\/icons\/jula-\d+\.png/);
 }
 const manifest=JSON.parse(read('manifest.webmanifest'));
 for(const size of [180,192,512]){
  const path='icons/espen-quiz-blue-'+size+'.png';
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

test('shared blue theme is consistent across entry pages, manifest and offline page',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.theme_color,'#0B1830');
 assert.equal(manifest.background_color,'#0B1830');
 for(const file of ['index.html','multi.html','single.html','solo.html','team.html']){
  const html=read(file);
  assert.ok(html.includes('name="theme-color" content="#0B1830"'),file);
  assert.ok(html.includes('/theme.css?v=12'),file);
 }
 assert.match(read('sw.js'),/background:#0B1830/);
 const css=read('theme.css');
 assert.ok(css.includes('--navy:#0B1830;--blue:#285A91;--blue-light:#79B8F3'));
 assert.match(css,/\.jula-app \.feedback-right\{background:radial-gradient\(ellipse at top,#3c6948,#214b37\)/);
 assert.match(css,/\.jula-app \.feedback-wrong\{background:linear-gradient\(145deg,#66363a,#45282e\)/);
});

test('core text, actionable blue and gold combinations meet 4.5:1 contrast',()=>{
 const luminance=hex=>{
  const channels=hex.match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
  return channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
 };
 for(const [fg,bg] of [['F5F7FC','234A76'],['C8D9EC','234A76'],['F0D79A','234A76'],['F0D79A','285A91'],['A8D4FF','234A76'],['F5F7FC','366AA5'],['0B1830','D4AF37'],['F5F7FC','102744'],['B2C9E4','102744']]){
  const values=[luminance(fg),luminance(bg)].sort((a,b)=>b-a);
  const ratio=(values[0]+0.05)/(values[1]+0.05);
  assert.ok(ratio>=4.5,fg+' on '+bg+': '+ratio.toFixed(2));
 }
});
