(() => {
'use strict';
const app=document.querySelector('.ad-app');
if(!app || !document.querySelector('#ad-content')) return;
const section=app.dataset.adminSection,role=app.dataset.adminRole,$=(s,root=document)=>root.querySelector(s),$$=(s,root=document)=>[...root.querySelectorAll(s)];
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(v)||0);
const date=v=>v?new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Makassar'}).format(new Date(String(v).includes('T')?v:String(v).replace(' ','T'))):'—';
const shortDate=v=>v?new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Makassar'}).format(new Date(v)):'—';
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Makassar'}).format(new Date());
const link=s=>`?page=admin&section=${encodeURIComponent(s)}`;
const media=v=>String(v).startsWith('public-')?`api/index.php?action=public.media&id=${encodeURIComponent(v)}`:`public/media/${encodeURIComponent(v||'camera.jpg')}`;
const content=$('#ad-content'),dialog=$('#ad-dialog');
let state={orders:[],users:[],units:[],verifications:[],payments:[],audit:[],promos:[],support:[],categories:[],packages:[],stockMovements:[],settings:{},stats:{}},products=window.GK?.products||[];
let saveHandler=null,filter='',statusFilter='';
const labels={pending:'Menunggu',unpaid:'Belum dibayar',paid:'Lunas',refunded:'Dikembalikan',awaiting_payment:'Menunggu pembayaran',confirmed:'Dikonfirmasi',preparing:'Disiapkan',ready:'Siap diambil',active:'Sedang disewa',returned:'Dikembalikan',inspection:'Inspeksi',completed:'Selesai',cancelled:'Dibatalkan',submitted:'Diajukan',received:'Diterima',diagnosing:'Diagnosis',awaiting_approval:'Menunggu persetujuan',quoted:'Menunggu persetujuan',approved:'Disetujui',rejected:'Ditolak',revision:'Perlu revisi',repairing:'Dikerjakan',testing:'Quality check',processing:'Diproses',packed:'Siap kirim',shipped:'Dikirim',delivered:'Diterima',available:'Siap sewa',maintenance:'Perawatan',retired:'Tidak aktif',verified:'Terverifikasi',unverified:'Belum terverifikasi',open:'Terbuka',replied:'Ditanggapi',resolved:'Diselesaikan',closed:'Ditutup',requested:'Diajukan',processed:'Diproses',rental:'Rental',sale:'Penjualan',service:'Servis',admin:'Administrator',sales:'Penjualan',technician:'Teknisi',verifier:'Verifikator',finance:'Keuangan',customer:'Pelanggan'};
const label=s=>s==='active'&&['categories','catalog','units','packages','sales','stock','services','customers','promos','team'].includes(section)?'Aktif':s==='account-active'?'Aktif':labels[s]||s||'—';
const tone=s=>['paid','completed','available','verified','approved','resolved','delivered'].includes(s)?'green':['pending','unpaid','awaiting_payment','preparing','inspection','revision','requested','submitted','awaiting_approval','quoted'].includes(s)?'orange':['rejected','cancelled','retired','refunded'].includes(s)?'red':['active','shipped','repairing','processing','confirmed'].includes(s)?'blue':'purple';
const pill=s=>`<span class="ad-pill ${tone(s)}">${E(label(s))}</span>`;
const btn=(text,action,id='',extra='',style='')=>`<button type="button" class="ad-btn ad-btn-small ${style}" data-admin-action="${E(action)}" data-id="${E(id)}" ${extra}>${E(text)}</button>`;
const note=(text,color='')=>`<div class="ad-note ${color}">${text}</div>`;
const empty=(title='Belum ada data',message='Data akan muncul setelah aktivitas pertama dicatat.')=>`<div class="ad-empty"><span class="ad-empty-icon">◇</span><strong>${E(title)}</strong><p>${E(message)}</p></div>`;
const panel=(title,body,subtitle='',action='')=>`<section class="ad-panel"><div class="ad-panel-heading"><div><h2>${E(title)}</h2>${subtitle?`<p>${E(subtitle)}</p>`:''}</div>${action}</div>${body}</section>`;
const table=(headers,rows,foot='')=>rows.length?`<div class="ad-panel"><div class="ad-table-wrap"><table class="ad-table"><thead><tr>${headers.map(h=>`<th scope="col">${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>${foot?`<div class="ad-table-note">${E(foot)}</div>`:''}</div>`:`<div class="ad-panel">${empty()}</div>`;
const row=(cells,search='',status='')=>`<tr data-search="${E(search.toLowerCase())}" data-status="${E(status)}">${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`;
const productCell=p=>`<div class="ad-product-cell"><img class="ad-product-thumb" src="${media(p.image)}" alt="" loading="lazy"><div><strong>${E(p.name)}</strong><small>${E(p.brand||p.category)} · ${E(p.id)}</small></div></div>`;
const stat=(title,value,sub,icon='↗')=>`<article class="ad-stat"><div class="ad-stat-top"><span class="ad-stat-label">${E(title)}</span><span class="ad-stat-icon">${icon}</span></div><strong class="ad-stat-value">${E(value)}</strong><div class="ad-stat-note">${E(sub)}</div></article>`;
const field=(name,title,value='',type='text',opts={})=>`<label class="ad-field ${opts.full?'full':''}">${E(title)}${type==='textarea'?`<textarea name="${E(name)}" ${opts.required?'required':''} rows="${opts.rows||3}">${E(value)}</textarea>`:type==='select'?`<select name="${E(name)}" ${opts.required?'required':''}>${(opts.options||[]).map(o=>`<option value="${E(Array.isArray(o)?o[0]:o)}" ${String(Array.isArray(o)?o[0]:o)===String(value)?'selected':''}>${E(Array.isArray(o)?o[1]:label(o))}</option>`).join('')}</select>`:`<input name="${E(name)}" type="${type}" value="${E(value)}" ${opts.required?'required':''} ${opts.min!==undefined?`min="${opts.min}"`:''} ${opts.max!==undefined?`max="${opts.max}"`:''} ${opts.readonly?'readonly':''} ${opts.minlength?`minlength="${opts.minlength}"`:''} ${opts.step?`step="${opts.step}"`:''} ${opts.accept?`accept="${E(opts.accept)}"`:''} ${opts.placeholder?`placeholder="${E(opts.placeholder)}"`:''}>`}${opts.hint?`<small>${E(opts.hint)}</small>`:''}</label>`;
function toast(message,type='success'){const t=$('#ad-toast');t.textContent=message;t.classList.toggle('error',type==='error');t.hidden=false;setTimeout(()=>t.hidden=true,4500);}
async function api(action,payload,query){return window.GearKita.api(action,payload,query);}
function modal(title,html){$('#ad-dialog-title').textContent=title;$('#ad-dialog-content').innerHTML=html;if(!dialog.open)dialog.showModal();}
function form(title,fields,onSave,{intro='',submit='Simpan perubahan',wide=false}={}){saveHandler=onSave;modal(title,`<form class="ad-form" id="ad-active-form"><div class="ad-form-error" role="alert" hidden></div>${intro}<div class="ad-form-grid">${fields}</div><div class="ad-form-actions"><button type="button" class="ad-btn" data-close-dialog>Batal</button><button type="submit" class="ad-btn ad-btn-primary">${E(submit)}</button></div></form>`);}
async function reload(showLoading=false){try{if(showLoading)content.innerHTML='<div class="ad-loading"><span class="ad-spinner"></span>Memuat data terbaru…</div>';const [dashboard,boot]=await Promise.all([api('admin.dashboard'),api('bootstrap')]);state={...state,...dashboard};products=dashboard.products||boot.products||products;window.GK.csrf=boot.csrf;window.GK.products=products;$('#ad-error').hidden=true;render();}catch(err){$('#ad-error').textContent=err.message;$('#ad-error').hidden=false;content.innerHTML=empty('Data belum dapat dimuat','Gunakan tombol muat ulang di bagian atas setelah koneksi tersedia.');}finally{content.setAttribute('aria-busy','false');}}
function selectedOrders(){const start=$('#ad-from')?.value||'',end=$('#ad-until')?.value||'';return state.orders.filter(o=>{const d=String(o.createdAt||'').slice(0,10);return(!start||d>=start)&&(!end||d<=end);});}
function headingActions(html=''){$('#ad-heading-actions').innerHTML=html;}
function setStatuses(values){const el=$('#ad-status-filter');if(!el)return;const current=el.value;el.innerHTML='<option value="">Semua status</option>'+[...new Set(values)].filter(Boolean).map(v=>`<option value="${E(v)}">${E(label(v))}</option>`).join('');el.value=current;}
function applyFilter(){const items=$$('[data-search]',content);let count=0;for(const item of items){const show=(!filter||item.dataset.search.includes(filter))&&(!statusFilter||item.dataset.status===statusFilter);item.hidden=!show;if(show)count++;}if($('#ad-result-count'))$('#ad-result-count').textContent=`${count} ditampilkan`;$('#ad-no-match')?.remove();if(items.length&&count===0)content.insertAdjacentHTML('beforeend','<div class="ad-no-filter" id="ad-no-match">Tidak ada hasil sesuai pencarian atau filter ini.</div>');}
function render(){const badge=$('[data-kyc-count]');if(badge){const n=state.verifications.filter(v=>v.status==='pending').length;badge.textContent=n;badge.hidden=!n;}const renderers={dashboard:renderDashboard,categories:renderCategories,catalog:()=>renderProducts('rental'),units:renderUnits,calendar:renderCalendar,rentals:()=>renderOrders('rental'),packages:renderPackages,sales:()=>renderProducts('sale'),stock:renderStock,'sale-orders':()=>renderOrders('sale'),services:renderServices,technicians:renderTechnicians,verifications:()=>renderVerifications(false),'verification-history':()=>renderVerifications(true),customers:renderCustomers,payments:renderPayments,reports:renderReports,promos:renderPromos,support:renderSupport,team:renderTeam,appearance:()=>window.GearKitaAppearance.mount(content,state,{api,reload,toast}),settings:renderSettings,audit:renderAudit};(renderers[section]||renderDashboard)();applyFilter();}
function orderTable(orders,{compact=false}={}){return table(['Pesanan','Pelanggan','Layanan / periode','Total','Status',''],orders.map(o=>row([`<strong>${E(o.id)}</strong><small>${date(o.createdAt)}</small>`,E(o.customerName||state.users.find(u=>u.id===o.userId)?.name||'Pelanggan'),`${E(label(o.type))}<small>${o.type==='rental'?`${shortDate(o.startDate)} – ${shortDate(o.endDate)}`:E(o.items?.[0]?.name||o.service?.device||'')}</small>`,`<strong>${money(o.total)}</strong><small>${E(label(o.paymentStatus))}</small>`,pill(o.status),btn('Detail','order',o.id)],`${o.id} ${o.customerName} ${o.items?.map(i=>i.name).join(' ')}`,o.status)));}
function paidRevenue(o){
 const unpaid=o.extension?.status==='approved'&&o.extension?.paymentStatus!=='paid'?Number(o.extension.additionalAmount||0):0;
 const paid=Number(o.paidAmount??(Number(o.total)-unpaid));
 const refunded=o.refundStatus==='processed'?Math.max(0,Number(o.refund?.amount||0)-Number(o.depositRefunded||0)):0;
 return o.paymentStatus==='paid'?Math.max(0,paid-Number(o.deposit||0)-refunded):0;
}
function revenue(orders,type){return orders.filter(o=>o.type===type&&o.paymentStatus==='paid').reduce((a,o)=>a+paidRevenue(o),0);}
function chart(orders){if(!orders.length)return empty('Belum ada transaksi pada periode ini','Grafik terbentuk dari transaksi yang benar-benar tercatat.');const buckets=new Map;orders.forEach(o=>{const day=String(o.createdAt).slice(0,10);if(!buckets.has(day))buckets.set(day,{rental:0,sale:0});if(o.paymentStatus==='paid'&&['rental','sale'].includes(o.type))buckets.get(day)[o.type]+=Number(o.subtotal||0);});const entries=[...buckets.entries()].sort(([a],[b])=>a.localeCompare(b)).slice(-14),max=Math.max(1,...entries.flatMap(([,v])=>[v.rental,v.sale]));return `<div class="ad-panel-body"><div class="ad-chart">${entries.map(([d,v])=>`<div class="ad-chart-bar" title="${E(date(d))}: rental ${money(v.rental)}, penjualan ${money(v.sale)}"><span style="height:${Math.max(1,v.rental/max*100)}%"></span><span style="height:${Math.max(1,v.sale/max*100)}%"></span><small>${E(shortDate(d))}</small></div>`).join('')}</div><div class="ad-legend"><span><i></i> Pendapatan rental</span><span><i></i> Penjualan produk</span></div></div>`;}
function renderDashboard(){headingActions(btn('Laporan bisnis ↗','navigate','reports','','ad-btn-primary'));const orders=selectedOrders(),active=state.orders.filter(o=>o.type==='rental'&&!['completed','cancelled'].includes(o.status)),pending=state.verifications.filter(v=>v.status==='pending'),due=active.filter(o=>o.endDate===today()),services=state.orders.filter(o=>o.type==='service'&&!['completed','cancelled'].includes(o.status)),low=products.filter(p=>p.kind==='sale'&&p.stock<=3),stats=state.stats;
const cards=[stat('Pendapatan rental',money(revenue(orders,'rental')),'Pembayaran lunas · deposit terpisah','↗'),stat('Penjualan produk',money(revenue(orders,'sale')),'Pembayaran lunas pada periode','▣'),stat('Rental berjalan',active.length,'Seluruh booking yang belum selesai','◷'),stat('Butuh verifikasi',pending.length,'Pengajuan menunggu keputusan','✓')];
const tasks=[['Pengembalian hari ini',`${due.length} booking perlu ditindaklanjuti`,'rentals','↩'],['Pengajuan identitas',`${pending.length} pelanggan menunggu tinjauan`,'verifications','✓'],['Stok produk menipis',`${low.length} produk dengan stok ≤ 3`,'stock','□'],['Pekerjaan servis',`${services.length} tiket belum selesai`,'services','⚒']].filter(t=>hasScreen(t[2]));
content.innerHTML=`<div class="ad-stats">${cards.join('')}</div><div class="ad-grid">${panel('Performa pendapatan',chart(orders),'Transaksi lunas dalam periode yang dipilih',`<span class="ad-pill green">Data tercatat</span>`)}${panel('Perlu perhatian',`<div class="ad-panel-body"><ul class="ad-task-list">${tasks.map(t=>`<li><span class="ad-task-bullet">${t[3]}</span><div><strong>${E(t[0])}</strong><small>${E(t[1])}</small></div><a href="${link(t[2])}" aria-label="Buka ${E(t[0])}">›</a></li>`).join('')}</ul></div>`,'Prioritas operasional hari ini')}</div><div class="ad-panel-heading"><div><h2>Pesanan terbaru</h2><p>Aktivitas lintas layanan yang dapat Anda akses</p></div></div>${orderTable(state.orders.slice().sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,7))}<div class="ad-grid">${panel('Aktivitas terakhir',auditTimeline(state.audit.slice(0,5)),'Perubahan penting yang tercatat')}${panel('Dana & operasional',`<div class="ad-panel-body ad-metric-list"><div>Deposit masih ditahan<strong>${money(stats.heldDeposits||0)}</strong></div><div>Pendapatan servis periode ini<strong>${money(revenue(orders,'service'))}</strong></div><div>Unit dalam perawatan<strong>${state.units.filter(u=>u.status==='maintenance').length} unit</strong></div><div>Pengembalian hari ini<strong>${due.length} booking</strong></div></div>`,'Deposit merupakan titipan, bukan pendapatan')}</div>`;}
function hasScreen(s){return !!$(`.ad-nav-link[href*="section=${s}"]`) || (s==='dashboard');}
function renderCategories(){headingActions(btn('+ Tambah kategori','category','','','ad-btn-primary'));const categories=state.categories.length?state.categories:(window.GK.categories||[]);content.innerHTML=note('Jenis transaksi tetap melekat pada produk. Mengubah kategori tidak memindahkan stok jual menjadi aset rental.')+`<div class="ad-category-list">${categories.map(c=>{const n=products.filter(p=>p.category===c.id).length;return `<article class="ad-panel ad-category-card" data-search="${E(`${c.name} ${c.id}`.toLowerCase())}" data-status="${c.active===false?'retired':'active'}"><span class="ad-category-letter">${E((c.name||'?').slice(0,1))}</span><h2>${E(c.name)}</h2><p>${E(c.description||'Kategori katalog GearKita.')}</p><span class="ad-muted">${n} produk · urutan ${Number(c.sortOrder||0)}</span>${c.parentId?`<p>Subkategori dari ${E(c.parentId)}</p>`:''}<div class="ad-category-card-footer">${pill(c.active===false?'retired':'active')}${btn('Edit kategori','category',c.id)}${['kamera','livestreaming','camping','service','produk'].includes(c.id)?'':deleteButton('categories',c.id)}</div></article>`;}).join('')}</div>`;setStatuses(['active','retired']);}
function renderProducts(kind){
 const list=products.filter(p=>p.kind===kind&&!p.isPackage),rental=kind==='rental',sale=kind==='sale';
 headingActions(btn('+ Tambah '+(kind==='service'?'layanan':'produk'),'product-new',kind,'','ad-btn-primary'));
 content.innerHTML=note(rental?'Kelola produk rental, lalu tambahkan unit fisik untuk menentukan ketersediaan.':sale?'Produk yang sudah memiliki riwayat akan diarsipkan ketika dihapus. Perubahan stok dicatat melalui Inventaris penjualan.':'Kelola katalog layanan dan biaya awal. Pengerjaan tetap menunggu persetujuan estimasi pelanggan.')+
 table(['Produk / layanan','Kategori',rental?'Unit fisik':sale?'Stok jual':'Jenis',rental?'Tarif / hari':'Harga / biaya awal','Publikasi','Tindakan'],list.map(p=>row([
 productCell(p),E(state.categories.find(c=>c.id===p.category)?.name||p.category),rental?state.units.filter(u=>u.productId===p.id&&u.status!=='retired').length+' unit':sale?Number(p.stock||0)+' pcs':'Layanan servis',money(p.price),pill(p.active?'active':'retired'),
 '<div class="ad-row-actions">'+btn('Edit','product',p.id)+deleteButton('products',p.id)+(p.active?'<a class="ad-btn ad-btn-small" target="_blank" rel="noopener" href="?page='+(kind==='service'?'service':'product')+'&id='+encodeURIComponent(p.id)+'">Pratinjau ↗</a>':'')+'</div>'
 ],p.id+' '+p.name+' '+p.brand+' '+p.category,p.active?'active':'retired')));setStatuses(['active','retired']);
}
function renderUnits(){headingActions(btn('+ Tambah unit','unit','','','ad-btn-primary'));content.innerHTML=`<div class="ad-stats">${stat('Seluruh aset',state.units.length,'Unit fisik yang terdaftar','□')}${stat('Siap sewa',state.units.filter(u=>u.status==='available').length,'Status aset tersedia','✓')}${stat('Dalam perawatan',state.units.filter(u=>u.status==='maintenance').length,'Diblok dari pemesanan','⚒')}${stat('Tidak aktif',state.units.filter(u=>u.status==='retired').length,'Tidak ditawarkan untuk sewa','—')}</div>`+table(['Nomor aset','Produk','Kondisi','Status aset',''],state.units.map(u=>row([`<strong>${E(u.serial)}</strong><small>${E(u.id)}</small>`,E(products.find(p=>p.id===u.productId)?.name||u.productId),E(u.condition||'—'),pill(u.status),'<div class="ad-row-actions">'+btn('Detail & kondisi','unit',u.id)+deleteButton('units',u.id)+'</div>'],`${u.serial} ${u.id} ${u.condition} ${products.find(p=>p.id===u.productId)?.name}`,u.status)),'Status aset dan status booking adalah pencatatan terpisah. Unit yang terikat booking aktif tidak boleh diblok diam-diam.');setStatuses(state.units.map(u=>u.status));}
function renderCalendar(){headingActions(btn('Kelola unit','navigate','units'));const from=$('#ad-from').value,end=$('#ad-until').value,days=[];let d=new Date(from+'T00:00:00');const finish=new Date(end+'T00:00:00');for(let i=0;i<31&&d<=finish;i++,d.setDate(d.getDate()+1)){days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);}const bookings=state.orders.filter(o=>o.type==='rental'&&!['cancelled','completed'].includes(o.status));content.innerHTML=note(`Kalender menampilkan maksimal 31 hari. Buffer inspeksi ${Number(state.settings.rentalBufferDays??1)} hari setelah pengembalian ikut memblokir ketersediaan. Blok perawatan dibuat melalui kondisi unit.`)+`<div class="ad-panel"><div class="ad-panel-heading"><div><h2>Jadwal unit rental</h2><p>Klik booking untuk detail. Penetapan unit mengikuti reservasi server.</p></div><div class="ad-legend"><span><i></i> Booking / buffer</span><span><i></i> Perawatan</span></div></div><div class="ad-table-wrap"><table class="ad-table ad-calendar-table"><thead><tr><th>Unit / nomor aset</th>${days.map(day=>`<th>${E(shortDate(day))}</th>`).join('')}</tr></thead><tbody>${state.units.map(u=>{const p=products.find(p=>p.id===u.productId);return `<tr><td><strong>${E(u.serial)}</strong><small>${E(p?.name||u.productId)}</small></td>${days.map(day=>{const found=bookings.find(o=>{const item=o.items?.find(i=>i.productId===u.productId);if(!item)return false;const ids=o.unitIds||o.reservedUnitIds;const matches=Array.isArray(ids)?ids.includes(u.id):true;const until=new Date((item.endDate||o.endDate)+'T00:00:00');until.setDate(until.getDate()+Number(state.settings.rentalBufferDays??1));return matches&&day>=(item.startDate||o.startDate)&&new Date(day+'T00:00:00')<=until;});return `<td>${u.status!=='available'?`<button class="ad-calendar-slot maintenance" data-admin-action="unit" data-id="${E(u.id)}">${E(label(u.status))}</button>`:found?`<button class="ad-calendar-slot" data-admin-action="order" data-id="${E(found.id)}" title="${E(found.id)}">${E(found.id.slice(-7))}</button>`:'<span class="ad-calendar-free">—</span>'}</td>`;}).join('')}</tr>`;}).join('')}</tbody></table></div>${!state.units.length?empty('Belum ada unit fisik','Tambahkan unit untuk mulai mengelola kalender.'):''}</div>`;}
function renderOrders(type){headingActions(btn('Kalender unit','navigate','calendar'));if(type==='sale')headingActions(btn('Inventaris jual','navigate','stock'));const list=state.orders.filter(o=>o.type===type);content.innerHTML=note(type==='rental'?'Serah terima membutuhkan checklist dan bukti foto. Sewa harus melewati pengembalian dan inspeksi sebelum dapat diselesaikan.':'Konfirmasi pembayaran hanya dapat dilakukan oleh administrator atau keuangan. Resi dicatat manual; status eksternal tidak diklaim tersinkronisasi.')+orderTable(list);setStatuses(list.map(o=>o.status));}
function renderPackages(){headingActions(btn('+ Tambah paket','package','','','ad-btn-primary'));const packages=state.packages.length?state.packages:products.filter(p=>p.components?.length);content.innerHTML=note('Ketersediaan paket mengikuti seluruh komponen. Perubahan komponen diperiksa terhadap booking yang sudah terikat oleh server.')+table(['Paket rental','Komponen','Tarif / hari','Deposit','Status',''],packages.map(p=>row([productCell(p),`${(p.components||[]).map(c=>`${E(products.find(x=>x.id===c.productId)?.name||c.productId)} × ${Number(c.quantity)}`).join('<br>')||'Komponen belum diatur'}`,money(p.price),money(p.deposit),pill(p.active?'active':'retired'),'<div class="ad-row-actions">'+btn('Edit paket','package',p.id)+deleteButton('products',p.id)+'</div>'],`${p.name} ${p.id}`,p.active?'active':'retired')));setStatuses(['active','retired']);}
function renderStock(){const list=products.filter(p=>p.kind==='sale');headingActions(btn('Ekspor stok','export-stock'));content.innerHTML=`<div class="ad-stats">${stat('Stok tersedia',list.reduce((a,p)=>a+Number(p.stock||0),0),'Unit produk jual saat ini','▣')}${stat('Produk aktif',list.filter(p=>p.active).length,'SKU produk penjualan','□')}${stat('Stok rendah',list.filter(p=>p.stock>0&&p.stock<=3).length,'Tersedia 1–3 unit','!')}${stat('Stok habis',list.filter(p=>Number(p.stock)===0).length,'Perlu penerimaan barang','—')}</div>`+table(['Produk','Stok tersedia','Status stok',''],list.map(p=>row([productCell(p),`<span class="ad-stock-number ${p.stock<=3?'low':''}">${Number(p.stock||0)}</span> pcs`,pill(p.stock>3?'available':p.stock>0?'pending':'retired'),btn('Catat perubahan','stock',p.id)],`${p.id} ${p.name}`,p.stock>3?'available':p.stock>0?'pending':'retired')))+panel('Pergerakan stok',state.stockMovements.length?table(['Waktu','Produk','Perubahan','Alasan','Petugas'],state.stockMovements.slice().reverse().map(m=>row([date(m.createdAt),E(products.find(p=>p.id===m.productId)?.name||m.productId),`<strong>${Number(m.quantity??m.delta)>0?'+':''}${Number(m.quantity??m.delta)}</strong>`,E(m.reason||m.note||'—'),E(m.actor||'—')]))):empty('Belum ada penyesuaian stok','Penerimaan, koreksi, dan retur akan dicatat di sini.'),'Setiap perubahan stok membutuhkan alasan');setStatuses(['available','pending','retired']);}
function renderServices(){headingActions(btn('+ Tambah layanan','product-new','service','','ad-btn-primary')+btn('Jadwal teknisi','navigate','technicians'));const list=state.orders.filter(o=>o.type==='service'),cols=[['Masuk & diagnosis',['submitted','received','diagnosing']],['Butuh keputusan',['awaiting_approval','quoted','approved']],['Perbaikan & QC',['repairing','testing']],['Siap & selesai',['ready','completed','cancelled']]];content.innerHTML=note('Pekerjaan perbaikan hanya dapat dimulai setelah pelanggan menyetujui estimasi. Revisi estimasi membatalkan persetujuan sebelumnya.')+`<div class="ad-board">${cols.map(([name,statuses])=>{const tickets=list.filter(o=>statuses.includes(o.status));return `<section class="ad-board-column"><h2>${name}<span>${tickets.length}</span></h2>${tickets.length?tickets.map(o=>`<article class="ad-ticket" data-search="${E(`${o.id} ${o.customerName} ${o.service?.device} ${o.service?.complaint}`.toLowerCase())}" data-status="${E(o.status)}"><small>${E(o.id)} · ${shortDate(o.createdAt)}</small><h3>${E(o.service?.device||o.items?.[0]?.name||'Perangkat servis')}</h3><p>${E(o.service?.complaint||'Keluhan belum dicatat')}</p>${pill(o.status)}<small style="display:block;margin-top:10px">${E(o.customerName||'Pelanggan')} · ${o.service?.appointment?date(o.service.appointment):'Belum dijadwalkan'}</small>${btn('Buka tiket','order',o.id)}</article>`).join(''):'<div class="ad-muted" style="padding:12px 0">Belum ada tiket.</div>'}</section>`;}).join('')}</div>`;content.insertAdjacentHTML('beforeend','<div class="ad-panel-heading"><h2>Katalog layanan servis</h2></div>'+table(['Layanan','Biaya awal','Publikasi','Tindakan'],products.filter(p=>p.kind==='service').map(p=>row([productCell(p),money(p.price),pill(p.active?'active':'retired'),btn('Edit layanan','product',p.id)+deleteButton('products',p.id)],p.name,p.active?'active':'retired'))));setStatuses([...list.map(o=>o.status),'active','retired']);}
function renderTechnicians(){headingActions(btn('Papan servis','navigate','services'));const techs=state.users.filter(u=>u.role==='technician'),orders=state.orders.filter(o=>o.type==='service'&&!['completed','cancelled'].includes(o.status));content.innerHTML=note('Jadwal ini khusus pekerjaan servis. Unit toko yang masuk perawatan juga harus diblokir melalui halaman Unit fisik.')+`<div class="ad-stats">${stat('Teknisi terdaftar',techs.length,'Akun dengan peran teknisi','♙')}${stat('Pekerjaan aktif',orders.length,'Tiket servis belum selesai','⚒')}${stat('Belum dialokasikan',orders.filter(o=>!(o.service?.technicianId||o.technicianId)).length,'Perlu penanggung jawab','!')}${stat('Siap diambil',orders.filter(o=>o.status==='ready').length,'Perbaikan selesai dan lolos QC','✓')}</div>`+panel('Alokasi pekerjaan',table(['Tiket / perangkat','Pelanggan','Teknisi','Jadwal','Status',''],orders.map(o=>{const tech=state.users.find(u=>u.id===(o.service?.technicianId||o.technicianId));return row([`<strong>${E(o.id)}</strong><small>${E(o.service?.device)}</small>`,E(o.customerName),E(tech?.name||'Belum dialokasikan'),date(o.service?.appointment),pill(o.status),btn('Atur penugasan','assign',o.id)]);})))+panel('Tim teknisi',techs.length?table(['Teknisi','Tiket aktif',''],techs.map(t=>row([`<div class="ad-tech-card"><span class="ad-avatar">${E(t.name.slice(0,1))}</span><strong>${E(t.name)}</strong></div>`,String(orders.filter(o=>(o.service?.technicianId||o.technicianId)===t.id).length),E(t.email)]))):empty('Belum ada teknisi','Administrator dapat mengatur peran akun pada halaman Tim & akses.'));}
function renderVerifications(history){headingActions(btn(history?'Antrian aktif':'Riwayat keputusan','navigate',history?'verifications':'verification-history'));const list=history?state.verifications:state.verifications.filter(v=>['pending','revision'].includes(v.status));content.innerHTML=note('Dokumen identitas hanya dapat dibuka oleh administrator dan verifikator. NIK tetap disamarkan. Setiap keputusan wajib disertai alasan.')+table(['Pengajuan','Pelanggan','Identitas','Diajukan','Status',''],list.map(v=>row([`<strong>${E(v.id)}</strong><small>${E(v.socialHandle||'Identitas internal')}</small>`,`<strong>${E(v.name)}</strong><small>${E(v.email)}</small>`,E(v.nikMasked||'•••• •••• ••••'),date(v.submittedAt),pill(v.status),btn(history?'Lihat riwayat':'Tinjau','verification',v.id)],`${v.id} ${v.name} ${v.email}`,v.status)))+(history?panel('Jejak keputusan',auditTimeline(state.audit.filter(a=>/verification|identity/.test(a.action)).slice(0,30)),'Pengajuan ulang dibuat pelanggan setelah menerima catatan revisi.'):note('Mode contoh menggunakan dokumen contoh yang ditandai jelas. Tidak ada pemeriksaan Dukcapil, liveness, atau koneksi sosial otomatis.','orange'));setStatuses(list.map(v=>v.status));}
function renderCustomers(){headingActions((role==='admin'?btn('+ Tambah pelanggan','customer-new','','','ad-btn-primary'):'')+btn('Bantuan pelanggan','navigate','support'));const users=state.users.filter(u=>u.role==='customer');content.innerHTML=note('Daftar ini memuat data operasional. Dokumen identitas dan NIK lengkap tidak ditampilkan di database pelanggan.')+table(['Pelanggan','Kontak','Status akun','Verifikasi','Transaksi',''],users.map(u=>{const orders=state.orders.filter(o=>o.userId===u.id);return row([`<div class="ad-tech-card"><span class="ad-avatar">${E(u.name.slice(0,1))}</span><div><strong>${E(u.name)}</strong><small>${E(u.id)}</small></div></div>`,`${E(maskEmail(u.email))}<small>${E(maskPhone(u.phone))}</small>`,pill(u.active===false?'retired':'account-active'),pill(u.verificationStatus),`${orders.length} pesanan<small>${orders[0]?date(orders[0].createdAt):'Belum bertransaksi'}</small>`,'<div class="ad-row-actions">'+btn('Profil & pesanan','customer',u.id)+(role==='admin'?btn('Edit','customer-edit',u.id)+deleteButton('users',u.id):'')+'</div>'],`${u.id} ${u.name} ${u.email}`,u.verificationStatus);}));setStatuses(users.map(u=>u.verificationStatus));}
function maskEmail(v=''){const [name,host]=String(v).split('@');return host?name.slice(0,2)+'•••@'+host:v;}
function maskPhone(v=''){return v?v.slice(0,4)+'••••'+v.slice(-3):'—';}
function renderPayments(){headingActions(btn('Laporan keuangan','navigate','reports'));const paid=state.orders.filter(o=>o.paymentStatus==='paid'),pending=state.orders.filter(o=>(o.paymentStatus==='pending'||o.extension?.paymentStatus==='pending')),refunds=state.orders.filter(o=>o.refundStatus&&o.refundStatus!=='processed');content.innerHTML=`<div class="ad-stats">${stat('Penerimaan transaksi',money(paid.reduce((a,o)=>a+paidRevenue(o),0)),'Pembayaran lunas, tanpa deposit','↗')}${stat('Deposit ditahan',money(state.stats.heldDeposits||0),'Dana titipan terpisah','▣')}${stat('Menunggu konfirmasi',pending.length,'Bukti pembayaran perlu ditinjau','◷')}${stat('Proses refund',refunds.length,'Permintaan belum direkonsiliasi','↩')}</div>`+note('Konfirmasi hanya setelah mutasi rekening diperiksa. Pencatatan refund tidak melakukan transfer dana otomatis. Deposit tidak termasuk pendapatan.','orange')+table(['Pesanan / jenis','Pelanggan','Transaksi','Deposit','Pembayaran',''],state.orders.map(o=>row([`<strong>${E(o.id)}</strong><small>${E(label(o.type))}</small>`,E(o.customerName),money(o.subtotal),`${money(o.deposit)}${o.refundStatus?`<small>Refund: ${E(label(o.refundStatus))}</small>`:''}`,pill(o.paymentStatus),`<div class="ad-row-actions">${btn('Rekonsiliasi','payment',o.id)}${Number(o.deposit)>0||o.paymentStatus==='paid'?btn('Refund','refund',o.id):''}</div>`],`${o.id} ${o.customerName}`,o.paymentStatus)));setStatuses(state.orders.map(o=>o.paymentStatus));}
function renderReports(){headingActions(btn('↓ Ekspor CSV','export-report','','','ad-btn-primary'));const orders=selectedOrders(),rental=revenue(orders,'rental'),sale=revenue(orders,'sale'),service=revenue(orders,'service'),deposits=orders.filter(o=>o.paymentStatus==='paid').reduce((a,o)=>a+Number(o.deposit||0),0);content.innerHTML=`<div class="ad-stats">${stat('Pendapatan rental',money(rental),'Subtotal transaksi lunas','↗')}${stat('Penjualan produk',money(sale),'Subtotal transaksi lunas','▣')}${stat('Pendapatan servis',money(service),'Subtotal transaksi lunas','⚒')}${stat('Deposit diterima',money(deposits),'Titipan, bukan pendapatan','◷')}</div>`+note('Angka merupakan pembayaran terkonfirmasi, dikurangi pengembalian dana usaha, pada tanggal pembuatan pesanan dalam periode. Biaya perpanjangan yang belum dibayar tidak dihitung. Bukan laba bersih; biaya operasional belum diperhitungkan. Deposit dipisahkan. Refund ditampilkan pada kolom tersendiri. Tarif lokal belum menerapkan kalkulasi pajak atau ongkir eksternal.')+panel('Tren transaksi',chart(orders),'Berdasarkan transaksi yang tercatat')+table(['Tanggal','Pesanan','Layanan','Subtotal','Deposit','Pembayaran','Refund'],orders.map(o=>row([date(o.createdAt),E(o.id),E(label(o.type)),money(o.subtotal),money(o.deposit),pill(o.paymentStatus),E(label(o.refundStatus))])));}
function renderPromos(){headingActions(btn('+ Buat promo','promo','','','ad-btn-primary'));content.innerHTML=note('Promo hanya berlaku pada jenis layanan dan periode yang ditentukan. Publikasi diperiksa dari status aktif dan tanggal kampanye.')+table(['Kampanye','Kode','Layanan','Diskon','Periode','Publikasi',''],state.promos.map(p=>row([`<strong>${E(p.title)}</strong>`,`<strong>${E(p.code)}</strong>`,E(p.appliesTo==='rental'?'Rental':p.appliesTo==='sale'?'Belanja':'Semua Layanan'),p.kind==='fixed'?money(p.discount):`${Number(p.discount)}%`,`${shortDate(p.startsAt)} – ${shortDate(p.endsAt)}`,pill(p.active?'active':'retired'),'<div class="ad-row-actions">'+btn('Edit','promo',p.id)+deleteButton('promos',p.id)+'</div>'],`${p.title} ${p.code}`,p.active?'active':'retired')));setStatuses(['active','retired']);}
function renderSupport(){headingActions('');content.innerHTML=note('Balasan disimpan pada tiket pelanggan. Jangan menuliskan data identitas sensitif di percakapan bantuan.')+table(['Tiket / subjek','Pelanggan','Pesanan terkait','Dibuat','Status',''],state.support.map(t=>row([`<strong>${E(t.subject)}</strong><small>${E(t.id)}</small>`,E(t.customerName||state.users.find(u=>u.id===t.userId)?.name||t.userId),E(t.orderId||'—'),date(t.createdAt),pill(t.status),btn('Percakapan','support',t.id)],`${t.id} ${t.subject} ${t.message}`,t.status)));setStatuses(state.support.map(t=>t.status));}
function renderTeam(){headingActions(btn('+ Tambah anggota tim','team','','','ad-btn-primary'));const staff=state.users.filter(u=>u.role!=='customer');content.innerHTML=note('Akun staf dipisahkan melalui peran. Administrator terakhir dan hak akses akun sendiri dilindungi oleh server. Pencabutan akses menghentikan kemampuan operasional akun.')+table(['Anggota tim','Email','Peran','Status',''],staff.map(u=>row([`<div class="ad-tech-card"><span class="ad-avatar">${E(u.name.slice(0,1))}</span><strong>${E(u.name)}</strong></div>`,E(u.email),E(label(u.role)),pill(u.active===false?'retired':'active'),'<div class="ad-row-actions">'+btn('Kelola akses','team',u.id)+deleteButton('users',u.id)+'</div>'],`${u.name} ${u.email} ${u.role}`,u.active===false?'retired':'active')))+panel('Ringkasan hak akses',`<div class="ad-panel-body ad-metric-list"><div>Rental<strong>Katalog, unit, booking, serah terima</strong></div><div>Penjualan<strong>Produk, stok, pesanan jual</strong></div><div>Teknisi<strong>Diagnosis, pekerjaan, quality check</strong></div><div>Verifikator<strong>Dokumen dan keputusan identitas</strong></div><div>Keuangan<strong>Pembayaran, deposit, refund, laporan</strong></div><div>Administrator<strong>Seluruh area dan pengaturan akses</strong></div></div>`);setStatuses(['active','retired']);}
function renderSettings(){headingActions('');const s=state.settings;content.innerHTML=`<div class="ad-settings-layout"><div class="ad-panel"><form id="ad-settings-form" class="ad-form"><div class="ad-form-error" hidden></div><section class="ad-settings-section"><h2>Identitas toko</h2><div class="ad-form-grid">${field('shopName','Nama usaha',s.shopName,'text',{required:true})}${field('tagline','Tagline',s.tagline)}${field('phone','Nomor telepon',s.phone,'tel',{required:true})}${field('email','Email',s.email,'email',{required:true})}${field('address','Alamat & lokasi pickup',s.address,'textarea',{full:true,required:true})}</div></section><section class="ad-settings-section"><h2>Operasional & rental</h2><div class="ad-form-grid">${field('hours','Jam operasional',s.hours,'text',{required:true})}${field('pickupHours','Jam pengambilan',s.pickupHours,'text',{required:true})}${field('rentalBufferDays','Buffer setelah pengembalian (hari)',s.rentalBufferDays??1,'number',{min:0,max:30,required:true,hint:'Unit tetap diblok selama buffer untuk pemeriksaan.'})}${field('privacyRetentionDays','Retensi dokumen (hari)',s.privacyRetentionDays??90,'number',{min:1,max:3650,required:true})}</div></section><section class="ad-settings-section"><h2>Pembayaran manual</h2><div class="ad-form-grid">${field('bankName','Nama bank',s.bankName,'text',{required:true})}${field('bankAccount','Nomor rekening',s.bankAccount,'text',{required:true})}${field('bankHolder','Atas nama',s.bankHolder,'text',{full:true,required:true})}</div></section><div class="ad-form-actions"><button class="ad-btn ad-btn-primary" type="submit">Simpan pengaturan</button></div></form></div><aside>${panel('Kebijakan operasional',`<div class="ad-panel-body">${note('Durasi rental dihitung per hari kalender secara inklusif. Tanggal awal dan akhir dihitung sebagai hari sewa.')}<p class="ad-muted">Harga, deposit, dan kelengkapan ditetapkan per produk. Ubah melalui katalog rental.</p><p class="ad-muted">Verifikasi identitas dilakukan internal. Pembayaran dan refund membutuhkan rekonsiliasi petugas.</p><a class="ad-btn ad-btn-small" href="?page=policies" target="_blank" rel="noopener">Pratinjau kebijakan ↗</a></div>`)}${panel('Lingkungan aplikasi',`<div class="ad-panel-body">${pill(s.demoMode?'pending':'active')}<p class="ad-muted">${s.demoMode?'Data dan akun contoh lokal aktif. Status verifikasi contoh tidak mewakili verifikasi pemerintah.':'Lingkungan operasional tanpa dokumen contoh.'}</p></div>`)}</aside></div>`;$('#ad-settings-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,b=$('button[type=submit]',f),err=$('.ad-form-error',f),values=Object.fromEntries(new FormData(f));values.rentalBufferDays=Number(values.rentalBufferDays);values.privacyRetentionDays=Number(values.privacyRetentionDays);b.disabled=true;try{await api('admin.settings.save',{...s,...values});toast('Pengaturan toko disimpan.');await reload();}catch(error){err.textContent=error.message;err.hidden=false;}finally{b.disabled=false;}});}
function auditTimeline(logs){return logs.length?`<div class="ad-panel-body"><ol class="ad-timeline">${logs.map(a=>`<li><strong>${E(a.action)}</strong> · ${E(a.entity||'')}<small>${E(a.actor||'Sistem')} · ${date(a.createdAt)}${a.note?' · '+E(a.note):''}</small></li>`).join('')}</ol></div>`:empty('Belum ada aktivitas','Tindakan penting akan tersimpan otomatis.');}
function renderAudit(){headingActions(btn('Ekspor log','export-audit'));content.innerHTML=note('Log bersifat baca saja dari workspace. Akses dokumen, perubahan transaksi, pengaturan, dan hak akses tercatat sesuai tindakan server.')+table(['Waktu','Petugas','Tindakan','Objek','Catatan'],state.audit.map(a=>row([date(a.createdAt),E(a.actor||'Sistem'),`<strong>${E(a.action)}</strong>`,E(a.entity||'—'),E(a.note||'—')],`${a.actor} ${a.action} ${a.entity} ${a.note}`,a.action)))+panel('Insiden & pemulihan lokal',`<div class="ad-panel-body">${note('Saat menemukan akses mencurigakan, cabut akses staf terkait melalui Tim & akses, simpan hasil ekspor audit, dan catat tindak lanjut dalam tiket bantuan.')}<p class="ad-muted">Backup database dan dokumen harus dilakukan pada penyimpanan server oleh pengelola lingkungan. Workspace tidak mengklaim adanya backup otomatis atau pengiriman laporan eksternal.</p><div class="ad-detail-actions">${btn('Tinjau akses tim','navigate','team')}${btn('Buka tiket bantuan','navigate','support')}</div></div>`);setStatuses(state.audit.map(a=>a.action));}

const mediaOptions=[['camera.jpg','camera.jpg — Kamera'],['lens.jpg','lens.jpg — Lensa'],['gimbal.jpg','gimbal.jpg — Gimbal / Lampu'],['switcher.jpg','switcher.jpg — Switcher'],['microphone.jpg','microphone.jpg — Audio / Mic'],['tent.jpg','tent.jpg — Tenda'],['backpack.jpg','backpack.jpg — Carrier / Sleeping'],['battery.jpg','battery.jpg — Baterai'],['memory.jpg','memory.jpg — Kartu Memori']];
const transitionMatrix={
  rental:{pending_payment:['confirmed','cancelled'],confirmed:['preparing','cancelled'],preparing:['ready'],ready:['active'],active:['returned','disputed'],returned:['inspection'],inspection:['completed','disputed'],disputed:['inspection']},
  sale:{pending_payment:['confirmed','cancelled'],confirmed:['processing','cancelled'],processing:['packed'],packed:['shipped','ready'],shipped:['delivered'],ready:['delivered'],delivered:['completed','returned'],completed:['returned']},
  service:{submitted:['scheduled','received','cancelled'],scheduled:['received','cancelled'],received:['diagnosing'],diagnosing:['awaiting_approval','cancelled'],approved:['repairing'],repairing:['testing'],testing:['ready','repairing'],ready:['completed'],rejected:['ready','cancelled']}
};

function csvCell(value) {
  const text=String(value??'');
  // Spreadsheet programs interpret quoted cells as formulas too.
  return /^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(text) ? "'"+text : text;
}
function downloadCsv(filename,headers,rows){
  const csv=[headers,...rows].map(r=>r.map(v=>`"${csvCell(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
  toast(`File ${filename} berhasil diunduh.`);
}

function openCategoryForm(id){
 const c=state.categories.find(x=>x.id===id)||{id:'',name:'',parentId:'kamera',active:true};
 const primary=['kamera','livestreaming','camping','service','produk'].includes(c.id);
 form(c.id?'Edit kategori — '+c.name:'Tambah subkategori',
 field('id','ID kategori',c.id,'text',{required:true,readonly:!!c.id,placeholder:'contoh: lensa-prime'})+
 field('name','Nama kategori',c.name,'text',{required:true})+
 (primary?'':field('parentId','Kategori utama',c.parentId||'kamera','select',{options:categoryOptions().filter(([id])=>['kamera','livestreaming','camping','service','produk'].includes(id)),required:true}))+
 (primary?'':field('active','Status publikasi',c.active===false?'false':'true','select',{options:[['true','Aktif'],['false','Nonaktif']]}))+
 field('description','Deskripsi',c.description||'','textarea',{full:true}),async v=>{
  await api('admin.category.save',{id:c.id||v.id,create:!c.id,name:v.name,parentId:primary?'':v.parentId,description:v.description,active:primary||v.active==='true'});
  dialog.close();toast('Kategori berhasil disimpan.');await reload();
 },{intro:note(primary?'Kategori utama dapat diganti nama dan deskripsinya. Identitas lima pilar tetap dipertahankan.':'Subkategori muncul pada filter toko di bawah kategori utama yang dipilih.')});
}
function openProductForm(idOrKind,isNew=false){
  const kind=isNew?(idOrKind||'rental'):(products.find(x=>x.id===idOrKind)?.kind||'rental');
  const p=isNew?{id:'',name:'',kind,category:kind==='sale'?'produk':kind==='service'?'service':'kamera',brand:'',price:150000,deposit:kind==='rental'?500000:0,stock:kind==='sale'?10:0,image:'camera.jpg',description:'',condition:'Baik — diperiksa sebelum serah terima',contents:['Unit utama','Kelengkapan standar'],active:true}:(products.find(x=>x.id===idOrKind)||{});
  const catOptions=categoryOptions(kind,p.category);
  const rates=p.rentalRates||{};
  const rateFields=kind==='rental'?`
<div class="ad-field full" style="margin-top:8px;border:1.5px solid #e2e8f0;border-radius:9px;padding:12px;background:#f8fafc;">
  <strong style="display:block;margin-bottom:3px;font-size:12.5px;color:#0f172a">Durasi Sewa yang Tersedia & Tarif Khusus</strong>
  <small style="display:block;margin-bottom:10px;color:#64748b;font-size:11px">Centang durasi yang disediakan untuk disewa pelanggan. Jika dicentang, tentukan tarifnya (atau biarkan default).</small>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px">
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_6h_enabled" ${rates['6h']?(rates['6h'].enabled?'checked':''):'checked'}>
        <span>6 Jam</span>
      </label>
      <input type="number" name="rate_6h_price" value="${rates['6h']?.price||Math.round((p.price||150000)*0.5)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif 6 Jam (IDR)">
    </div>
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_12h_enabled" ${rates['12h']?(rates['12h'].enabled?'checked':''):'checked'}>
        <span>12 Jam</span>
      </label>
      <input type="number" name="rate_12h_price" value="${rates['12h']?.price||Math.round((p.price||150000)*0.7)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif 12 Jam (IDR)">
    </div>
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_18h_enabled" ${rates['18h']?(rates['18h'].enabled?'checked':''):'checked'}>
        <span>18 Jam</span>
      </label>
      <input type="number" name="rate_18h_price" value="${rates['18h']?.price||Math.round((p.price||150000)*0.85)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif 18 Jam (IDR)">
    </div>
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_24h_enabled" ${rates['24h']?(rates['24h'].enabled?'checked':''):'checked'}>
        <span>24 Jam (1 Hari)</span>
      </label>
      <input type="number" name="rate_24h_price" value="${rates['24h']?.price||(p.price||150000)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif 1 Hari (IDR)">
    </div>
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_2d_enabled" ${rates['2d']?(rates['2d'].enabled?'checked':''):'checked'}>
        <span>2 Hari (48 Jam)</span>
      </label>
      <input type="number" name="rate_2d_price" value="${rates['2d']?.price||((p.price||150000)*2)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif 2 Hari (IDR)">
    </div>
    <div style="background:#fff;padding:8px 10px;border-radius:7px;border:1px solid #cbd5e1">
      <label style="display:flex;align-items:center;gap:6px;font-weight:700;font-size:11.5px;cursor:pointer">
        <input type="checkbox" name="rate_custom_enabled" ${rates['custom']?(rates['custom'].enabled?'checked':''):'checked'}>
        <span>Seterusnya (&gt;2 Hari)</span>
      </label>
      <input type="number" name="rate_custom_price" value="${rates['custom']?.price||(p.price||150000)}" style="width:100%;margin-top:5px;padding:4px 8px;font-size:11px;border:1px solid #cbd5e1;border-radius:4px" placeholder="Tarif per hari (IDR)">
    </div>
  </div>
</div>`:'';
  form(p.id?`Edit ${p.name}`:`Tambah produk ${label(kind)}`,
    field('name','Nama perlengkapan',p.name,'text',{required:true})+
    field('brand','Merek',p.brand||'GearKita','text',{required:true})+
    field('category','Kategori',p.category,'select',{options:catOptions,required:true})+
    field('image','Gambar lokal',p.image||'camera.jpg','select',{options:catalogMediaOptions(p.image),required:true})+
    field('price',kind==='rental'?'Tarif sewa / hari (IDR)':kind==='service'?'Biaya awal / diagnosis (IDR)':'Harga jual (IDR)',p.price??100000,'number',{min:0,required:true})+
    (kind==='service'?'':kind==='rental'?field('deposit','Deposit titipan (IDR)',p.deposit??0,'number',{min:0,required:true}):(!p.id?field('stock','Stok awal',p.stock??1,'number',{min:0,required:true}):field('stockNote','Stok saat ini',`${p.stock} pcs (ubah melalui Inventaris penjualan)`,'text',{hint:'Stok produk yang sudah dibuat disesuaikan melalui menu Inventaris penjualan.'})))+
    field('condition','Catatan kondisi',p.condition||'Baik','text',{required:true})+
    field('active','Publikasi katalog',p.active===false?'false':'true','select',{options:[['true','Aktif di katalog'],['false','Disembunyikan']]})+
    rateFields+
    field('contents','Kelengkapan (pisahkan dengan koma)',(p.contents||[]).join(', '),'text',{full:true,required:true})+
    field('description','Deskripsi produk',p.description||'','textarea',{full:true,required:true}),
    async v=>{
      const contents=String(v.contents||'').split(',').map(s=>s.trim()).filter(Boolean);
      let rentalRates=undefined;
      if(kind==='rental'){
        rentalRates={
          '6h':{enabled:v.rate_6h_enabled==='on'||v.rate_6h_enabled===true,price:Number(v.rate_6h_price||0)},
          '12h':{enabled:v.rate_12h_enabled==='on'||v.rate_12h_enabled===true,price:Number(v.rate_12h_price||0)},
          '18h':{enabled:v.rate_18h_enabled==='on'||v.rate_18h_enabled===true,price:Number(v.rate_18h_price||0)},
          '24h':{enabled:v.rate_24h_enabled==='on'||v.rate_24h_enabled===true,price:Number(v.rate_24h_price||0)},
          '2d':{enabled:v.rate_2d_enabled==='on'||v.rate_2d_enabled===true,price:Number(v.rate_2d_price||0)},
          'custom':{enabled:v.rate_custom_enabled==='on'||v.rate_custom_enabled===true,price:Number(v.rate_custom_price||0)},
        };
        if(!Object.values(rentalRates).some(r=>r.enabled)) throw new Error('Aktifkan minimal satu pilihan durasi sewa.');
      }
      const payload={
        ...(p.id?{id:p.id}:{}),
        name:v.name,
        kind:p.kind||kind,
        category:v.category,
        brand:v.brand,
        price:Number(v.price),
        deposit:kind==='rental'?Number(v.deposit||0):0,
        stock:kind==='sale'?(p.id?Number(p.stock||0):Number(v.stock||0)):0,
        image:v.image,
        description:v.description,
        condition:v.condition,
        contents:contents.length?contents:['Unit utama'],
        specs:p.specs||{'Kategori':v.category},
        features:p.features||['Diperiksa tim GearKita'],
        active:v.active==='true',
        ...(rentalRates?{rentalRates}:{})
      };
      await api('admin.product.save',payload);
      dialog.close();toast('Produk berhasil disimpan.');await reload();
    }
  );
}

function openUnitForm(id){
  const rentalProducts=products.filter(p=>p.kind==='rental'&&!p.isPackage);
  const u=state.units.find(x=>x.id===id)||{id:'',productId:rentalProducts[0]?.id||'',serial:'',status:'available',condition:'Baik — siap disewakan'};
  form(u.id?`Detail unit ${u.serial}`:'Tambah unit fisik',
    field('productId','Produk rental',u.productId,'select',{options:rentalProducts.map(p=>[p.id,p.name]),required:true})+
    field('serial','Nomor seri / kode aset',u.serial,'text',{required:true,placeholder:'SONY-A7IV-004'})+
    field('status','Status unit',u.status,'select',{options:[['available','Siap sewa'],['maintenance','Perawatan (blokir kalender)'],['retired','Tidak aktif']],required:true})+
    field('condition','Kondisi fisik & catatan QC',u.condition,'text',{required:true}),
    async v=>{
      await api('admin.unit.save',{...(u.id?{id:u.id}:{}),productId:u.id?u.productId:v.productId,serial:v.serial,status:v.status,condition:v.condition});
      dialog.close();toast('Data unit fisik berhasil disimpan.');await reload();
    },
    {intro:note('Unit yang memiliki reservasi aktif tidak dapat diubah ke status Perawatan atau Tidak aktif sebelum reservasi selesai.')}
  );
}

function openPackageForm(id){
  const rentalUnits=products.filter(p=>p.kind==='rental'&&!p.isPackage&&p.active);
  const p=(state.packages.find(x=>x.id===id)||products.find(x=>x.id===id&&x.isPackage))||{id:'',name:'',category:'kamera',price:350000,deposit:1000000,image:'camera.jpg',description:'Paket lengkap siap produksi.',condition:'Baik',contents:['Unit utama','Aksesori'],components:rentalUnits.slice(0,2).map(x=>({productId:x.id,quantity:1})),active:true};
  const compStr=(p.components||[]).map(c=>`${c.productId}:${c.quantity}`).join(', ');
  const availableHint='ID produk rental satuan: '+rentalUnits.map(x=>`${x.id} (${x.name})`).join(', ');
  form(p.id?`Edit paket — ${p.name}`:'Tambah paket rental',
    field('name','Nama paket',p.name,'text',{required:true})+
    field('category','Kategori',p.category,'select',{options:categoryOptions('rental',p.category),required:true})+
    field('price','Tarif paket / hari (IDR)',p.price,'number',{min:0,required:true})+
    field('deposit','Deposit paket (IDR)',p.deposit,'number',{min:0,required:true})+
    field('image','Gambar paket',p.image||'camera.jpg','select',{options:catalogMediaOptions(p.image),required:true})+
    field('active','Status publikasi',p.active===false?'false':'true','select',{options:[['true','Aktif'],['false','Nonaktif']]})+
    field('components','Komponen (format id:jumlah, pisahkan koma)',compStr,'text',{full:true,required:true,hint:availableHint})+
    field('contents','Isi paket yang tampil ke pelanggan (pisahkan koma)',(p.contents||[]).join(', '),'text',{full:true,required:true})+
    field('condition','Kondisi paket',p.condition||'Baik','text',{full:true,required:true})+
    field('description','Deskripsi paket',p.description||'','textarea',{full:true,required:true}),
    async v=>{
      const components=String(v.components||'').split(',').map(s=>s.trim()).filter(Boolean).map(pair=>{
        const [productId,q]=pair.split(':').map(x=>x.trim());
        return {productId,quantity:Math.max(1,Number(q||1))};
      });
      const contents=String(v.contents||'').split(',').map(s=>s.trim()).filter(Boolean);
      await api('admin.package.save',{
        ...(p.id?{id:p.id}:{}),
        name:v.name,
        category:v.category,
        brand:state.settings?.shopName||'Nosandjayo',
        price:Number(v.price),
        deposit:Number(v.deposit),
        image:v.image,
        description:v.description,
        condition:v.condition,
        contents:contents.length?contents:['Paket rental'],
        components,
        active:v.active==='true'
      });
      dialog.close();toast('Paket rental berhasil disimpan.');await reload();
    }
  );
}

function openStockForm(productId){
  const p=products.find(x=>x.id===productId);
  if(!p)return;
  form(`Penyesuaian stok — ${p.name}`,
    field('type','Jenis perubahan','in','select',{options:[['in','Penerimaan barang masuk (+)'],['out','Pengurangan / barang rusak (-)'],['adjustment','Koreksi stok']],required:true})+
    field('quantity','Jumlah unit',1,'number',{min:1,max:10000,required:true})+
    field('reason','Alasan pencatatan stok','','textarea',{full:true,required:true,placeholder:'Contoh: Penerimaan batch supplier / koreksi stok opname'}),
    async v=>{
      await api('admin.stock.adjust',{productId:p.id,type:v.type,quantity:Number(v.quantity),reason:v.reason});
      dialog.close();toast('Stok produk berhasil diperbarui.');await reload();
    },
    {intro:note(`Stok saat ini: ${Number(p.stock||0)} pcs. Setiap perubahan stok dicatat pada riwayat pergerakan stok dan audit.`)}
  );
}

function openAssignForm(orderId){
  const o=state.orders.find(x=>x.id===orderId);
  if(!o)return;
  const techs=state.users.filter(u=>['technician','admin'].includes(u.role)&&u.active!==false);
  form(`Penugasan teknisi — ${o.id}`,
    field('technicianId','Teknisi penanggung jawab',o.service?.technicianId||techs[0]?.id||'','select',{options:techs.map(t=>[t.id,`${t.name} (${label(t.role)})`]),required:true})+
    field('appointment','Jadwal pemeriksaan / pengerjaan',o.service?.appointment||today(),'date',{min:today(),required:true})+
    field('note','Catatan penugasan','','textarea',{full:true,placeholder:'Instruksi pemeriksaan untuk teknisi'}),
    async v=>{
      await api('admin.service.assign',{orderId:o.id,technicianId:v.technicianId,appointment:v.appointment,note:v.note});
      dialog.close();toast('Penugasan teknisi berhasil disimpan.');await reload();
    }
  );
}

function openQuoteForm(orderId){
  const o=state.orders.find(x=>x.id===orderId);
  if(!o)return;
  form(`Diagnosis & estimasi servis — ${o.id}`,
    field('estimate','Estimasi biaya perbaikan (IDR)',o.service?.estimate||150000,'number',{min:0,required:true,full:true})+
    field('diagnosis','Temuan diagnosis & rincian tindakan',o.service?.diagnosis||'','textarea',{full:true,required:true,rows:4,placeholder:'Jelaskan kerusakan, suku cadang, dan estimasi waktu pengerjaan'}),
    async v=>{
      await api('admin.service.quote',{orderId:o.id,diagnosis:v.diagnosis,estimate:Number(v.estimate)});
      dialog.close();toast('Estimasi servis berhasil dikirim ke pelanggan.');await reload();
    },
    {intro:note('Mengirim estimasi baru akan mengubah status tiket menjadi Menunggu Persetujuan Pelanggan. Perbaikan tidak dapat dimulai sebelum pelanggan menyetujui estimasi versi terbaru.')}
  );
}

function openVerificationModal(caseId){
  const v=state.verifications.find(x=>x.id===caseId);
  if(!v)return;
  const u=state.users.find(x=>x.id===v.userId)||{};
  const canReview=v.status==='pending'&&['admin','verifier'].includes(role);
  const ktpUrl=v.hasKtp&&v.ktpUploadId?`api/index.php?action=document&id=${encodeURIComponent(v.ktpUploadId)}`:'';
  const selfieUrl=v.hasSelfie&&v.selfieUploadId?`api/index.php?action=document&id=${encodeURIComponent(v.selfieUploadId)}`:'';
  const missingDocHtml=`<div class="ad-muted" style="padding:18px;border:1px dashed var(--ad-border);border-radius:8px;margin-bottom:8px;font-size:12px">${v.demoDocuments?'Pengajuan mode demo lokal tanpa berkas unggahan nyata.':'Dokumen belum diunggah oleh pelanggan.'}</div>`;

  modal(`Review Identitas Pelanggan — ${v.name}`,`
    ${v.demoDocuments?`<div class="ad-demo-note">Pengajuan ini ditandai sebagai <strong>dokumen contoh lokal (mode demo)</strong> untuk pengujian alur verifikasi internal.</div>`:''}
    <div style="display:flex;align-items:center;gap:14px;padding:14px 16px;background:#f8fafc;border:1px solid var(--ad-border);border-radius:12px;margin-bottom:14px">
      ${selfieUrl?`<img src="${selfieUrl}" alt="${E(v.name)}" style="width:54px;height:54px;border-radius:12px;object-fit:cover;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.1)">`:`<span class="ad-avatar" style="width:54px;height:54px;border-radius:12px;font-size:20px">${E(String(v.name||'P').slice(0,1).toUpperCase())}</span>`}
      <div style="flex:1">
        <strong style="font-size:16px;display:block">${E(v.name)}</strong>
        <small style="color:var(--ad-muted)">ID Akun: <strong>${E(v.userId||'—')}</strong> · Kasus: ${E(v.id)}</small>
      </div>
      <div>${pill(v.status)}</div>
    </div>

    <dl class="ad-detail-grid" style="margin-bottom:14px">
      <div><dt>Daftar / Pengajuan</dt><dd><strong>${date(v.submittedAt)}</strong></dd></div>
      <div><dt>No. HP</dt><dd><strong>${E(v.phone||u.phone||'—')}</strong></dd></div>
      <div><dt>Email</dt><dd>${E(v.email||u.email||'—')}</dd></div>
      <div><dt>NIK (Disamarkan)</dt><dd><strong>${E(v.nikMasked||'•••• •••• ••••')}</strong></dd></div>
    </dl>

    <div style="display:flex;gap:8px;margin-bottom:12px" id="ad-kyc-tabs">
      <button type="button" class="ad-btn ad-btn-primary" data-kyc-tab="docs">KTP & Foto Diri</button>
      <button type="button" class="ad-btn" data-kyc-tab="ktp">KTP</button>
      <button type="button" class="ad-btn" data-kyc-tab="selfie">Foto Diri</button>
      <button type="button" class="ad-btn" data-kyc-tab="sosmed">Sosmed</button>
    </div>

    <div id="ad-kyc-tab-docs" class="ad-document-grid">
      <div class="ad-document" data-doc-card="ktp">
        <header>Foto KTP (Kartu Tanda Penduduk)</header>
        ${ktpUrl?`<img src="${ktpUrl}" alt="Dokumen KTP pelanggan" style="max-height:170px;object-fit:cover;border-radius:8px;margin-bottom:8px"><p><a href="${ktpUrl}" target="_blank" rel="noopener">Perbesar dokumen KTP ↗</a></p>`:missingDocHtml}
      </div>
      <div class="ad-document" data-doc-card="selfie">
        <header>Foto Diri (Selfie)</header>
        ${selfieUrl?`<img src="${selfieUrl}" alt="Foto diri pelanggan" style="max-height:170px;object-fit:cover;border-radius:8px;margin-bottom:8px"><p><a href="${selfieUrl}" target="_blank" rel="noopener">Perbesar foto diri ↗</a></p>`:missingDocHtml}
      </div>
    </div>

    <div id="ad-kyc-tab-sosmed" hidden style="padding:14px;background:#f8fafc;border:1px solid var(--ad-border);border-radius:12px;margin-bottom:14px">
      <strong style="display:block;margin-bottom:8px;font-size:13px">Akun Media Sosial Terhubung</strong>
      <div class="ad-order-lines">
        <div class="ad-order-line"><span>Instagram</span><strong>${E(v.instagram||v.socialHandle||'Belum diisi')}</strong></div>
        <div class="ad-order-line"><span>Facebook</span><strong>${E(v.facebook||'Belum diisi')}</strong></div>
        <div class="ad-order-line"><span>Google</span><strong>${E(v.googleEmail||v.email||'Belum diisi')}</strong></div>
        <div class="ad-order-line"><span>Alamat Domisili KTP</span><span>${E(v.address||u.address||'Belum diisi')}</span></div>
      </div>
    </div>

    ${canReview?`
      <form class="ad-form" id="ad-kyc-review-form" style="padding:16px 0 0;border-top:1px solid var(--ad-border)">
        <div class="ad-form-error" role="alert" hidden></div>
        <div class="ad-chips">
          <button type="button" class="ad-chip" data-reason-preset="Dokumen jelas dan informasi profil konsisten untuk transaksi GearKita.">✓ Dokumen jelas & konsisten</button>
          <button type="button" class="ad-chip" data-reason-preset="Foto KTP kurang jelas/buram. Mohon unggah ulang di tempat terang.">! Foto KTP buram</button>
          <button type="button" class="ad-chip" data-reason-preset="Nama pada formulir belum sesuai dengan yang tertera pada KTP.">! Nama belum sesuai</button>
        </div>
        <div class="ad-form-grid">
          ${field('decision','Status / Keputusan Verifikasi','approve','select',{options:[['approve','Setujui — Akun Terverifikasi'],['revision','Minta Perbaikan Dokumen'],['reject','Tolak Pengajuan']],required:true,full:true})}
          ${field('reason','Catatan Admin (wajib, dikirim ke pelanggan dan dicatat di audit)','Dokumen jelas dan informasi profil konsisten untuk transaksi GearKita.','textarea',{required:true,full:true,rows:2,placeholder:'Tulis catatan verifikasi (jika diperlukan)...'})}
        </div>
        <div class="ad-form-actions" style="justify-content:space-between;flex-wrap:wrap;gap:8px">
          <div style="display:flex;gap:8px">
            <button type="button" class="ad-btn" style="background:#16a34a;border-color:#16a34a;color:#fff" data-quick-kyc="approve">✓ Setujui</button>
            <button type="button" class="ad-btn" style="background:#fff7ed;border-color:#fdba74;color:#c2410c" data-quick-kyc="revision">↻ Minta Perbaikan</button>
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" class="ad-btn" data-close-dialog>Tutup</button>
            <button type="submit" class="ad-btn ad-btn-primary">Simpan Keputusan</button>
          </div>
        </div>
      </form>
    `:`<div class="ad-form-actions"><button type="button" class="ad-btn" data-close-dialog>Tutup</button></div>`}
  `);

  $$('[data-kyc-tab]',dialog).forEach(tabBtn=>{
    tabBtn.addEventListener('click',()=>{
      const tab=tabBtn.dataset.kycTab;
      $$('[data-kyc-tab]',dialog).forEach(b=>b.classList.toggle('ad-btn-primary',b===tabBtn));
      const docsGrid=$('#ad-kyc-tab-docs',dialog);
      const sosmedBox=$('#ad-kyc-tab-sosmed',dialog);
      if(tab==='sosmed'){
        if(docsGrid)docsGrid.hidden=true;
        if(sosmedBox)sosmedBox.hidden=false;
      }else{
        if(docsGrid)docsGrid.hidden=false;
        if(sosmedBox)sosmedBox.hidden=true;
        $$('[data-doc-card]',dialog).forEach(c=>{
          c.hidden=(tab==='ktp'&&c.dataset.docCard!=='ktp')||(tab==='selfie'&&c.dataset.docCard!=='selfie');
        });
      }
    });
  });

  $$('[data-reason-preset]',dialog).forEach(chip=>{
    chip.addEventListener('click',()=>{
      const ta=$('textarea[name="reason"]',dialog);
      if(ta)ta.value=chip.dataset.reasonPreset;
    });
  });

  const kycForm=$('#ad-kyc-review-form',dialog);
  if(kycForm){
    $$('[data-quick-kyc]',kycForm).forEach(qBtn=>{
      qBtn.addEventListener('click',()=>{
        const dec=qBtn.dataset.quickKyc;
        const sel=$('select[name="decision"]',kycForm);
        const ta=$('textarea[name="reason"]',kycForm);
        if(sel)sel.value=dec;
        if(ta&&!ta.value.trim()){
          ta.value=dec==='approve'
            ?'Dokumen KTP, foto diri, dan media sosial sesuai. Akun disetujui.'
            :'Mohon perbaiki dan unggah ulang foto dokumen KTP/Selfie yang lebih jelas.';
        }
        kycForm.requestSubmit();
      });
    });

    kycForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('.ad-form-error',kycForm),btnEl=$('button[type="submit"]',kycForm);
      err.hidden=true;btnEl.disabled=true;
      try{
        const fd=Object.fromEntries(new FormData(kycForm));
        await api('admin.verification.review',{userId:v.userId,decision:fd.decision,reason:fd.reason});
        dialog.close();toast('Keputusan verifikasi berhasil disimpan.');await reload();
      }catch(error){
        err.textContent=error.message;err.hidden=false;btnEl.disabled=false;
      }
    });
  }
}

