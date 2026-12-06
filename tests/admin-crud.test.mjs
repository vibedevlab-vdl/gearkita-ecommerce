import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import net from 'node:net';

let origin, processHandle, dataDir;
const php = '/Applications/XAMPP/xamppfiles/bin/php';
const date = offset => { const d=new Date(); d.setUTCDate(d.getUTCDate()+offset); return d.toISOString().slice(0,10); };

before(async () => {
  dataDir=await mkdtemp(join(tmpdir(),'gearkita-api-test-'));
  const port=await new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n));});});
  origin=`http://127.0.0.1:${port}`;
  processHandle=spawn(php,['-n','-S',`127.0.0.1:${port}`,'-t',process.cwd()],{env:{...process.env,GEARKITA_DATA_DIR:dataDir,GEARKITA_DEMO_MODE:'1'},stdio:'ignore'});
  for(let i=0;i<80;i++){try{await fetch(origin+'/index.html');return;}catch{await new Promise(r=>setTimeout(r,100));}}
  throw new Error('Isolated PHP server did not start');
});
after(async()=>{processHandle?.kill('SIGTERM');await new Promise(r=>setTimeout(r,150));if(dataDir)await rm(dataDir,{recursive:true,force:true});});

class Client {
  cookie='';csrf='';
  async request(action,payload,options={}) {
    const method=payload===undefined?'GET':'POST';
    const url=new URL('/api/index.php',origin);url.searchParams.set('action',action);
    if(options.query)for(const [key,value] of Object.entries(options.query))url.searchParams.set(key,String(value));
    const headers={Cookie:this.cookie};
    if(method==='POST'){headers['Content-Type']='application/json';if(options.csrf!==false)headers['X-CSRF-Token']=this.csrf;}
    const res=await fetch(url,{method,headers,body:method==='POST'?JSON.stringify(payload):undefined});
    for(const c of res.headers.getSetCookie()){const pair=c.split(';')[0];if(pair.startsWith('GEARKITASESSID=')||pair.startsWith('PHPSESSID=')||!this.cookie)this.cookie=pair;}
    const raw=await res.text();let body;try{body=JSON.parse(raw);}catch{body={ok:false,error:`Non-JSON ${res.status}: ${raw.slice(0,150)}`};}
    if(body.data?.csrf)this.csrf=body.data.csrf;
    return {status:res.status,...body};
  }
  async bootstrap(){const r=await this.request('bootstrap');assert.equal(r.status,200,r.error);assert.equal(r.ok,true,r.error);return r.data;}
  async login(email='pelanggan@gearkita.local'){await this.bootstrap();const r=await this.request('auth.login',{email,password:'GearKita!2026'});assert.equal(r.status,200,r.error);return this;}
}
const admin=()=>new Client().login('admin@gearkita.local');
const product=(name,kind='sale',category='produk')=>({name,kind,category,brand:'Test',price:150000,stock:3,deposit:kind==='rental'?100000:0,image:'camera.jpg',description:'Perlengkapan untuk pengujian CRUD.',condition:'Baik',contents:['Unit'],active:true});
const remove=(c,entity,id)=>c.request('admin.record.delete',{entity,id,confirm:true});

