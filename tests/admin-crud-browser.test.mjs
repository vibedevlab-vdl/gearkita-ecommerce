import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import net from 'node:net';
import {chromium} from '../.runtime/browser-tools/node_modules/playwright/index.mjs';

const php='/Applications/XAMPP/xamppfiles/bin/php';
const socket='/Applications/XAMPP/xamppfiles/var/mysql/mysql.sock';
const name='gearkita_crud_'+randomBytes(6).toString('hex');
const adminCode=`$p=new PDO('mysql:unix_socket=${socket}','root',getenv('GEARKITA_PROVISION_PASSWORD')?:'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);`;
let browser,page,server,dir,origin,env;const errors=[];
const run=(code,environment=process.env)=>execFileSync(php,['-n','-r',code],{cwd:process.cwd(),env:environment,encoding:'utf8'});
before(async()=>{
 dir=await mkdtemp(join(tmpdir(),'gearkita-crud-browser-'));
 env={...process.env,GEARKITA_DATA_DIR:dir,GEARKITA_DEMO_MODE:'1',GEARKITA_FORCE_MYSQL:'1',GEARKITA_DB_USER:'root',GEARKITA_DB_PASS:process.env.GEARKITA_PROVISION_PASSWORD||'',GEARKITA_DB_NAME:name,GEARKITA_DB_SOCKET:socket,GEARKITA_DB_INITIALIZE:'1'};
 run(adminCode+`$p->exec('CREATE DATABASE ${name} CHARACTER SET utf8mb4');`);
 run("require 'api/bootstrap.php';gk_db();",env);env.GEARKITA_DB_INITIALIZE='0';
 const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
 origin=`http://127.0.0.1:${port}`;
 server=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env,stdio:'ignore'});
 for(let i=0;i<60;i++){try{await fetch(origin);break;}catch{await new Promise(r=>setTimeout(r,50));}}
 browser=await chromium.launch({headless:true,channel:'chrome'});page=await browser.newPage({viewport:{width:1440,height:1000}});
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/index.php?page=login');
 await page.locator('#auth-form input[name=email]').fill('admin@gearkita.local');
 await page.locator('#auth-form input[name=password]').fill('GearKita!2026');
 await page.locator('#auth-form').getByRole('button',{name:'Masuk ke akun',exact:true}).click();await page.waitForURL('**page=admin**');
});
after(async()=>{
 await writeFile('.runtime/crud-browser-result.json',JSON.stringify({database:'isolated MySQL',javascriptErrors:errors},null,2));
 await browser?.close();
 if(server){server.kill('SIGTERM');await new Promise(r=>server.exitCode!==null?r():server.once('exit',r));}
 run(adminCode+`$p->exec('DROP DATABASE IF EXISTS ${name}');`);
 if(dir)await rm(dir,{recursive:true,force:true});
});
async function go(section){await page.goto(origin+'/index.php?page=admin&section='+section);await page.locator('#ad-content .ad-loading').waitFor({state:'hidden'});assert.equal(await page.locator('#ad-error:not([hidden])').count(),0);}
async function fill(values){
 for(const [name,value] of Object.entries(values)){
  const el=page.locator('#ad-active-form [name="'+name+'"]');const tag=await el.evaluate(e=>e.tagName);
  if(tag==='SELECT')await el.selectOption(String(value));else await el.fill(String(value));
 }
}
async function save(){
 await page.locator('#ad-active-form button[type=submit]').click();
 await page.waitForFunction(()=>!document.querySelector('#ad-dialog').open||!!document.querySelector('#ad-active-form .ad-form-error:not([hidden])'));
 const failure=page.locator('#ad-active-form .ad-form-error:not([hidden])');
 if(await failure.count())assert.fail(await failure.textContent());
 await page.locator('#ad-dialog').waitFor({state:'hidden'});
}
function row(text){return page.locator('#ad-content tr').filter({has:page.getByText(text,{exact:true})}).first();}
async function remove(locator){await locator.locator('[data-admin-action=delete-record]').click();await page.locator('[name=confirmData]').check();await save();}
async function api(action,payload){return page.evaluate(([action,payload])=>window.GearKita.api(action,payload),[action,payload]);}