function openCustomerModal(userId){
  const u=state.users.find(x=>x.id===userId);
  if(!u)return;
  const userOrders=state.orders.filter(o=>o.userId===u.id);
  modal(`Profil Operasional — ${u.name}`,`
    ${note('Data sensitif (NIK penuh dan foto dokumen asli) tidak ditampilkan pada tampilan operasional pelanggan.')}
    <dl class="ad-detail-grid">
      <div><dt>ID Akun</dt><dd><strong>${E(u.id)}</strong></dd></div>
      <div><dt>Status Verifikasi</dt><dd>${pill(u.verificationStatus)}</dd></div>
      <div><dt>Email Kontak</dt><dd>${E(maskEmail(u.email))}</dd></div>
      <div><dt>Telepon</dt><dd>${E(maskPhone(u.phone))}</dd></div>
      <div><dt>Alamat Pengiriman / Domisili</dt><dd>${E(u.address||'Belum diisi')}</dd></div>
      <div><dt>Total Transaksi</dt><dd><strong>${userOrders.length} pesanan</strong></dd></div>
    </dl>
    <h3 style="font-size:13px;margin:16px 0 10px">Riwayat Pesanan Pelanggan</h3>
    ${userOrders.length?`<table class="ad-mini-table"><tbody>${userOrders.map(o=>`<tr><td><strong>${E(o.id)}</strong></td><td>${E(label(o.type))}</td><td>${money(o.total)}</td><td>${pill(o.status)}</td><td>${btn('Buka','order',o.id)}</td></tr>`).join('')}</tbody></table>`:'<p class="ad-muted">Belum ada transaksi tercatat.</p>'}
    <div class="ad-form-actions"><button type="button" class="ad-btn" data-close-dialog>Tutup</button></div>
  `);
}

