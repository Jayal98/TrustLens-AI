import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyze} from './engine.mjs';
import {createServer} from './server.mjs';
test('upfront fees and urgency raise concern',()=>{let r=analyze('You have been selected. Pay a registration fee. Act now.','job');assert.equal(r.level,'High concern');assert.ok(r.signals.some(s=>s.id==='payment'));});
test('ordinary messages are not labelled safe',()=>{let r=analyze('See you at lunch tomorrow.');assert.equal(r.level,'No strong signals found');assert.match(r.disclaimer,/do not prove/);});
test('verification codes request flagged',()=>assert.ok(analyze('Share your one-time code immediately.').signals.some(s=>s.id==='credentials')));
test('link parsing never visits destination',()=>{const r=analyze('http://bit.ly/demo','link');assert.deepEqual(r.urls,[{host:'bit.ly',flags:['Unencrypted HTTP','Shortened link hides destination']}]);});
test('claim requires evidence, not true/false verdict',()=>{const r=analyze('A claim about a new law','claim');assert.equal(r.points,0);assert.ok(r.signals.some(s=>s.id==='claim'));});
test('validates category and text',()=>{assert.throws(()=>analyze(''));assert.throws(()=>analyze('x'.repeat(6001)));assert.throws(()=>analyze('abc','constructor'));});
test('AI opt-in sends only known indicator labels; rejects arbitrary data',async()=>{
 let payload;const s=createServer({AI_ENDPOINT:'https://example.test',AI_KEY:'test',AI_MODEL:'test'},async(url,opts)=>{payload=JSON.parse(opts.body);return {ok:true,json:async()=>({choices:[{message:{content:'Verify independently.'}}]})};});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;
 const post=data=>fetch(base+'/api/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 try{
  assert.equal((await fetch(base+'/api/status')).status,200);
  assert.equal((await post({consent:false,category:'job',signalIds:['payment'],language:'English'})).status,400);
  assert.equal((await post({consent:true,category:'job',signalIds:['unknown'],language:'English'})).status,400);
  const response=await post({consent:true,category:'job',signalIds:['payment'],language:'Telugu',message:'PRIVATE TEXT'});
  assert.equal(response.status,200);assert.equal((await response.json()).explanation,'Verify independently.');
  assert.ok(JSON.stringify(payload).includes('Upfront payment request'));assert.ok(!JSON.stringify(payload).includes('PRIVATE TEXT'));
 }finally{await new Promise(r=>s.close(r));}
});
test('unconfigured AI fails gracefully and static assets load',async()=>{
 const s=createServer({});await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;
 try{assert.equal((await(await fetch(base+'/api/status')).json()).aiAvailable,false);const page=await fetch(base);assert.equal(page.status,200);assert.match(await page.text(),/TrustLens/);assert.equal((await fetch(base+'/api/explain',{method:'POST'})).status,503);assert.equal((await fetch(base+'/server.mjs')).status,404);}
 finally{await new Promise(r=>s.close(r));}
});