test('category UI creates, edits, reloads and deletes a subcategory',async()=>{
 await go('categories');await page.locator('[data-admin-action=category][data-id=""]').click();
 await fill({id:'ui-subcategory',name:'UI Subkategori',parentId:'produk',description:'Dibuat melalui browser'});await save();
 await go('categories');let card=page.locator('.ad-category-card').filter({hasText:'UI Subkategori'});assert.equal(await card.count(),1);
 await card.locator('[data-admin-action=category]').click();assert.equal(await page.locator('[name=id]').getAttribute('readonly'),'');
 await fill({name:'UI Subkategori Baru'});await save();await go('categories');card=page.locator('.ad-category-card').filter({hasText:'UI Subkategori Baru'});
 await remove(card);await go('categories');assert.equal(await page.getByText('UI Subkategori Baru',{exact:true}).count(),0);
});
test('sale product UI saves edits, preserves chosen image and disappears from store after delete',async()=>{
 await go('sales');await page.locator('[data-admin-action=product-new]').click();
 await fill({name:'UI Produk Jual',brand:'GearKita',price:120000,stock:6,description:'Produk uji melalui browser',image:'battery.jpg'});await save();
 await go('sales');await row('UI Produk Jual').locator('[data-admin-action=product]').click();
 assert.equal(await page.locator('[name=image]').inputValue(),'battery.jpg');
 await fill({name:'UI Produk Jual Baru',price:180000});await save();await go('sales');
 assert.ok((await row('UI Produk Jual Baru').innerText()).includes('180.000'));
 const p=(await api('bootstrap')).products.find(p=>p.name==='UI Produk Jual Baru');assert.ok(p);
 await remove(row('UI Produk Jual Baru'));await go('sales');assert.equal(await page.getByText('UI Produk Jual Baru',{exact:true}).count(),0);
 assert.ok(!(await api('bootstrap')).products.some(x=>x.id===p.id));
});
let rentalId;
test('rental catalog and physical unit UI support create, edit and delete',async()=>{
 await go('catalog');await page.locator('[data-admin-action=product-new]').click();await fill({name:'UI Kamera',description:'Kamera untuk uji CRUD',brand:'GearKita'});await save();
 rentalId=(await api('admin.dashboard')).products.find(p=>p.name==='UI Kamera').id;
 await go('units');await page.locator('[data-admin-action=unit][data-id=""]').click();await fill({productId:rentalId,serial:'UI-ASSET-001',condition:'Baru'});await save();
 await go('units');await row('UI-ASSET-001').locator('[data-admin-action=unit]').click();await fill({condition:'Selesai inspeksi'});await save();
 await go('units');assert.ok((await row('UI-ASSET-001').innerText()).includes('Selesai inspeksi'));await remove(row('UI-ASSET-001'));await go('units');assert.equal(await page.getByText('UI-ASSET-001',{exact:true}).count(),0);
});
test('package UI creates components, persists edits and deletes unused packages',async()=>{
 await go('packages');await page.locator('[data-admin-action=package][data-id=""]').click();await fill({name:'UI Paket',components:rentalId+':1',price:240000});await save();
 await go('packages');await row('UI Paket').locator('[data-admin-action=package]').click();await fill({price:260000});await save();await go('packages');assert.ok((await row('UI Paket').innerText()).includes('260.000'));await remove(row('UI Paket'));
 await go('catalog');await remove(row('UI Kamera'));
});
test('service catalog UI creates, edits and deletes a service',async()=>{
 await go('services');await page.locator('[data-admin-action=product-new]').click();await fill({name:'UI Cleaning',category:'service',brand:'GearKita',price:60000,description:'Pembersihan peralatan oleh teknisi'});await save();
 await go('services');await row('UI Cleaning').locator('[data-admin-action=product]').click();await fill({price:70000});await save();await go('services');assert.ok((await row('UI Cleaning').innerText()).includes('70.000'));await remove(row('UI Cleaning'));
});
test('promo UI supports create, edit and confirmed delete',async()=>{
 await go('promos');await page.locator('[data-admin-action=promo][data-id=""]').click();await fill({title:'UI Promo',code:'UI15',discount:15});await save();
 await go('promos');await row('UI Promo').locator('[data-admin-action=promo]').click();await fill({discount:20});await save();await go('promos');assert.ok((await row('UI Promo').innerText()).includes('20%'));await remove(row('UI Promo'));
});
test('customer and staff account UI creates, edits and deletes accounts after reload',async()=>{
 for(const [section,name,action,editAction,phone] of [['customers','UI Pelanggan','customer-new','customer-edit','089977110011'],['team','UI Teknisi','team','team','089977110012']]){
  await go(section);await page.locator('[data-admin-action='+action+'][data-id=""]').click();
  await fill({name,email:section+'@crud.example.test',phone,password:'CrudPassword!2026',...(section==='team'?{role:'technician'}:{address:'Alamat pelanggan pengujian'})});await save();
  await go(section);await row(name).locator('[data-admin-action='+editAction+']').click();await fill({name:name+' Baru'});await save();await go(section);assert.equal(await row(name+' Baru').count(),1);
  if(section==='customers')assert.ok((await row(name+' Baru').innerText()).includes('Belum terverifikasi'));
  await remove(row(name+' Baru'));await go(section);assert.equal(await page.getByText(name+' Baru',{exact:true}).count(),0);
 }
 assert.deepEqual(errors,[]);
});

test('mobile account form and delete confirmation remain usable',async()=>{
 await page.setViewportSize({width:390,height:844});await go('team');
 await page.locator('[data-admin-action=team][data-id=""]').click();
 const box=await page.locator('#ad-dialog').boundingBox();assert.ok(box.x>=0&&box.width<=390&&box.height<=844);
 assert.equal(await page.locator('#ad-active-form input[name=email]').isVisible(),true);
 await page.screenshot({path:'.runtime/crud-mobile-account.png',fullPage:true});
 await page.locator('#ad-active-form [data-close-dialog]').click();
 await go('promos');const target=page.locator('[data-admin-action=delete-record]').first();
 await target.click();assert.equal(await page.locator('[name=confirmData]').isVisible(),true);
 assert.equal(await page.locator('#ad-active-form').evaluate(f=>f.checkValidity()),false);
 await page.screenshot({path:'.runtime/crud-mobile-delete.png',fullPage:true});
 await page.locator('#ad-active-form [data-close-dialog]').click();
 assert.deepEqual(errors,[]);
});