function openPaymentModal(orderId){
  const o=state.orders.find(x=>x.id===orderId);
  if(!o)return;
  const payments=state.payments.filter(p=>p.orderId===o.id);
  const canConfirm=(o.paymentStatus==='pending'||o.extension?.paymentStatus==='pending')&&['admin','finance'].includes(role);
  modal(`Rekonsiliasi Pembayaran — ${o.id}`,`
    <dl class="ad-detail-grid">
      <div><dt>Pesanan</dt><dd><strong>${E(o.id)}</strong> (${E(label(o.type))})</dd></div>
      <div><dt>Pelanggan</dt><dd>${E(o.customerName)}</dd></div>
      <div><dt>Subtotal Layanan</dt><dd><strong>${money(o.subtotal)}</strong></dd></div>
      <div><dt>Deposit Titipan</dt><dd><strong>${money(o.deposit)}</strong> (${E(label(o.depositStatus||'none'))})</dd></div>
      <div><dt>Total Tagihan</dt><dd><strong>${money(o.total)}</strong></dd></div>
      <div><dt>Status Pembayaran</dt><dd>${pill(o.paymentStatus)}</dd></div>
    </dl>
    <h3 style="font-size:13px;margin:14px 0 8px">Bukti / Referensi yang Diajukan Pelanggan</h3>
    ${payments.length?payments.map(p=>`
      <div class="ad-order-lines">
        <div class="ad-order-line"><span>Referensi</span><strong>${E(p.reference)}</strong></div><div class="ad-order-line"><span>Status bukti</span><span>${p.status==='superseded'?'Digantikan bukti terbaru':E(label(p.status))}${p.purpose==='extension'?' · Perpanjangan sewa':''}</span></div>
        <div class="ad-order-line"><span>Nominal & Waktu</span><strong>${money(p.amount)} · ${date(p.createdAt)}</strong></div>
        <div class="ad-order-line"><span>Catatan</span><span>${E(p.note||'—')}</span></div>
        ${p.uploadId?`<div class="ad-order-line"><span>Bukti Unggahan</span><a href="api/index.php?action=document&id=${encodeURIComponent(p.uploadId)}" target="_blank" rel="noopener">Lihat bukti pembayaran ↗</a></div>`:''}
      </div>
    `).join(''):note('Pelanggan belum mengirimkan referensi pembayaran untuk pesanan ini.')}
    ${canConfirm?`
      <form class="ad-form" id="ad-payment-confirm-form" style="padding:14px 0 0;border-top:1px solid var(--ad-border)">
        <div class="ad-form-error" role="alert" hidden></div>
        <div class="ad-form-grid">
          ${field('note','Catatan verifikasi mutasi rekening (wajib, tercatat di audit)','Mutasi rekening telah diperiksa dan sesuai tagihan.','textarea',{full:true,required:true,rows:2})}
        </div>
        <div class="ad-form-actions">
          <button type="button" class="ad-btn" data-close-dialog>Batal</button>
          <button type="submit" class="ad-btn ad-btn-primary">Konfirmasi Pembayaran Lunas</button>
        </div>
      </form>
    `:`<div class="ad-form-actions"><button type="button" class="ad-btn" data-close-dialog>Tutup</button></div>`}
  `);

  const payForm=$('#ad-payment-confirm-form',dialog);
  if(payForm){
    payForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('.ad-form-error',payForm),btnEl=$('button[type="submit"]',payForm);
      err.hidden=true;btnEl.disabled=true;
      try{
        const fd=Object.fromEntries(new FormData(payForm));
        await api('admin.order.update',{
          orderId:o.id,
          paymentStatus:'paid',
          ...(o.status==='pending_payment'?{status:'confirmed'}:{}),
          note:fd.note
        });
        dialog.close();toast('Pembayaran berhasil dikonfirmasi sebagai Lunas.');await reload();
      }catch(error){
        err.textContent=error.message;err.hidden=false;btnEl.disabled=false;
      }
    });
  }
}

