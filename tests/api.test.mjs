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
const customer=()=>new Client().login();

test('public catalog exposes five pillars without private user data',async()=>{
  const d=await new Client().bootstrap();
  assert.equal(d.user,null);assert.ok(d.csrf?.length>=24);
  assert.equal(new Set(d.categories.map(c=>c.id)).size,5);
  assert.ok(d.products.some(p=>p.kind==='rental'));assert.ok(d.products.some(p=>p.kind==='sale'));assert.ok(d.products.some(p=>p.kind==='service'));
  assert.doesNotMatch(JSON.stringify(d),/password_hash|passwordHash|nikEncrypted|privatePath/);
});

test('CSRF and anonymous transaction access are enforced by server',async()=>{
  const c=new Client();await c.bootstrap();
  assert.equal((await c.request('auth.login',{email:'admin@gearkita.local',password:'GearKita!2026'},{csrf:false})).status,403);
  assert.equal((await c.request('checkout.create',{type:'sale',items:[],consent:true,idempotencyKey:'anonymous'})).status,401);
});

test('registered customer cannot self-verify or enter admin API',async()=>{
  const c=new Client();await c.bootstrap();
  const r=await c.request('auth.register',{name:'Uji Registrasi',email:'register-test@example.test',phone:'081234560000',password:'StrongTest!2026',role:'admin',verificationStatus:'verified'});
  assert.equal(r.status,200,r.error);assert.equal(r.data.user.role,'customer');assert.notEqual(r.data.user.verificationStatus,'verified');
  assert.equal((await c.request('admin.dashboard')).status,403);
  const products=(await c.bootstrap()).products;const p=products.find(p=>p.kind==='sale');
  assert.equal((await c.request('checkout.create',{type:'sale',items:[{productId:p.id,quantity:1}],consent:true,idempotencyKey:'unverified-check'})).status,403);
});

test('rental booking reserves all requested units, rejects overlap and buffers return day',async()=>{
  const c=await customer();const p=(await c.bootstrap()).products.find(p=>p.kind==='rental'&&p.category==='kamera');
  const range={productId:p.id,startDate:date(15),endDate:date(16),quantity:1};
  const a=await c.request('availability',undefined,{query:range});assert.equal(a.status,200,a.error);assert.ok(a.data.availableUnits>0);
  const quantity=a.data.availableUnits;
  const body={type:'rental',items:[{productId:p.id,quantity,startDate:date(15),endDate:date(16),price:1}],delivery:'pickup',address:'',note:'API integration test',consent:true,idempotencyKey:'rental-reserve-all'};
  const created=await c.request('checkout.create',body);assert.equal(created.status,200,created.error);
  assert.equal(created.data.subtotal,p.price*2*quantity);assert.equal(created.data.deposit,p.deposit*quantity);
  const duplicate=await c.request('checkout.create',body);assert.equal(duplicate.status,200,duplicate.error);assert.equal(duplicate.data.id,created.data.id);
  const conflict=await c.request('checkout.create',{...body,idempotencyKey:'rental-overlap'});assert.equal(conflict.status,409,conflict.error);
  const buffer=await c.request('availability',undefined,{query:{...range,startDate:date(17),endDate:date(17)}});assert.equal(buffer.data.available,false);
  const later=await c.request('availability',undefined,{query:{...range,startDate:date(18),endDate:date(18)}});assert.equal(later.data.available,true);
  const outsider=new Client();await outsider.bootstrap();await outsider.request('auth.register',{name:'Other User',email:'other-test@example.test',phone:'081234560001',password:'StrongTest!2026'});
  const leak=await outsider.request('order',undefined,{query:{id:created.data.id}});assert.ok([403,404].includes(leak.status));
  const cancelled=await c.request('order.cancel',{orderId:created.data.id,reason:'Integration cleanup'});assert.equal(cancelled.status,200,cancelled.error);
  const freed=await c.request('availability',undefined,{query:range});assert.equal(freed.data.availableUnits,quantity);
});

