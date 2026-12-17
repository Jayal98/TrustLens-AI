import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {analyze,categories} from './engine.mjs';
const assets={'/':'index.html','/index.html':'index.html','/app.mjs':'app.mjs','/engine.mjs':'engine.mjs','/styles.css':'styles.css'};
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
export function createServer(env=process.env,fetcher=fetch) {
  const configured=Boolean(env.AI_ENDPOINT&&env.AI_MODEL&&env.AI_KEY);
  return http.createServer(async (req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    res.setHeader('Cache-Control','no-store');
    function json(code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));}
    const path=new URL(req.url,'http://localhost').pathname;
    try {
      if(req.method==='GET'&&path==='/api/status') return json(200,{aiAvailable:configured});
      if(req.method==='GET'&&assets[path]) {
        const filename=assets[path];
        const body=await readFile(new URL(filename,import.meta.url));
        res.writeHead(200,{'Content-Type':mime[filename.slice(filename.lastIndexOf('.'))]}); return res.end(body);
      }
      if(req.method!=='POST'||path!=='/api/explain') return json(404,{error:'Not found'});
      if(!configured)return json(503,{error:'Optional AI provider is not configured.'});
      if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'JSON required'});
      let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>24000)return json(413,{error:'Request too large'});}
      let data;try{data=JSON.parse(body)}catch{return json(400,{error:'Invalid JSON'});}
      if(data?.consent!==true)return json(400,{error:'Explicit consent required'});
      if(!Object.hasOwn(categories,data.category)||!Array.isArray(data.signalIds)||data.signalIds.length>10)return json(400,{error:'Invalid summary'});
      // Reconstruct a fixed allowlist. Raw message text, URLs and domain names are never sent.
      const known={pressure:'Urgency or pressure',payment:'Upfront payment request',credentials:'Sensitive information request',reward:'Unsolicited reward',jobpayment:'Employment-fee signal',secrecy:'Request for secrecy',channel:'Off-platform contact',viral:'Viral sharing pressure',url:'Link structure needs review',claim:'Claim requires evidence'};
      if(data.signalIds.some(id=>typeof id!=='string'||!Object.hasOwn(known,id)))return json(400,{error:'Invalid indicator'});
      const languages=['English','Telugu','Spanish'];
      if(!languages.includes(data.language))return json(400,{error:'Invalid language'});
      const endpoint=new URL(env.AI_ENDPOINT);
      if(endpoint.protocol!=='https:'&&!(endpoint.protocol==='http:'&&['localhost','127.0.0.1'].includes(endpoint.hostname)))return json(500,{error:'AI endpoint must use HTTPS or local loopback.'});
      try {
        const response=await fetcher(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.AI_KEY},
          body:JSON.stringify({model:env.AI_MODEL,messages:[{role:'system',content:'Write a short plain-text educational explanation of the provided risk indicators in the requested language. Explain uncertainty, recommend independent verification, never assert fraud or authenticity. You have not seen the original message. No invented sources. At most 100 words.'},{role:'user',content:JSON.stringify({category:categories[data.category],indicators:[...new Set(data.signalIds)].map(id=>known[id]),language:data.language})}]}),signal:AbortSignal.timeout(15000)});
        if(!response.ok)return json(502,{error:'AI service unavailable. Local results remain available.'});
        const result=await response.json();
        const explanation=result?.choices?.[0]?.message?.content;
        if(typeof explanation!=='string'||!explanation.trim())return json(502,{error:'AI response was empty.'});
        return json(200,{explanation:explanation.slice(0,1500),source:'Optional AI; not independently verified'});
      } catch{return json(502,{error:'AI service unavailable. Local results remain available.'});}
    }catch{return json(500,{error:'Request could not be processed.'});}
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)) {
 const port=Number(process.env.PORT||3000);
 createServer().listen(port,'127.0.0.1',()=>console.log('TrustLens AI: http://127.0.0.1:'+port));
}