function openRefundForm(orderId){
  const o=state.orders.find(x=>x.id===orderId);
  if(!o)return;
  const current=o.refundStatus||'none';
  const nextMap={none:[['requested','1. Ajukan Refund (Requested)']],requested:[['approved','2. Setujui Refund (Approved)']],approved:[['processed','3. Tandai Selesai Direkonsiliasi (Processed)']],processed:[]};
  const nextOptions=nextMap[current]||[];
  if(!nextOptions.length){
    modal(`Refund & Deposit — ${o.id}`,`${note('Proses refund untuk pesanan ini sudah selesai direkonsiliasi (Processed).','green')}<div class="ad-form-actions"><button type="button" class="ad-btn" data-close-dialog>Tutup</button></div>`);
    return;
  }
  const defaultAmount=o.refund?.amount||(o.type==='rental'&&o.deposit>0?o.deposit:o.total);
  form(`Rekonsiliasi Refund / Deposit — ${o.id}`,
    field('status','Tahap refund berikutnya',nextOptions[0][0],'select',{options:nextOptions,required:true})+
    field('amount','Nominal refund / pengembalian deposit (IDR)',defaultAmount,'number',{min:1,max:o.total,required:true,hint:current!=='none'?'Nominal harus konsisten dengan pengajuan awal.':''})+
    field('reason','Alasan & catatan rekonsiliasi manual',o.refund?.reason||'Pengembalian deposit setelah inspeksi unit selesai.','textarea',{full:true,required:true}),
    async v=>{
      await api('admin.refund',{orderId:o.id,status:v.status,amount:Number(v.amount),reason:v.reason});
      dialog.close();toast('Status refund berhasil diperbarui.');await reload();
    },
    {intro:note('Urutan rekonsiliasi: Diajukan (requested) → Disetujui (approved) → Diproses (processed). Untuk pengembalian deposit sewa, pesanan harus sudah memasuki tahap Inspeksi atau Selesai.')}
  );
}