test('past/reversed dates and invalid quantities never create transactions',async()=>{
  const c=await customer();const products=(await c.bootstrap()).products;const p=products.find(p=>p.kind==='rental');
  for(const [startDate,endDate] of [[date(-3),date(-1)],[date(5),date(4)],['not-a-date',date(6)],['2026-02-30','2026-03-02']]){
    const r=await c.request('availability',undefined,{query:{productId:p.id,startDate,endDate,quantity:1}});assert.ok([400,422].includes(r.status),`${startDate}: ${r.status}`);
  }
  const sale=products.find(p=>p.kind==='sale');
  for(const quantity of [0,-1,1.5,100000]){
    const r=await c.request('checkout.create',{type:'sale',items:[{productId:sale.id,quantity}],delivery:'pickup',consent:true,idempotencyKey:`bad-q-${quantity}`});assert.ok([400,409,422].includes(r.status),`${quantity}: ${r.status}`);
  }
});

test('sale checkout uses server prices and restores stock only once on cancellation',async()=>{
  const c=await customer();const p=(await c.bootstrap()).products.find(p=>p.kind==='sale'&&p.stock>=2);
  const r=await c.request('checkout.create',{type:'sale',items:[{productId:p.id,quantity:2,price:1}],delivery:'pickup',consent:true,idempotencyKey:'sale-stock'});
  assert.equal(r.status,200,r.error);assert.equal(r.data.subtotal,p.price*2);assert.equal(r.data.deposit,0);
  assert.equal((await c.bootstrap()).products.find(x=>x.id===p.id).stock,p.stock-2);
  const cancelled=await c.request('order.cancel',{orderId:r.data.id,reason:'Test'});assert.equal(cancelled.status,200,cancelled.error);
  await c.request('order.cancel',{orderId:r.data.id,reason:'Repeated cancellation'});
  assert.equal((await c.bootstrap()).products.find(x=>x.id===p.id).stock,p.stock);
});

test('customer proof submission cannot mark payment paid; finance confirmation is audited',async()=>{
  const c=await customer();const a=await admin();const p=(await c.bootstrap()).products.find(p=>p.kind==='sale'&&p.stock>0);
  const r=await c.request('checkout.create',{type:'sale',items:[{productId:p.id,quantity:1}],delivery:'pickup',consent:true,idempotencyKey:'payment-proof'});assert.equal(r.status,200,r.error);
  const submitted=await c.request('payment.submit',{orderId:r.data.id,reference:'TEST-MANUAL-TRANSFER',paymentStatus:'paid'});assert.equal(submitted.status,200,submitted.error);assert.equal(submitted.data.paymentStatus,'pending');
  assert.equal((await c.request('admin.order.update',{orderId:r.data.id,paymentStatus:'paid'})).status,403);
  const confirmed=await a.request('admin.order.update',{orderId:r.data.id,paymentStatus:'paid',status:'confirmed',note:'Manual reference checked'});assert.equal(confirmed.status,200,confirmed.error);assert.equal(confirmed.data.paymentStatus,'paid');
  const dash=await a.request('admin.dashboard');assert.equal(dash.status,200,dash.error);assert.ok(dash.data.audit.some(e=>String(e.entity).includes(r.data.id)||String(e.note).includes(r.data.id)));
});

test('service repair cannot start until customer accepts the current estimate',async()=>{
  const c=await customer();const a=await admin();
  const r=await c.request('service.create',{device:'Kamera',brand:'Sony',model:'A7 IV',complaint:'Layar tidak menyala setelah tombol power ditekan',appointment:date(5),accessories:'Baterai',diagnosisConsent:true,idempotencyKey:'service-approval'});assert.equal(r.status,200,r.error);
  const orderId=r.data.id;
  const quote=await a.request('admin.service.quote',{orderId,diagnosis:'Kabel layar perlu penggantian',estimate:275000});assert.equal(quote.status,200,quote.error);
  const blocked=await a.request('admin.order.update',{orderId,status:'repairing',note:'Premature repair'});assert.ok([409,422].includes(blocked.status),blocked.error);
  const approved=await c.request('service.estimate',{orderId,decision:'approve'});assert.equal(approved.status,200,approved.error);
  const repairing=await a.request('admin.order.update',{orderId,status:'repairing',note:'Estimate approved'});assert.equal(repairing.status,200,repairing.error);
});