test('category and product CRUD persists and publishes to the correct pillar',async()=>{
 const a=await admin();
 let r=await a.request('admin.category.save',{id:'aksesori-uji',name:'Aksesori Uji',parentId:'produk',description:'Subkategori pengujian',active:true});assert.equal(r.status,200,r.error);
 assert.equal(r.data.parentId,'produk');
 r=await a.request('admin.product.save',product('Produk CRUD','sale','aksesori-uji'));assert.equal(r.status,200,r.error);const id=r.data.id;
 const boot=await new Client().bootstrap();assert.ok(boot.subcategories.some(c=>c.id==='aksesori-uji'));assert.ok(boot.products.some(p=>p.id===id));
 const html=await(await fetch(origin+'/index.php?page=sale&category=produk')).text();assert.ok(html.includes('Produk CRUD'));
 r=await a.request('admin.product.save',{...r.data,name:'Produk Diubah',price:175000});assert.equal(r.status,200,r.error);
 assert.equal((await a.request('admin.dashboard')).data.products.find(p=>p.id===id).price,175000);
 assert.equal((await remove(a,'products',id)).data.action,'deleted');
 assert.ok(!(await new Client().bootstrap()).products.some(p=>p.id===id));
 assert.equal((await remove(a,'categories','aksesori-uji')).data.action,'deleted');
 assert.equal((await remove(a,'categories','kamera')).status,409);
});
test('rental units and package components protect references and update counts',async()=>{
 const a=await admin();let r=await a.request('admin.product.save',product('Kamera CRUD','rental','kamera'));assert.equal(r.status,200,r.error);const p=r.data;
 r=await a.request('admin.unit.save',{productId:p.id,serial:'CRUD-SERIAL-01',status:'available',condition:'Baru'});assert.equal(r.status,200,r.error);const unit=r.data;
 const pack=await a.request('admin.package.save',{...product('Paket CRUD','rental','kamera'),components:[{productId:p.id,quantity:1}]});assert.equal(pack.status,200,pack.error);
 assert.equal((await remove(a,'products',p.id)).status,409);
 assert.equal((await remove(a,'products',pack.data.id)).data.action,'deleted');
 assert.equal((await remove(a,'units',unit.id)).data.action,'deleted');
 assert.equal((await a.request('admin.dashboard')).data.products.find(x=>x.id===p.id).unitCount,0);
 assert.equal((await remove(a,'products',p.id)).data.action,'deleted');
});
test('referenced product archives while orders and payment records stay intact',async()=>{
 const a=await admin(),c=await new Client().login();const r=await a.request('admin.product.save',product('Produk Dengan Riwayat'));const p=r.data;
 const booked=await c.request('checkout.create',{type:'sale',items:[{productId:p.id,quantity:1}],delivery:'pickup',consent:true,idempotencyKey:'crud-history'});assert.equal(booked.status,200,booked.error);
 assert.equal((await remove(a,'products',p.id)).status,409);
 assert.equal((await c.request('order.cancel',{orderId:booked.data.id,reason:'Pengujian riwayat'})).status,200);
 assert.equal((await remove(a,'products',p.id)).data.action,'archived');
 assert.equal((await c.request('order',undefined,{query:{id:booked.data.id}})).status,200);
 assert.equal((await remove(a,'orders',booked.data.id)).status,422);
});
test('admin creates, edits and deletes customer/staff accounts without bypassing KYC',async()=>{
 const a=await admin();let r=await a.request('admin.user.save',{name:'Pelanggan CRUD',email:'crud-customer@example.test',phone:'089988770011',password:'CrudSecure!2026',role:'customer',active:true,verificationStatus:'verified'});assert.equal(r.status,200,r.error);
 const u=r.data;assert.equal(u.verificationStatus,'unverified');assert.equal(u.passwordHash,undefined);
 r=await a.request('admin.user.save',{id:u.id,name:'Nama Baru',email:'crud-new@example.test',phone:'089988770012',address:'Alamat baru',role:'customer',active:true});assert.equal(r.status,200,r.error);assert.equal(r.data.email,'crud-new@example.test');
 assert.equal((await remove(a,'users',u.id)).data.action,'deleted');
 r=await a.request('admin.user.save',{name:'Teknisi Baru',email:'tech-new@example.test',phone:'089988770013',password:'CrudSecure!2026',role:'technician',active:true});assert.equal(r.status,200,r.error);
 const staff=new Client();await staff.bootstrap();assert.equal((await staff.request('auth.login',{email:r.data.email,password:'CrudSecure!2026'})).status,200);
 assert.equal((await staff.request('admin.user.save',{name:'Escalation'})).status,403);
 const removed=await remove(a,'users',r.data.id);assert.equal(removed.status,200,removed.error);
 assert.equal((await staff.request('admin.dashboard')).status,401);
 assert.equal((await remove(a,'users','demo-admin')).status,409);
});
test('promo CRUD, explicit delete confirmation and authorization are enforced',async()=>{
 const a=await admin();const r=await a.request('admin.promo.save',{title:'Promo CRUD',code:'CRUD10',kind:'percent',discount:10,startsAt:date(1),endsAt:date(30),active:true});assert.equal(r.status,200,r.error);
 assert.equal((await a.request('admin.record.delete',{entity:'promos',id:r.data.id})).status,422);
 const c=await new Client().login();assert.equal((await remove(c,'promos',r.data.id)).status,403);
 assert.equal((await remove(a,'promos',r.data.id)).data.action,'deleted');
 const events=(await a.request('admin.dashboard')).data.audit;assert.ok(events.some(e=>e.action==='promos.delete'&&e.entity===r.data.id));
});

