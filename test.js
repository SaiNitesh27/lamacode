import test from 'node:test';
import assert from 'node:assert/strict';
import {client,validate} from './core.js';
import {app} from './server.js';

const repo='alice/lib', path='src/a.js', before='let a=0;\n', after='let a=1;\n';
const env={GH_TOKEN:'test-only',OPENAI_API_KEY:'local-fixture'};
function fixture(options={}){
  const calls=[];
  const backend=client({...env,...options.env},async(url,init)=>{
    const data=init.body&&JSON.parse(init.body);
    calls.push({url,data,method:init.method});
    const replies={
      '':{default_branch:'main'},
      '/commits/main':{sha:options.base||'abc',commit:{tree:{sha:'root'}}},
      '/git/trees/root':{tree:[{path:'src',type:'tree',sha:'dir'}]},
      '/git/trees/dir':{tree:[{path:'a.js',sha:'blob',mode:'100644',size:9}]},
      '/git/blobs/blob':{content:Buffer.from(before).toString('base64')},
      '/git/trees':{sha:'newtree'},'/git/commits':{sha:'newcommit'},'/git/refs':{},
      '/pulls':{html_url:'https://github.com/alice/lib/pull/1'}
    };
    if(url.includes('openai.com')){
      assert.equal(init.headers.Authorization,'Bearer local-fixture');
      assert.equal(JSON.parse(data.input).existing,before);
      return Response.json({status:'completed',output:[{content:[{type:'output_text',text:after}]}]});
    }
    if(url.includes('11434')) return Response.json({done:true,response:after});
    assert.equal(init.headers.Authorization,'Bearer test-only');
    const route=url.replace('https://api.github.com/repos/'+repo,'');
    if(options.fail===route)return new Response('',{status:403});
    assert.ok(Object.hasOwn(replies,route),route);
    return Response.json(replies[route]);
  });
  return {backend,calls};
}
test('restrict repository and path',()=>{
  for(const p of ['../x.js','.github/workflows/a.js','config/.env','credentials.txt','/test.js','a?x.js'])
    assert.throws(()=>validate(repo,p));
  assert.throws(()=>validate('alice/..',path));
});
test('new file with local model',async()=>{
  const {backend}=fixture({env:{OLLAMA_MODEL:'test'}});
  const file=await backend.snapshot(repo,'new.py');
  assert.equal(file.before,'');
  assert.equal((await backend.generate(file,'create')).after,after);
});
test('reject changed base before any writes',async()=>{
  const {backend,calls}=fixture({base:'def'});
  await assert.rejects(backend.publish({repo,path,sha:'abc',branch:'main'}),/Base changed/);
  assert.ok(calls.every(c=>c.method==='GET'));
});
test('report branch if PR fails',async()=>{
  const {backend}=fixture({fail:'/pulls'});
  const r=await backend.publish({...await backend.snapshot(repo,path),after});
  assert.ok(r.manual);
  assert.match(r.url,/compare\/main\.\.\.lamacode/);
});
test('review is single use and client cannot replace approved content',async t=>{
  const {backend,calls}=fixture();
  const server=app(env,backend);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const send=(route,body,source=origin)=>fetch(origin+'/'+route,{method:'POST',headers:{origin:source,'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await send('preview',{},'https://example.org')).status,403);
  const preview=await (await send('preview',{repo,path,task:'set a to 1'})).json();
  assert.equal(preview.before,before);
  assert.equal(preview.after,after);
  assert.equal(calls.filter(c=>c.url.includes('api.github.com')&&c.method==='POST').length,0);
  const result=await send('publish',{id:preview.id,after:'modified',repo:'other/project'});
  assert.equal(result.status,200);
  const writes=calls.slice(-4).map(c=>c.data);
  assert.equal(writes[0].tree[0].content,after);
  assert.equal(writes[0].base_tree,'root');
  assert.deepEqual(writes[1].parents,['abc']);
  assert.match(writes[2].ref,/^refs\/heads\/lamacode\//);
  assert.equal(writes[3].draft,true);
  assert.equal(writes[3].base,'main');
  assert.equal((await send('publish',{id:preview.id})).status,400);
});

test('Ollama responses wrapped in a single code block are unwrapped',async()=>{
  const backend=client({OLLAMA_MODEL:'fixture'},async()=>Response.json({
    done:true,response:'```javascript\nexport const answer = 42;\n```'
  }));
  assert.equal((await backend.generate({path,before},'set value')).after,'export const answer = 42;\n');
});
test('truncated model output cannot be published',async()=>{
  const backend=client({OLLAMA_MODEL:'fixture'},async()=>Response.json({
    done:true,done_reason:'length',response:'const partial ='
  }));
  await assert.rejects(backend.generate({path,before},'set value'),/Incomplete/);
});
