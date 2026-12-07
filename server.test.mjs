import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRepo,server} from './server.mjs';

test('GitHub URL parser accepts sharing links, URL parameters, fragments and branches',()=>{
  const name='aadi1011/AI-ML-Roadmap-from-scratch';
  for(const input of [
    name,
    'https://github.com/'+name,
    'https://github.com/'+name+'?tab=readme-ov-file&utm_source=sp_auto_dm&utm_referrer=sp_auto_dm',
    'github.com/'+name+'?tab=readme-ov-file',
    'https://github.com/'+name+'/#readme',
    'https://github.com/'+name+'/tree/main/src?foo=bar',
    'https://github.com/'+name+'.git',
    'https://www.github.com/'+name+'/',
    'https://github.com/'+name+'?tab=readme-ov-file\u0026utm_source=sp_auto_dm',
  ]) assert.equal(parseRepo(input),name,input);
});
test('GitHub parser rejects invalid and non-GitHub URLs',()=>{
  for(const input of ['invalid','a/..','https://evil.example/owner/repo','https://github.com.evil.example/owner/repo','https://github.com/a','https://github.com/a/bogus/unknown','https://github.com/a/b?x=1']){
    if(input==='https://github.com/a/b?x=1')assert.equal(parseRepo(input),'a/b');
    else assert.throws(()=>parseRepo(input),undefined,input);
  }
});
test('the /api/context endpoint accepts GitHub share links (stubbed GitHub upstream)',async()=>{
  const actualFetch=globalThis.fetch;
  const originalKey=process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY='test-only-mocked-key';
  const calls=[];
  globalThis.fetch=async(url)=>{
    const u=String(url);calls.push(u);
    let val;
    if(u.includes('generativelanguage.googleapis.com'))val={candidates:[{content:{parts:[{text:JSON.stringify({title:'AI/ML Roadmap',summary:{eli5:'A guide',beginner:'A learning roadmap',developer:'A documented curriculum'},architecture:{overview:'Documented learning sequence',mermaid:'flowchart LR; A-->B',steps:['Learn basics']}})}]}}]};
    else if(u.endsWith('/AI-ML-Roadmap-from-scratch'))val={default_branch:'main',description:'AI/ML study roadmap',stargazers_count:1,forks_count:1,open_issues_count:0,license:null,pushed_at:'2026-12-01',archived:false,private:false};
    else if(u.includes('/git/trees/'))val={sha:'abc123',truncated:false,tree:[{path:'README.md',type:'blob'},{path:'src',type:'tree'},{path:'src/main.py',type:'blob'}]};
    else if(u.includes('/readme'))val={content:Buffer.from('Welcome to the roadmap').toString('base64')};
    else if(u.includes('/languages'))val={Python:120};
    else if(u.includes('/issues'))val=[];
    else if(u.includes('/commits'))val=[];
    else if(u.includes('/contents/'))val={content:Buffer.from('print("test")').toString('base64')};
    else throw Error('Unexpected URL '+u);
    return {ok:true,json:async()=>val};
  };
  try{
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const port=server.address().port;
    // Use the original fetch for the local test request, not the mocked GitHub fetch.
    const response=await actualFetch('http://127.0.0.1:'+port+'/api/context',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({repo:'https://github.com/aadi1011/AI-ML-Roadmap-from-scratch?tab=readme-ov-file&utm_source=sp_auto_dm&utm_referrer=sp_auto_dm'})});
    const body=await response.json();
    assert.equal(response.status,200,JSON.stringify(body));
    assert.equal(body.repo,'aadi1011/AI-ML-Roadmap-from-scratch');
    assert.equal(body.readme,'Welcome to the roadmap');
    assert.ok(calls.some(x=>x.endsWith('/repos/aadi1011/AI-ML-Roadmap-from-scratch')));
    const analysisResponse=await actualFetch('http://127.0.0.1:'+port+'/api/analyze',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({context:body})});
    const analysis=await analysisResponse.json();
    assert.equal(analysisResponse.status,200,JSON.stringify(analysis));
    assert.equal(analysis.title,'AI/ML Roadmap');
    assert.ok(calls.some(x=>x.includes('generativelanguage.googleapis.com')));
  }finally{
    globalThis.fetch=actualFetch;
    if(originalKey===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=originalKey;
    await new Promise(resolve=>server.close(resolve));
  }
});