function openPromoForm(id){
  const p=state.promos.find(x=>x.id===id)||{id:'',title:'',code:'',kind:'percent',appliesTo:'all',discount:10,startsAt:today(),endsAt:today(),active:true};
  form(p.id?`Edit promo — ${p.code}`:'Buat kampanye promo',
    field('title','Judul promo',p.title,'text',{required:true,placeholder:'Diskon Akhir Pekan Kreator'})+
    field('code','Kode voucher',p.code,'text',{required:true,placeholder:'KREATOR10'})+
    field('appliesTo','Berlaku untuk layanan',p.appliesTo||'all','select',{options:[['all','Semua layanan (Rental & Belanja)'],['rental','Khusus Rental'],['sale','Khusus Belanja Produk']],required:true})+
    field('kind','Jenis potongan',p.kind||'percent','select',{options:[['percent','Persentase (%)'],['fixed','Nominal Tetap (IDR)']],required:true})+
    field('discount','Nilai potongan',p.discount??10,'number',{min:1,required:true,hint:'Untuk jenis Persentase, isi angka 1–100.'})+
    field('startsAt','Tanggal mulai',p.startsAt||today(),'date',{required:true})+
    field('endsAt','Tanggal berakhir',p.endsAt||today(),'date',{required:true})+
    field('active','Status publikasi',p.active===false?'false':'true','select',{options:[['true','Aktif'],['false','Nonaktif']],full:true}),
    async v=>{
      await api('admin.promo.save',{...(p.id?{id:p.id}:{}),title:v.title,code:v.code,appliesTo:v.appliesTo||'all',kind:v.kind,discount:Number(v.discount),startsAt:v.startsAt,endsAt:v.endsAt,active:v.active==='true'});
      dialog.close();toast('Promo berhasil disimpan.');await reload();
    }
  );
}

