import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import net from 'node:net';
import {chromium} from '../.runtime/browser-tools/node_modules/playwright/index.mjs';

test('stored/reflected XSS stays text and downloaded stock CSV neutralizes formulas',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'gearkita-browser-security-'));
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
 const env={...process.env,GEARKITA_DATA_DIR:dir,GEARKITA_DEMO_MODE:'1'};
 const php='/Applications/XAMPP/xamppfiles/bin/php';
 const attack='<img src=x onerror="window.XSS_EXECUTED=1">';
 const formula='=HYPERLINK("https://attacker.example","Click")';
 const seed=`require 'api/bootstrap.php';$products=array_values(array_filter(gk_products(),fn($p)=>$p['kind']==='sale'));$p=$products[0];$p['name']=getenv('TEST_XSS');gk_put('products',$p);$p=$products[1];$p['name']=getenv('TEST_FORMULA');gk_put('products',$p);echo json_encode([$products[0]['id'],$products[1]['id']]);`;
 const ids=JSON.parse(execFileSync(php,['-n','-r',seed],{cwd:process.cwd(),env:{...env,TEST_XSS:attack,TEST_FORMULA:formula},encoding:'utf8'}));
 const proc=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env,stdio:'ignore'});
 let browser;
 try{
  const origin=`http://127.0.0.1:${port}`;
  for(let i=0;i<60;i++){try{await fetch(origin);break;}catch{await new Promise(r=>setTimeout(r,50));}}
  browser=await chromium.launch({headless:true,channel:'chrome'});
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/index.php?page=product&id='+ids[0]);
  assert.ok(await page.getByRole('heading',{name:attack,exact:true}).count());
  assert.equal(await page.evaluate(()=>window.XSS_EXECUTED),undefined);
  assert.equal(await page.locator('img[src=x]').count(),0);
  await page.goto(origin+'/index.php?page=search&q='+encodeURIComponent(attack));
  assert.equal(await page.evaluate(()=>window.XSS_EXECUTED),undefined);
  assert.equal(await page.locator('img[src=x]').count(),0);
  await page.goto(origin+'/index.php?page=login');
  await page.locator('#auth-form input[name=email]').fill('admin@gearkita.local');
  await page.locator('#auth-form input[name=password]').fill('GearKita!2026');
  await page.locator('#auth-form').getByRole('button',{name:'Masuk ke akun',exact:true}).click();
  await page.waitForURL('**page=admin**');
  await page.goto(origin+'/index.php?page=admin&section=stock');
  await page.getByRole('button',{name:'Ekspor stok',exact:true}).waitFor();
  assert.equal(await page.locator('img[src=x]').count(),0);
  assert.equal(await page.evaluate(()=>window.XSS_EXECUTED),undefined);
  const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Ekspor stok',exact:true}).click();
  const download=await downloadPromise;const csv=await readFile(await download.path(),'utf8');
  assert.ok(csv.includes('"\'=HYPERLINK(""https://attacker.example"",""Click"")"'),csv);
  assert.deepEqual(errors,[]);
 }finally{
  await browser?.close();proc.kill('SIGTERM');await new Promise(r=>proc.exitCode!==null?r():proc.once('exit',r));
  await rm(dir,{recursive:true,force:true});
 }
});

test('XAMPP renders desktop, mobile and every admin section under the security policy',async()=>{
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  const errors=[],violations=[],badResponses=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)badResponses.push([r.status(),r.url()]);});
  await page.addInitScript(()=>{window.securityViolations=[];document.addEventListener('securitypolicyviolation',e=>window.securityViolations.push(e.violatedDirective));});
  const base='http://localhost/e-commerce/';
  async function loadImages(){
   await page.locator('img').evaluateAll(imgs=>imgs.forEach(i=>i.loading='eager'));
   await page.waitForFunction(()=>[...document.images].every(i=>i.complete));
  }
  await page.goto(base,{waitUntil:'networkidle'});await loadImages();
  await page.screenshot({path:'.runtime/security-desktop.png',fullPage:true});
  const brokenImages=await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>i.naturalWidth===0).map(i=>i.src));
  violations.push(...await page.evaluate(()=>window.securityViolations));
  await page.goto(base+'index.php?page=login',{waitUntil:'networkidle'});
  await page.locator('#auth-form input[name=email]').fill('admin@gearkita.local');
  await page.locator('#auth-form input[name=password]').fill('GearKita!2026');
  await page.locator('#auth-form').getByRole('button',{name:'Masuk ke akun',exact:true}).click();
  await page.waitForURL('**page=admin**');await page.waitForLoadState('networkidle');
  await page.screenshot({path:'.runtime/security-admin.png',fullPage:true});
  violations.push(...await page.evaluate(()=>window.securityViolations));
  const urls=await page.locator('a[href*="section="]').evaluateAll(a=>a.map(x=>x.href));let pages=0;
  for(const url of [...new Set(urls)]){
   await page.goto(url,{waitUntil:'networkidle'});
   violations.push(...await page.evaluate(()=>window.securityViolations));
   assert.equal(await page.locator('#ad-error:not([hidden])').count(),0,url);
   pages++;
  }
  await page.setViewportSize({width:390,height:844});await page.goto(base,{waitUntil:'networkidle'});await loadImages();
  await page.screenshot({path:'.runtime/security-mobile.png',fullPage:true});
  const mobileOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
  const result={adminLogin:'passed',adminPagesVisited:pages,brokenImages,errors,violations,badResponses,mobileOverflow};
  await writeFile('.runtime/security-browser.json',JSON.stringify(result,null,2));
  assert.ok(pages>=22);assert.deepEqual(brokenImages,[]);assert.deepEqual(errors,[]);assert.deepEqual(violations,[]);assert.deepEqual(badResponses,[]);assert.equal(mobileOverflow,false);
 }finally{await browser.close();}
});