test('identity review cannot be approved by a customer or without reviewer reason',async()=>{
  const c=new Client();await c.bootstrap();const r=await c.request('auth.register',{name:'Uji Identitas',email:'identity-test@example.test',phone:'081234560002',password:'StrongTest!2026'});assert.equal(r.status,200,r.error);
  const submission=await c.request('identity.submit',{fullName:'Uji Identitas',nik:'7201010101900001',birthDate:'1990-01-01',address:'Alamat fiktif untuk pengujian',socialHandle:'',consent:true,useDemoDocuments:true});assert.equal(submission.status,200,submission.error);assert.equal(submission.data.user.verificationStatus,'pending');
  assert.doesNotMatch(JSON.stringify(submission.data),/7201010101900001/);
  assert.equal((await c.request('admin.verification.review',{userId:r.data.user.id,decision:'approve',reason:'Self approval'})).status,403);
  const a=await admin();const missing=await a.request('admin.verification.review',{userId:r.data.user.id,decision:'approve',reason:''});assert.ok([400,422].includes(missing.status));
  const reviewed=await a.request('admin.verification.review',{userId:r.data.user.id,decision:'approve',reason:'Dokumen contoh diperiksa untuk uji lokal'});assert.equal(reviewed.status,200,reviewed.error);assert.equal(reviewed.data.verificationStatus,'verified');
});

test('identity files are not served to unauthenticated requests',async()=>{
  const r=await new Client().request('document',undefined,{query:{id:'unknown'}});assert.ok([401,403,404].includes(r.status));
});

test('new customer registration, phone login, 4-step KYC social fields, and storefront HTML pages render cleanly',async()=>{
  const c=new Client();await c.bootstrap();
  const reg=await c.request('auth.register',{
    name:'Budi Pratama Baru',
    email:'budi.baru@example.test',
    phone:'081234569911',
    birthDate:'2000-08-12',
    address:'Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong',
    password:'StrongTest!2026',
    role:'admin',
    verificationStatus:'verified'
  });
  assert.equal(reg.status,200,reg.error);
  assert.equal(reg.data.user.role,'customer');
  assert.equal(reg.data.user.verificationStatus,'unverified');
  assert.equal(reg.data.user.birthDate,'2000-08-12');

  // Login using phone number
  const phoneClient=new Client();await phoneClient.bootstrap();
  const loginRes=await phoneClient.request('auth.login',{email:'081234569911',password:'StrongTest!2026'});
  assert.equal(loginRes.status,200,loginRes.error);
  assert.equal(loginRes.data.user.id,reg.data.user.id);

  // Submit 4-step KYC with Instagram, Facebook, Google
  const kycRes=await phoneClient.request('identity.submit',{
    fullName:'Budi Pratama Baru',
    phone:'081234569911',
    nik:'7208011208000099',
    birthDate:'2000-08-12',
    address:'Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong',
    instagram:'@budi.pratama',
    facebook:'Budi Pratama',
    googleEmail:'budi.baru@example.test',
    consent:true,
    useDemoDocuments:true
  });
  assert.equal(kycRes.status,200,kycRes.error);
  assert.equal(kycRes.data.user.verificationStatus,'pending');
  assert.equal(kycRes.data.user.instagram,'@budi.pratama');

  // Verify storefront & KYC HTML pages render 200 with expected UI elements
  for(const page of ['home','categories','rental','sale','service','login','register','identity','verification']){
    const res=await fetch(`${origin}/index.php?page=${page}`,{headers:phoneClient.cookie?{Cookie:phoneClient.cookie}:{}});
    assert.equal(res.status,200,`Page ${page} returned ${res.status}`);
    const html=await res.text();
    assert.doesNotMatch(html,/Fatal error|Parse error|Uncaught Error/i);
  }
});