function openSupportModal(ticketId){
  const t=state.support.find(x=>x.id===ticketId);
  if(!t)return;
  modal(`Tiket Bantuan — ${t.id}`,`
    <dl class="ad-detail-grid">
      <div><dt>Subjek</dt><dd><strong>${E(t.subject)}</strong></dd></div>
      <div><dt>Status</dt><dd>${pill(t.status)}</dd></div>
      <div><dt>Pelanggan</dt><dd>${E(t.customerName||t.userId)}</dd></div>
      <div><dt>Pesanan Terkait</dt><dd>${t.orderId?`<strong>${E(t.orderId)}</strong>`:'—'}</dd></div>
    </dl>
    <div class="ad-reply"><small>${E(t.customerName||'Pelanggan')} · ${date(t.createdAt)}</small><p>${E(t.message)}</p></div>
    ${(t.replies||[]).map(r=>`<div class="ad-reply staff"><small>${E(r.actor)} · ${date(r.createdAt)}</small><p>${E(r.message)}</p></div>`).join('')}
    <form class="ad-form" id="ad-support-reply-form" style="padding:14px 0 0;border-top:1px solid var(--ad-border)">
      <div class="ad-form-error" role="alert" hidden></div>
      <div class="ad-form-grid">
        ${field('status','Status tiket setelah balasan','answered','select',{options:[['answered','Ditanggapi (Answered)'],['in_progress','Sedang Ditangani (In Progress)'],['closed','Ditutup (Closed)']],required:true,full:true})}
        ${field('message','Balasan resmi tim GearKita','','textarea',{required:true,full:true,rows:3,placeholder:'Tulis tanggapan yang jelas untuk pelanggan'})}
      </div>
      <div class="ad-form-actions">
        <button type="button" class="ad-btn" data-close-dialog>Tutup</button>
        <button type="submit" class="ad-btn ad-btn-primary">Kirim balasan</button>
      </div>
    </form>
  `);

  const replyForm=$('#ad-support-reply-form',dialog);
  if(replyForm){
    replyForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('.ad-form-error',replyForm),btnEl=$('button[type="submit"]',replyForm);
      err.hidden=true;btnEl.disabled=true;
      try{
        const fd=Object.fromEntries(new FormData(replyForm));
        await api('admin.support.reply',{ticketId:t.id,status:fd.status,message:fd.message});
        dialog.close();toast('Balasan tiket berhasil dikirim.');await reload();
      }catch(error){
        err.textContent=error.message;err.hidden=false;btnEl.disabled=false;
      }
    });
  }
}

