const el = id => document.getElementById(id);
const example = {
  repo:'demo/signal-lab', path:'src/average.js', branch:'main',
  task:'Handle an empty array and reject non-finite readings before computing the mean.',
  before:'export function average(values) {\n  const sum = values.reduce((a, b) => a + b, 0);\n  return sum / values.length;\n}\n',
  after:'export function average(values) {\n  if (values.length === 0) return null;\n\n  if (!values.every(Number.isFinite)) {\n    throw new TypeError("Invalid reading");\n  }\n\n  const sum = values.reduce((a, b) => a + b, 0);\n  return sum / values.length;\n}\n'
};
let live=false, draft, full=false, config={};
const fields=['repo','path','task'];

function render() {
  if(!draft?.published) el('link').hidden=true;
  el('publish').disabled=!draft?.id;
  el('view').disabled=!draft;
  el('view').textContent=full?'Show changes':'Full file';
  el('file').textContent=draft?.path||'Review';
  el('base').textContent=draft?draft.repo+' / '+draft.branch+' · '+(draft.sha?.slice(0,8)||'sample'):'No file selected';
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
function mode(value){
  live=value;
  full=false;
  draft=live?null:example;
  fields.forEach(k=>{el(k).value=live?'':example[k];el(k).readOnly=!live;});
  el('demo').setAttribute('aria-pressed',!live);
  el('live').setAttribute('aria-pressed',live);
  el('note').textContent=!live?'Fixed example. No account or model required.':
    !config.github||config.model==='Offline'?'Set GH_TOKEN and a model in your terminal. See README for setup.':
    'Preview sends this instruction, path and selected file to '+config.model+'. Use only code you can share. Never include secrets.';
  el('generate').disabled=live&&(!config.github||config.model==='Offline');
  el('generate').textContent=live?'Generate preview':'Replay example';
  el('status').textContent=live?'Review changes before creating a branch.':'Offline demo · GitHub writes disabled';
  render();
}
function busy(on){
  for(const key of [...fields,'demo','live','generate','publish']) el(key).disabled=on;
  if(!on) el('publish').disabled=!draft?.id;
}
async function post(route,body){
  const r=await fetch('/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await r.json();
  if(!r.ok) throw Error(data.error);
  return data;
}
el('live').onclick=()=>mode(true);
el('demo').onclick=()=>mode(false);
el('view').onclick=()=>{full=!full;render();};
el('form').oninput=()=>{draft=null;render();el('status').textContent='Generate a new preview.';};
el('form').onsubmit=async e=>{
  e.preventDefault();
  if(!live) return mode(false);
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
    el('link').hidden=false;
    el('status').textContent='Created '+result.head;
  }catch(err){el('status').textContent=err.message+' Check GitHub before retrying.';}
  finally{delete draft.id;busy(false);}
};
mode(false);
fetch('/config').then(r=>r.json()).then(c=>{
  config=c;
  el('provider').textContent=c.model+' · GitHub '+(c.github?'configured':'unconfigured');
  if(live) mode(true);
}).catch(()=>el('provider').textContent='Server unavailable');