test('custom (>2 days) tariff pricing, disabled/unknown package guards, and hourly past-date rejection work together',async()=>{
  const a=await admin(),c=await customer();
  const createdProd=await a.request('admin.product.save',{
    name:'Kamera Tarif Custom Uji',
    kind:'rental',
    category:'kamera',
    brand:'Sony',
    price:300000,
    deposit:500000,
    image:'camera.jpg',
    description:'Pengujian tarif custom harian dan penguncian paket nonaktif.',
    condition:'Baik',
    contents:['Body kamera'],
    active:true,
    rentalRates:{
      '6h':{enabled:true,price:150000},
      '12h':{enabled:false,price:210000},
      '18h':{enabled:false,price:255000},
      '24h':{enabled:false,price:300000},
      '2d':{enabled:false,price:600000},
      'custom':{enabled:true,price:250000}
    }
  });
  assert.equal(createdProd.status,200,createdProd.error);
  const p=createdProd.data;
  const unitRes=await a.request('admin.unit.save',{productId:p.id,serial:'CUSTOM-TARIFF-01',status:'available',condition:'Baik'});
  assert.equal(unitRes.status,200,unitRes.error);

  // Past date with hourly startTime must be rejected
  const pastHourly=await c.request('availability',undefined,{query:{productId:p.id,startDate:date(-1),endDate:date(-1),startTime:'09:00',package:'6h',quantity:1}});
  assert.ok([400,422].includes(pastHourly.status),`Expected 400/422 for past hourly date, got ${pastHourly.status}`);

  // Disabled package & unknown package must be rejected
  const disabledAvail=await c.request('availability',undefined,{query:{productId:p.id,startDate:date(10),endDate:date(10),startTime:'09:00',package:'24h',quantity:1}});
  assert.equal(disabledAvail.status,400);
  assert.equal(disabledAvail.code,'PACKAGE_NOT_AVAILABLE');

  const unknownAvail=await c.request('availability',undefined,{query:{productId:p.id,startDate:date(10),endDate:date(10),package:'3d',quantity:1}});
  assert.equal(unknownAvail.status,422);
  assert.equal(unknownAvail.code,'INVALID_PACKAGE');

  const disabledCheckout=await c.request('checkout.create',{
    type:'rental',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'disabled-pkg-checkout',
    items:[{productId:p.id,quantity:1,startDate:date(10),endDate:date(10),package:'24h'}]
  });
  assert.equal(disabledCheckout.status,400);
  assert.equal(disabledCheckout.code,'PACKAGE_NOT_AVAILABLE');

  // Custom >2 days with startTime: date(10) 09:00 -> date(13) 09:00 = 3 days (72h) * 250,000 = 750,000
  const customAvail=await c.request('availability',undefined,{query:{productId:p.id,startDate:date(10),endDate:date(13),startTime:'09:00',package:'custom',quantity:1}});
  assert.equal(customAvail.status,200,customAvail.error);
  assert.equal(customAvail.data.available,true);
  assert.equal(customAvail.data.unitPrice,750000);

  const customCheckout=await c.request('checkout.create',{
    type:'rental',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'custom-tariff-checkout',
    items:[{productId:p.id,quantity:1,startDate:date(10),endDate:date(13),startTime:'09:00',package:'custom',price:1}]
  });
  assert.equal(customCheckout.status,200,customCheckout.error);
  assert.equal(customCheckout.data.subtotal,750000);
  assert.equal(customCheckout.data.items[0].package,'custom');
  assert.equal(customCheckout.data.items[0].durationHours,72);

  // Calendar-mode custom (without startTime): date(20)..date(23) = 4 inclusive days * 250,000 = 1,000,000 (NOT / 3)
  const calAvail=await c.request('availability',undefined,{query:{productId:p.id,startDate:date(20),endDate:date(23),package:'custom',quantity:1}});
  assert.equal(calAvail.status,200,calAvail.error);
  assert.equal(calAvail.data.available,true);
  assert.equal(calAvail.data.unitPrice,1000000);

  const calCheckout=await c.request('checkout.create',{
    type:'rental',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'custom-calendar-checkout',
    items:[{productId:p.id,quantity:1,startDate:date(20),endDate:date(23),package:'custom',price:1}]
  });
  assert.equal(calCheckout.status,200,calCheckout.error);
  assert.equal(calCheckout.data.subtotal,1000000);
  assert.equal(calCheckout.data.items[0].days,4);
});