function openTeamForm(userId){openAccountForm(userId,false);}
function openOrderModal(orderId){
  const o=state.orders.find(x=>x.id===orderId);
  if(!o)return;
  const nextStatuses=transitionMatrix[o.type]?.[o.status]||[];
  const statusOptions=[[o.status,`Tetap: ${label(o.status)}`],...nextStatuses.map(s=>[s,`Ubah ke: ${label(s)}`])];
  const checklistStr=typeof o.handoverChecklist==='string'?o.handoverChecklist:Array.isArray(o.handoverChecklist)?o.handoverChecklist.join(', '):'';
  const hasPendingExt=o.type==='rental'&&o.extension?.status==='pending'&&['admin','rental'].includes(role);

  modal(`Detail Operasional Pesanan — ${o.id}`,`
    <dl class="ad-detail-grid">
      <div><dt>Nomor Pesanan</dt><dd><strong>${E(o.id)}</strong> (${E(label(o.type))})</dd></div>
      <div><dt>Pelanggan</dt><dd><strong>${E(o.customerName)}</strong></dd></div>
      <div><dt>Status Operasional</dt><dd>${pill(o.status)}</dd></div>
      <div><dt>Status Pembayaran</dt><dd>${pill(o.paymentStatus)} · <strong>${money(o.total)}</strong></dd></div>
      <div><dt>Penyerahan & Alamat</dt><dd>${E(o.delivery==='delivery'?'Pengiriman':'Ambil di toko')} — ${E(o.address||'Lokasi toko')}</dd></div>
      <div><dt>Waktu Dibuat</dt><dd>${date(o.createdAt)}</dd></div>
      ${o.type==='rental'?`<div><dt>Periode Sewa</dt><dd><strong>${shortDate(o.startDate)} – ${shortDate(o.endDate)}</strong></dd></div><div><dt>Deposit Titipan</dt><dd><strong>${money(o.deposit)}</strong> (${E(label(o.depositStatus||'none'))})</dd></div>`:''}
    </dl>

    ${o.type==='service'?`
      <div class="ad-order-lines">
        <div class="ad-order-line"><span>Perangkat</span><strong>${E(o.service?.device)} — ${E(o.service?.brand||'')} ${E(o.service?.model||'')}</strong></div>
        <div class="ad-order-line"><span>Keluhan</span><span>${E(o.service?.complaint)}</span></div>
        <div class="ad-order-line"><span>Jadwal & Teknisi</span><span>${date(o.service?.appointment)} · ${E(o.service?.technicianName||'Belum ditugaskan')}</span></div>
        <div class="ad-order-line"><span>Diagnosis & Estimasi</span><strong>${money(o.service?.estimate||0)} (${E(label(o.service?.estimateStatus||'none'))} · v${Number(o.service?.estimateVersion||0)})</strong></div>
      </div>
    `:`
      <div class="ad-order-lines">
        ${(o.items||[]).map(i=>`<div class="ad-order-line"><span>${E(i.name)} × ${Number(i.quantity)}${o.type==='rental'?` (${i.package==='6h'?'6 Jam':i.package==='12h'?'12 Jam':i.package==='18h'?'18 Jam':`${Number(i.days||1)} hari`})`:''}</span><strong>${money(Number(i.price)*Number(i.quantity))}</strong></div>`).join('')}
        ${o.discountAmount>0?`<div class="ad-order-line"><span>Potongan promo (${E(o.promoCode||'PROMO')})</span><strong>-${money(o.discountAmount)}</strong></div>`:''}
        <div class="ad-order-total"><span>Total (${o.type==='rental'?`termasuk deposit ${money(o.deposit)}`:'pembelian'})</span><strong>${money(o.total)}</strong></div>
      </div>
    `}

    <div class="ad-detail-actions" style="margin-bottom:16px">
      ${['admin','finance'].includes(role)?btn('Rekonsiliasi Pembayaran','payment',o.id):''}
      ${['admin','finance'].includes(role)&&o.paymentStatus==='paid'?btn('Kelola Refund / Deposit','refund',o.id):''}
      ${o.type==='service'&&['admin','technician'].includes(role)?btn('Kirim / Revisi Estimasi','quote',o.id,'','ad-btn-primary')+btn('Atur Teknisi','assign',o.id):''}
    </div>

    ${hasPendingExt?`
      <form class="ad-form" id="ad-ext-decide-form" style="padding:14px;background:#fff7ed;border:1px solid #fed7aa;border-radius:10px;margin-bottom:18px">
        <h3 style="margin:0 0 8px;font-size:13px">Permintaan Perpanjangan Sewa (Sampai ${E(date(o.extension.endDate))})</h3>
        <div class="ad-form-error" role="alert" hidden></div>
        <div class="ad-form-grid">
          ${field('decision','Keputusan perpanjangan','approve','select',{options:[['approve','Setujui Perpanjangan'],['reject','Tolak Perpanjangan']],required:true})}
          ${field('reason','Catatan keputusan','Kalender unit tersedia dan perpanjangan disetujui.','text',{required:true})}
        </div>
        <div class="ad-form-actions" style="margin-top:12px;padding-top:12px">
          <button type="submit" class="ad-btn ad-btn-primary">Simpan keputusan perpanjangan</button>
        </div>
      </form>
    `:''}

    <form class="ad-form" id="ad-order-update-form" style="padding:16px 0 0;border-top:1px solid var(--ad-border)">
      <h3 style="margin:0 0 12px;font-size:13px">Perbarui Status Operasional & Bukti</h3>
      <div class="ad-form-error" role="alert" hidden></div>
      <div class="ad-form-grid">
        ${field('status','Status operasional',o.status,'select',{options:statusOptions,required:true})}
        ${o.type==='sale'?field('trackingNumber','Nomor resi / kode pickup',o.trackingNumber||'','text',{placeholder:'Isi jika pesanan dikirim / siap diambil'}):''}
        ${o.type==='rental'?field('handoverChecklist','Checklist serah terima & inspeksi kondisi',checklistStr,'text',{full:true,placeholder:'Contoh: Body mulus, baterai 1x, charger 1x, tutup lensa lengkap'}):''}
        ${o.type==='rental'?field('handoverPhoto','Unggah foto bukti kondisi / serah terima (opsional)','','file',{full:true,accept:'image/jpeg,image/png,image/webp'}):''}
        ${field('note','Catatan operasional (wajib saat mengubah status)','','textarea',{full:true,rows:2,placeholder:'Catat hasil pemeriksaan, serah terima, atau perkembangan pesanan'})}
      </div>
      <div class="ad-form-actions">
        <button type="button" class="ad-btn" data-close-dialog>Tutup</button>
        <button type="submit" class="ad-btn ad-btn-primary">Simpan pembaruan pesanan</button>
      </div>
    </form>
  `);

  const extForm=$('#ad-ext-decide-form',dialog);
  if(extForm){
    extForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('.ad-form-error',extForm),btnEl=$('button[type="submit"]',extForm);
      err.hidden=true;btnEl.disabled=true;
      try{
        const fd=Object.fromEntries(new FormData(extForm));
        await api('admin.extension.decide',{orderId:o.id,decision:fd.decision,reason:fd.reason});
        dialog.close();toast('Keputusan perpanjangan sewa disimpan.');await reload();
      }catch(error){
        err.textContent=error.message;err.hidden=false;btnEl.disabled=false;
      }
    });
  }

  const updForm=$('#ad-order-update-form',dialog);
  if(updForm){
    updForm.addEventListener('submit',async e=>{
      e.preventDefault();
      const err=$('.ad-form-error',updForm),btnEl=$('button[type="submit"]',updForm);
      err.hidden=true;btnEl.disabled=true;
      try{
        const fd=new FormData(updForm);
        const fileInput=$('input[name="handoverPhoto"]',updForm);
        const file=fileInput?.files?.[0];
        const uploadIds=Array.isArray(o.uploadIds)?[...o.uploadIds]:[];
        if(file&&file.size>0){
          const uid=await window.GearKita.upload('handover',file,o.id);
          uploadIds.push(uid);
        }
        const payload={
          orderId:o.id,
          status:String(fd.get('status')||o.status),
          note:String(fd.get('note')||'').trim()||'Pembaruan operasional.',
          ...(o.type==='sale'?{trackingNumber:String(fd.get('trackingNumber')||'').trim()}:{}),
          ...(o.type==='rental'?{handoverChecklist:String(fd.get('handoverChecklist')||'').trim(),...(uploadIds.length?{uploadIds}:{})}:{})
        };
        await api('admin.order.update',payload);
        dialog.close();toast('Status pesanan berhasil diperbarui.');await reload();
      }catch(error){
        err.textContent=error.message;err.hidden=false;btnEl.disabled=false;
      }
    });
  }
}


