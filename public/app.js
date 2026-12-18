const el = id => document.getElementById(id);
let draft, full=false;
const fields=['repo','path','task'];

function render() {
  if(!draft?.published) el('link').hidden=true;
  el('publish').disabled=!draft?.id;
  el('view').disabled=!draft;
  el('view').textContent=full?'Show changes':'Full file';
  el('file').textContent=draft?.path||'Review';
  el('base').textContent=draft?draft.repo+' / '+draft.branch+' · '+(draft.sha.slice(0,8)):'No file selected';
  el('count').textContent='';
  const box=el('diff');
  box.replaceChildren();
  if(!draft) return;
  const lines=s=>s.match(/[^\n]*\n|[^\n]+$/g)||[];
  const a=lines(draft.before), b=lines(draft.after);
  // Show the entire changed region, preserving unchanged prefix and suffix.
  let start=0,end=0;
  while(start<a.length && a[start]===b[start]) start++;
  while(end<Math.min(a.length,b.length)-start && a.at(-1-end)===b.at(-1-end)) end++;
  el('count').textContent='+'+(b.length-start-end)+'  −'+(a.length-start-end);
  function row(line,n,kind=''){
    const div=document.createElement('div'), mark=document.createElement('span');
    div.className=kind;
    mark.textContent=n+'  '+(kind==='add'?'+':kind==='del'?'−':' ');
    div.append(mark,document.createTextNode(line.endsWith('\n')?line.slice(0,-1):line+' ⟨no final newline⟩'));
    box.append(div);
  }
  for(let i=0;i<start;i++) row(b[i],i+1);
  if(!full) for(let i=start;i<a.length-end;i++) row(a[i],i+1,'del');
  for(let i=start;i<b.length;i++) row(b[i],i+1,!full&&i<b.length-end?'add':'');
}
function busy(on){
  for(const key of [...fields,'generate','publish']) el(key).disabled=on;
  if(!on) el('publish').disabled=!draft?.id;
}
async function post(route,body){
  const r=await fetch('/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await r.json();
  if(!r.ok) throw Error(data.error);
  return data;
}

el('view').onclick=()=>{full=!full;render();};
el('form').oninput=()=>{draft=null;render();el('status').textContent='Generate a new preview.';};
el('form').onsubmit=async e=>{
  e.preventDefault();

  draft=null;full=false;render();busy(true);
  el('status').textContent='Reading the selected file and generating changes…';
  try{
    draft=await post('preview',Object.fromEntries(fields.map(k=>[k,el(k).value.trim()])));
    el('status').textContent='Review the entire change. Preview expires in 10 minutes.';
  }catch(err){el('status').textContent=err.message;}
  finally{render();busy(false);}
};
el('publish').onclick=async()=>{
  if(!draft?.id || !confirm('Create a new branch and draft pull request for '+draft.repo+' / '+draft.path+' against '+draft.branch+'? Repository workflows may run.'))return;
  busy(true);
  el('status').textContent='Creating branch and draft pull request…';
  try{
    const result=await post('publish',{id:draft.id});
    draft.published=true; el('link').href=result.url;
    el('link').textContent=result.manual?'Check PRs or open comparison ↗':'View draft PR ↗';
    el('link').hidden=false;
    el('status').textContent=(result.manual?'PR unconfirmed. Branch created · ':'Created ')+result.head;
  }catch(err){el('status').textContent=err.message+' Check GitHub before retrying.';}
  finally{delete draft.id;busy(false);}
};
render();
fetch('/config').then(r=>r.json()).then(c=>{
  const ready=c.github && c.model!=='Offline';
  el('provider').textContent=c.model+' · GitHub '+(c.github?'configured':'unconfigured');
  el('generate').disabled=!ready;
  el('note').textContent=ready
    ? 'Preview sends your instruction, path and selected file to '+c.model+'. Never include secrets.'
    : 'For local editing, configure GH_TOKEN and Ollama or OpenAI, then restart. You can also run directly on GitHub using the link above.';
  el('status').textContent=ready?'Enter a file path and instruction to begin.':'Waiting for local configuration.';
}).catch(()=>el('provider').textContent='Server unavailable');