test('active rental units cannot be removed and historical users archive instead of disappearing',async()=>{
 const a=await admin(),c=await new Client().login();
 const p=(await a.request('admin.product.save',product('Unit Terikat','rental','kamera'))).data;
 const unit=(await a.request('admin.unit.save',{productId:p.id,serial:'CRUD-BOOKED-01',status:'available',condition:'Baik'})).data;
 const booking=await c.request('checkout.create',{type:'rental',consent:true,delivery:'pickup',items:[{productId:p.id,quantity:1,startDate:date(7),endDate:date(8)}],idempotencyKey:'crud-unit-active'});assert.equal(booking.status,200,booking.error);
 assert.equal((await remove(a,'units',unit.id)).status,409);
 assert.equal((await remove(a,'products',p.id)).status,409);
 assert.equal((await c.request('order.cancel',{orderId:booking.data.id,reason:'Selesai pengujian'})).status,200);
 assert.equal((await remove(a,'units',unit.id)).data.action,'archived');
 assert.equal((await remove(a,'users','demo-customer')).data.action,'archived');
 const dashboard=(await a.request('admin.dashboard')).data;assert.ok(dashboard.users.some(u=>u.id==='demo-customer'&&u.active===false));
 assert.ok(dashboard.orders.some(o=>o.id===booking.data.id));
 // Restore the demo fixture for remaining tests, retaining its original verification.
 const u=dashboard.users.find(u=>u.id==='demo-customer');assert.equal((await a.request('admin.user.save',{id:u.id,name:u.name,role:u.role,active:true})).status,200);
});
test('service catalog persists through requests and role-specific deletion is enforced',async()=>{
 const a=await admin();let result=await a.request('admin.product.save',product('Layanan Cleaning CRUD','service','service'));assert.equal(result.status,200,result.error);const p=result.data;
 const html=await(await fetch(origin+'/index.php?page=service')).text();assert.ok(html.includes(p.name));
 const c=await new Client().login();const order=await c.request('service.create',{serviceProductId:p.id,device:'Kamera',brand:'Sony',model:'A7',complaint:'Sensor membutuhkan pembersihan.',appointment:date(7),diagnosisConsent:true,idempotencyKey:'crud-service'});assert.equal(order.status,200,order.error);assert.equal(order.data.service.productId,p.id);
 assert.equal((await remove(a,'products',p.id)).status,409);
 await c.request('order.cancel',{orderId:order.data.id,reason:'Selesai pengujian layanan'});
 assert.equal((await remove(a,'products',p.id)).data.action,'archived');
 assert.ok(!(await(await fetch(origin+'/index.php?page=service')).text()).includes('>'+p.name+'<'));
 const staff=(await a.request('admin.user.save',{name:'Sales CRUD',email:'crud-sales@example.test',role:'sales',password:'CrudSecure!2026',active:true})).data;
 const salesperson=new Client();await salesperson.bootstrap();await salesperson.request('auth.login',{email:staff.email,password:'CrudSecure!2026'});
 assert.equal((await remove(salesperson,'products','sony-a7-iv')).status,403);
 assert.equal((await salesperson.request('admin.user.save',{name:'Forbidden'})).status,403);
 assert.equal((await a.request('admin.product.save',product('Kategori Salah','sale','kamera'))).status,422);
});

test('rental duration guard, gallery images preservation, and orphaned productCards cleanup work',async()=>{
 const a=await admin();
 const emptyRates=await a.request('admin.product.save',{
  ...product('Tanpa Durasi','rental','kamera'),
  rentalRates:{
   '6h':{enabled:false,price:75000},
   '12h':{enabled:false,price:105000},
   '18h':{enabled:false,price:127000},
   '24h':{enabled:false,price:150000},
   '2d':{enabled:false,price:300000},
   'custom':{enabled:false,price:150000}
  }
 });
 assert.equal(emptyRates.status,422);
 assert.equal(emptyRates.code,'NO_DURATION_ENABLED');

 const saved=await a.request('admin.product.save',{
  ...product('Kamera Galeri CRUD','rental','kamera'),
  image:'camera.jpg',
  images:['camera.jpg','lens.jpg']
 });
 assert.equal(saved.status,200,saved.error);
 const pid=saved.data.id;
 assert.deepEqual(saved.data.images,['camera.jpg','lens.jpg']);

 // Editing without re-sending images preserves existing gallery images
 const updated=await a.request('admin.product.save',{
  id:pid,
  name:'Kamera Galeri Diperbarui',
  kind:'rental',
  category:'kamera',
  brand:'Sony',
  price:160000,
  deposit:100000,
  image:'camera.jpg',
  description:'Pengujian preservasi galeri gambar saat edit produk.',
  condition:'Baik',
  contents:['Body kamera'],
  active:true
 });
 assert.equal(updated.status,200,updated.error);
 assert.deepEqual(updated.data.images,['camera.jpg','lens.jpg']);

 // Save product card override in appearance, then permanently delete product and verify cleanup
 const dash=(await a.request('admin.dashboard')).data;
 const curApp=dash.appearance||{};
 const appSave=await a.request('admin.appearance.save',{
  ...curApp,
  shopName:dash.settings?.shopName||'GearKita',
  tagline:dash.settings?.tagline||'Rental, jual beli, dan servis kamera & perlengkapan camping',
  productCards:{...(curApp.productCards||{}),[pid]:{background:'#112233',text:'#ffffff',imageBackground:'#223344'}}
 });
 assert.equal(appSave.status,200,appSave.error);
 assert.ok(appSave.data.productCards?.[pid]);

 const delRes=await remove(a,'products',pid);
 assert.equal(delRes.status,200,delRes.error);
 assert.equal(delRes.data.action,'deleted');
 const afterApp=(await a.request('admin.dashboard')).data.appearance;
 assert.equal(afterApp?.productCards?.[pid],undefined);
});