test('server-side promo scoping/discount and incremental extension surcharge are enforced',async()=>{
  const a=await admin(),c=await customer();
  const promoRes=await a.request('admin.promo.save',{
    title:'Promo Rental 10%',
    code:'SEWA10',
    kind:'percent',
    discount:10,
    appliesTo:'rental',
    startsAt:date(0),
    endsAt:date(30),
    active:true
  });
  assert.equal(promoRes.status,200,promoRes.error);

  // Rental promo must be rejected on a sale checkout
  const saleProd=(await c.bootstrap()).products.find(x=>x.kind==='sale'&&x.stock>=1);
  const badPromo=await c.request('checkout.create',{
    type:'sale',
    promoCode:'SEWA10',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'promo-wrong-type',
    items:[{productId:saleProd.id,quantity:1}]
  });
  assert.equal(badPromo.status,422);
  assert.equal(badPromo.code,'PROMO_INVALID');

  const invalidPromo=await c.request('checkout.create',{
    type:'sale',
    promoCode:'TIDAKADA',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'promo-unknown',
    items:[{productId:saleProd.id,quantity:1}]
  });
  assert.equal(invalidPromo.status,422);
  assert.equal(invalidPromo.code,'PROMO_INVALID');

  // Create isolated rental product at 320,000/day -> 2 days = 640,000 -> 10% promo = 64,000 -> subtotal 576,000
  const prodRes=await a.request('admin.product.save',{
    name:'Kamera Perpanjangan Uji',
    kind:'rental',
    category:'kamera',
    brand:'Canon',
    price:320000,
    deposit:100000,
    image:'camera.jpg',
    description:'Pengujian promo rental dan perpanjangan bertahap.',
    condition:'Baik',
    contents:['Body kamera'],
    active:true
  });
  assert.equal(prodRes.status,200,prodRes.error);
  const rp=prodRes.data;
  await a.request('admin.unit.save',{productId:rp.id,serial:'EXT-TARIFF-01',status:'available',condition:'Baik'});

  const rentalOrder=await c.request('checkout.create',{
    type:'rental',
    promoCode:'SEWA10',
    delivery:'pickup',
    consent:true,
    idempotencyKey:'promo-ext-rental',
    items:[{productId:rp.id,quantity:1,startDate:date(25),endDate:date(26),package:'2d'}]
  });
  assert.equal(rentalOrder.status,200,rentalOrder.error);
  assert.equal(rentalOrder.data.promoCode,'SEWA10');
  assert.equal(rentalOrder.data.subtotalBeforeDiscount,640000);
  assert.equal(rentalOrder.data.discountAmount,64000);
  assert.equal(rentalOrder.data.subtotal,576000);
  assert.equal(rentalOrder.data.total,676000);

  // Submit payment proof, confirm order and approve a 2-day extension (total 4 days = 1,280,000; delta = 640,000, NOT 1,280,000)
  const paySub=await c.request('payment.submit',{orderId:rentalOrder.data.id,reference:'TEST-EXT-PAY-01'});
  assert.equal(paySub.status,200,paySub.error);
  const confirmed=await a.request('admin.order.update',{orderId:rentalOrder.data.id,paymentStatus:'paid',status:'confirmed',note:'Lunas uji perpanjangan'});
  assert.equal(confirmed.status,200,confirmed.error);
  const extReq=await c.request('extension.request',{orderId:rentalOrder.data.id,endDate:date(28),reason:'Butuh 2 hari tambahan'});
  assert.equal(extReq.status,200,extReq.error);
  const extDecide=await a.request('admin.extension.decide',{orderId:rentalOrder.data.id,decision:'approve',reason:'Unit kosong untuk perpanjangan'});
  assert.equal(extDecide.status,200,extDecide.error);
  assert.equal(extDecide.data.extension.additionalAmount,640000);
  assert.equal(extDecide.data.subtotal,576000+640000);
  assert.equal(extDecide.data.items[0].days,4);
  assert.equal(extDecide.data.items[0].price,1280000);
});


