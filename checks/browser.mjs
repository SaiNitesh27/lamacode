// Optional CI-only dependency. All external services are replaced by fixtures.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { app } from '../server.js';
let count=0;
const server=app({GH_TOKEN:'fixture',OLLAMA_MODEL:'fixture'},{
  snapshot:async(repo,path)=>({repo,path,sha:'12345678',branch:'main',before:'old\n'}),
  generate:async file=>({...file,after:'new\n'}),
  publish:async()=>{count++;return {head:'lamacode/example',url:'https://github.com/example/demo/pull/1'};}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  const browser=await chromium.launch({channel:'chrome'});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto('http://127.0.0.1:'+server.address().port);
    await page.getByText('Ollama · GitHub configured').waitFor();
    assert.ok(await page.locator('#publish').isDisabled());
    await page.click('#view');
    assert.match(await page.innerText('#diff'),/Number.isFinite/);
    await page.click('#live');
    await page.fill('#repo','example/demo');
    await page.fill('#path','a.js');
    await page.fill('#task','Change old to new');
    await page.click('#generate');
    await page.locator('.del').waitFor();
    assert.match(await page.innerText('.add'),/new/);
    page.once('dialog',d=>d.dismiss());
    await page.click('#publish');
    assert.equal(count,0);
    page.once('dialog',d=>d.accept());
    await page.click('#publish');
    await page.locator('#link').waitFor();
    assert.equal(count,1);
    assert.ok(await page.locator('#publish').isDisabled());
    await page.setViewportSize({width:375,height:800});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  } finally { await browser.close(); }
} finally { server.close(); }
