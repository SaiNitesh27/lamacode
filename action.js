import {client,checkText,validate} from './core.js';
import {readFile,writeFile,appendFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const repo=process.env.GITHUB_REPOSITORY;
const job=process.argv[2];
const target=process.env.TARGET;
const api=client(process.env);
const root=process.env.RUNNER_TEMP;
const output=root+'/proposal.txt';
const summary=msg=>appendFile(process.env.GITHUB_STEP_SUMMARY,msg+'\n');
const hash=s=>createHash('sha256').update(s).digest('hex');
validate(repo,target);
const file=await api.snapshot(repo,target);
if(file.sha!==process.env.GITHUB_SHA)throw Error('Default branch moved. Start a new run.');
let after;
if(job==='generate'){
  const result=await api.generate(file,process.env.INSTRUCTION);
  after=result.after;
} else if(job==='publish'){
  after=await readFile(output,'utf8');
  if(hash(after)!==process.env.EXPECTED)throw Error('Artifact mismatch.');
} else throw Error('Unknown job');
checkText(after);
if(after===file.before)throw Error('No change');
if(/\.(m?js|py)$/.test(target)){
  // Parse only. Never import, eval or run the generated file.
  const py=target.endsWith('.py');
  const p=spawnSync(py?'python3':process.execPath,py?
    ['-I','-c','import ast,sys; ast.parse(sys.stdin.read())']:
    ['--input-type=module','--check'],{input:after,timeout:5000});
  if(p.status!==0)throw Error('Generated file failed syntax validation. Refine your instruction.');
}
if(job==='generate'){
  await writeFile(output,after);
  await appendFile(process.env.GITHUB_OUTPUT,'digest='+hash(after)+'\n');
  await summary('Generated **'+target+'**. Inspect the proposal artifact before using the code.');
} else {
  const r=await api.publish({...file,after});
  await summary('Branch **'+r.head+'**\n\n['+(r.manual?'PR unconfirmed. Review changes on GitHub':'View draft PR')+']('+r.url+')');
  console.log('Created branch',r.head,r.url);
}