function categoryOptions(kind='',selected=''){
 const list=state.categories.length?state.categories:window.GK.categories||[];
 const pillar=c=>c.parentId||c.id;
 return list.filter(c=>(c.active!==false||c.id===selected)&&(!kind||(kind==='sale'?pillar(c)==='produk':kind==='service'?pillar(c)==='service':['kamera','livestreaming','camping'].includes(pillar(c))))).map(c=>[c.id,(c.parentId?'↳ ':'')+c.name]);
}
function catalogMediaOptions(selected){
 const names=[...new Set([...(state.mediaFiles||[]),...(state.publicMedia||[]).map(r=>r.id),...mediaOptions.map(([name])=>name),selected].filter(Boolean))];
 return names.map(name=>[name,name]);
}
function deleteButton(entity,id){
 if((entity==='users'||entity==='categories')&&role!=='admin')return '';
 if(entity==='users'&&id===window.GK.user?.id)return '';
 return btn('Hapus','delete-record',id,'data-entity="'+E(entity)+'"','ad-btn-danger');
}
function openDeleteForm(entity,id){
 const list=entity==='products'?products:state[entity]||[],record=list.find(r=>r.id===id);if(!record)return;
 const name=record.name||record.title||record.serial||id;
 form('Hapus data', '<div class="ad-field full"><strong>'+E(name)+'</strong><small>'+E(id)+'</small></div><label class="ad-field full ad-delete-confirm"><span><input type="checkbox" name="confirmData" value="yes" required> Saya memahami dan mengonfirmasi penghapusan data ini.</span></label>',async v=>{
  const result=await api('admin.record.delete',{entity,id,confirm:v.confirmData==='yes'});
  dialog.close();toast(result.message);await reload();
 },{intro:note('Data yang belum digunakan akan dihapus. Data dengan riwayat akan diarsipkan agar pesanan dan laporan tetap utuh. Data yang terikat pesanan aktif harus diselesaikan terlebih dahulu.','orange'),submit:'Hapus / arsipkan data'});
}
function openAccountForm(id,customer){
 const u=state.users.find(x=>x.id===id)||{name:'',email:'',phone:'',address:'',role:customer?'customer':'rental',active:true};
 form(id?'Edit akun — '+u.name:customer?'Tambah pelanggan':'Tambah anggota tim',
 field('name','Nama lengkap',u.name,'text',{required:true})+
 field('email','Email login',u.email,'email',{required:true})+
 field('phone','Nomor telepon',u.phone||'','tel',{required:customer})+
 (customer?'':field('role','Peran',u.role,'select',{options:['admin','rental','sales','technician','verifier','finance','customer'],required:true}))+
 field('active','Status akun',u.active===false?'false':'true','select',{options:[['true','Aktif'],['false','Nonaktif']]} )+
 (id===window.GK.user?.id?'':field('password',id?'Kata sandi baru (opsional)':'Kata sandi awal','','password',{required:!id,minlength:12,hint:id?'Kosongkan untuk mempertahankan kata sandi.':'Minimal 12 karakter; maksimal 72 byte. Sampaikan langsung kepada pemilik akun.'}))+
 (customer?field('birthDate','Tanggal lahir',u.birthDate||'','date')+field('address','Alamat',u.address||'','textarea',{full:true}):''),async v=>{
  await api('admin.user.save',{...(id?{id}:{}),name:v.name,email:v.email,phone:v.phone,role:customer?'customer':v.role,active:v.active==='true',...(v.password?{password:v.password}:{}),...(customer?{birthDate:v.birthDate,address:v.address}:{})});
  dialog.close();toast(id?'Akun berhasil diperbarui.':'Akun berhasil dibuat.');await reload();
 },{intro:note(customer?'Pelanggan baru tetap wajib verifikasi identitas sebelum transaksi. Mengubah identitas pelanggan terverifikasi akan meminta pemeriksaan ulang.':'Pilih hak akses sesuai tugas. Akun sendiri dan administrator terakhir dilindungi.'),submit:id?'Simpan perubahan':'Buat akun'});
}

document.addEventListener('click',e=>{
  const closeBtn=e.target instanceof Element?e.target.closest('[data-close-dialog]'):null;
  if(closeBtn){dialog.close();return;}

  const actBtn=e.target instanceof Element?e.target.closest('[data-admin-action]'):null;
  if(!actBtn)return;
  const act=actBtn.dataset.adminAction,id=actBtn.dataset.id||'';
  if(act==='navigate'){window.location.href=link(id);return;}
  if(act==='delete-record')return openDeleteForm(actBtn.dataset.entity,id);
  if(act==='customer-new')return openAccountForm('',true);
  if(act==='customer-edit')return openAccountForm(id,true);
  if(act==='category')return openCategoryForm(id);
  if(act==='product')return openProductForm(id,false);
  if(act==='product-new')return openProductForm(id,true);
  if(act==='unit')return openUnitForm(id);
  if(act==='package')return openPackageForm(id);
  if(act==='stock')return openStockForm(id);
  if(act==='assign')return openAssignForm(id);
  if(act==='quote')return openQuoteForm(id);
  if(act==='verification')return openVerificationModal(id);
  if(act==='customer')return openCustomerModal(id);
  if(act==='payment')return openPaymentModal(id);
  if(act==='refund')return openRefundForm(id);
  if(act==='promo')return openPromoForm(id);
  if(act==='support')return openSupportModal(id);
  if(act==='team')return openTeamForm(id);
  if(act==='order')return openOrderModal(id);
  if(act==='export-stock'){
    return downloadCsv('gearkita-stok.csv',['ID','Nama Produk','Stok','Harga'],products.filter(p=>p.kind==='sale').map(p=>[p.id,p.name,p.stock,p.price]));
  }
  if(act==='export-report'){
    return downloadCsv('gearkita-laporan.csv',['Tanggal','ID Pesanan','Layanan','Subtotal','Deposit','Status Pembayaran','Status Refund'],selectedOrders().map(o=>[o.createdAt,o.id,o.type,o.subtotal,o.deposit,o.paymentStatus,o.refundStatus||'none']));
  }
  if(act==='export-audit'){
    return downloadCsv('gearkita-audit.csv',['Waktu','Petugas','Tindakan','Objek','Catatan'],state.audit.map(a=>[a.createdAt,a.actor,a.action,a.entity,a.note]));
  }
});

dialog.addEventListener('submit',async e=>{
  const activeForm=e.target;
  // A control named "id" shadows HTMLFormElement.id; read the attribute instead.
  if(!(activeForm instanceof HTMLFormElement)||activeForm.getAttribute('id')!=='ad-active-form'||!saveHandler)return;
  e.preventDefault();
  const err=$('.ad-form-error',activeForm),submitBtn=$('button[type="submit"]',activeForm);
  if(err)err.hidden=true;
  if(submitBtn)submitBtn.disabled=true;
  try{
    const values=Object.fromEntries(new FormData(activeForm).entries());
    await saveHandler(values,activeForm);
  }catch(error){
    if(err){err.textContent=error.message;err.hidden=false;}
  }finally{
    if(submitBtn)submitBtn.disabled=false;
  }
});

$('#ad-search')?.addEventListener('input',e=>{filter=String(e.target.value||'').trim().toLowerCase();applyFilter();});
$('#ad-status-filter')?.addEventListener('change',e=>{statusFilter=String(e.target.value||'');applyFilter();});
$('#ad-period-apply')?.addEventListener('click',()=>render());
$('#ad-refresh')?.addEventListener('click',()=>reload(true));

const menuToggle=$('.ad-menu-toggle'),backdrop=$('.ad-backdrop');
function setNavOpen(open){app.classList.toggle('nav-open',open);if(backdrop)backdrop.hidden=!open;}
menuToggle?.addEventListener('click',()=>setNavOpen(!app.classList.contains('nav-open')));
backdrop?.addEventListener('click',()=>setNavOpen(false));

reload(true);
})();

