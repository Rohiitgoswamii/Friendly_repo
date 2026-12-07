import http from 'node:http';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import context from './api/context.mjs';
import analyze from './api/analyze.mjs';
import chat from './api/chat.mjs';
import {server} from './server.mjs';
const localFetch=globalThis.fetch;
async function withServer(app,fn){
  await new Promise((resolve,reject)=>{app.once('error',reject);app.listen(0,'127.0.0.1',resolve)});
  try {return await fn('http://127.0.0.1:'+app.address().port);}
  finally {await new Promise(resolve=>app.close(resolve));}
}
const post=(url,body)=>localFetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
test('Vercel static output serves the actual home page and its assets',async()=>{
  const config=JSON.parse(await readFile(new URL('./vercel.json',import.meta.url),'utf8'));
  assert.equal(config.framework,null);
  assert.equal(config.outputDirectory,'public');
  await withServer(server,async url=>{
    for(const [route,pattern] of [['/',/FriendlyRepo/],['/app.js',/\/api\//],['/style.css',/\{/],['/logo.svg',/<svg/]]){
      const res=await localFetch(url+route);assert.equal(res.status,200);
      assert.match(await res.text(),pattern);
    }
  });
});
test('Vercel default handlers serve all three API endpoints',async()=>{
  const env={GEMINI_API_KEY:process.env.GEMINI_API_KEY,GITHUB_TOKEN:process.env.GITHUB_TOKEN};
  process.env.GEMINI_API_KEY='mock';
  process.env.GITHUB_TOKEN='mock-read-only';
  const hits=[];
  globalThis.fetch=async(input)=>{
    const u=new URL(String(input));hits.push(u.pathname);
    let body;
    if(u.hostname==='generativelanguage.googleapis.com'){
      body={candidates:[{content:{parts:[{text:JSON.stringify({title:'FriendlyRepo'})}]}}]};
    }else if(u.pathname==='/repos/demo/project')body={default_branch:'main',private:false};
    else if(u.pathname==='/repos/demo/private')body={default_branch:'main',private:true};
    else if(u.pathname.includes('/git/trees/'))body={sha:'test',tree:[]};
    else if(u.pathname.endsWith('/issues')||u.pathname.endsWith('/commits'))body=[];
    else body={};
    return {ok:true,json:async()=>body};
  };
  const handlers={context,analyze,chat};
  const mockRuntime=http.createServer(async(req,res)=>{
    const name=req.url.replace('/api/',''); 
    if(req.method==='POST'){let raw='';for await(const chunk of req)raw+=chunk;req.body=JSON.parse(raw);}
    return handlers[name](req,res);
  });
  try{
    await withServer(mockRuntime,async url=>{
      assert.equal((await localFetch(url+'/api/context')).status,405);
      const c=await post(url+'/api/context',{repo:'demo/project'});assert.equal(c.status,200);
      const data=await c.json();assert.equal(data.repo,'demo/project');
      const a=await post(url+'/api/analyze',{context:data});assert.equal(a.status,200);assert.equal((await a.json()).title,'FriendlyRepo');
      const b=await post(url+'/api/chat',{context:data,question:'What is this?'});assert.equal(b.status,200);assert.match((await b.json()).answer,/FriendlyRepo/);
      const denied=await post(url+'/api/context',{repo:'demo/private'});assert.notEqual(denied.status,200);assert.equal(hits.some(s=>s.startsWith('/repos/demo/private/')),false);
    });
  }finally{
    globalThis.fetch=localFetch;
    for(const [k,v] of Object.entries(env)){if(v===undefined)delete process.env[k];else process.env[k]=v;}
  }
});

