import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {client} from './core.js';
import {pathToFileURL} from 'node:url';

export function app(env=process.env, backend=client(env)) {
  const drafts=new Map();
  const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']};
  return createServer(async (req,res)=>{
    const origin='http://127.0.0.1:'+req.socket.localPort;
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('X-Content-Type-Options','nosniff');
    const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
    try {
      if('http://'+req.headers.host!==origin) return send({error:'Invalid host'},403);
      if(req.method==='GET'&&Object.hasOwn(files,req.url)){
        const [name,type]=files[req.url];
        const body=await readFile(new URL('./public/'+name,import.meta.url));
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});return res.end(body);
      }
      if(req.method==='GET'&&req.url==='/config')
        return send({github:!!env.GH_TOKEN,model:env.OLLAMA_MODEL?'Ollama':env.OPENAI_API_KEY?'OpenAI':'Offline'});
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')
        return send({error:'Local requests only'},403);
      let body='';
      req.setEncoding('utf8');
      for await(const chunk of req){body+=chunk;if(body.length>12000)throw Error('Request too large');}
      const {repo,path,task,id}=JSON.parse(body);
      for(const [key,d] of drafts) if(d.until<Date.now()) drafts.delete(key);
      if(req.url==='/preview'){
        const file=await backend.generate(await backend.snapshot(repo,path),task);
        if(drafts.size>=20) drafts.delete(drafts.keys().next().value);
        const token=randomUUID();
        drafts.set(token,{file,until:Date.now()+600000});
        return send({...file,id:token});
      }
      if(req.url==='/publish'){
        const draft=drafts.get(id);
        if(!draft) throw Error('Missing or expired review. Generate again.');
        drafts.delete(id);
        return send(await backend.publish(draft.file));
      }
      send({error:'Unknown route'},404);
    } catch(e){send({error:e instanceof SyntaxError?'Invalid JSON':e.message},400);}
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  app().listen(4173,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4173'));
