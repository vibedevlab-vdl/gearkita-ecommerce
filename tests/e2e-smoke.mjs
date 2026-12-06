// E2E smoke test via Chrome DevTools Protocol (no extra deps; Node 22+ global WebSocket).
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE = 'http://localhost/e-commerce/';
const port = 9333;
const profile = mkdtempSync(join(tmpdir(), 'gk-e2e-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1366,900', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));

let ws, id = 0; const pending = new Map(); const errors = [];
async function connect() {
  for (let i = 0; i < 50; i++) { try { const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const page = list.find(t => t.type === 'page'); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || '')); });
}
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
async function go(url) { await send('Page.navigate', { url }); await sleep(1800); }

const results = []; const check = (name, ok, info = '') => { results.push({ name, ok, info }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? ' — ' + info : ''}`); };

try {
  await connect(); await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

  // 1. Login page: JS loaded and helper exposed
  await go(BASE + 'index.php?page=login');
  check('app.js termuat (window.GearKita tersedia)', await evalJs('typeof window.GearKita?.api === "function"'));

  // 2. Fill and submit login form as a real user
  await evalJs(`(()=>{const f=document.getElementById('auth-form');f.email.value='admin@gearkita.local';f.password.value='GearKita!2026';f.querySelector('button.button.full').click();return true})()`);
  await sleep(2500);
  const loc = await evalJs('location.search');
  check('Login admin via form diarahkan ke dashboard admin', String(loc).includes('page=admin'), loc);

  // 3. Admin dashboard renders data (not an API error)
  await sleep(1500);
  const adminText = await evalJs(`document.querySelector('#admin-main')?.innerText.slice(0,400) || ''`);
  check('Dashboard admin memuat data', adminText.length > 50 && !/tidak terhubung|gagal memuat|tidak dapat/i.test(adminText), adminText.replace(/\s+/g, ' ').slice(0, 120));

  // 4. Appearance (Tema & Beranda) section mounts
  await go(BASE + 'index.php?page=admin&section=appearance'); await sleep(1200);
  const appText = await evalJs(`document.querySelector('#admin-main')?.innerText.slice(0,300) || ''`);
  check('Menu Tema & Beranda (kelola tampilan) terbuka', appText.length > 50, appText.replace(/\s+/g, ' ').slice(0, 100));

  // 5. Product page: package pills + dropdown + live price
  await evalJs(`(async()=>{
    await window.GearKita.api('admin.product.save', {
      id: 'sony-a7-iv',
      create: true,
      name: 'Sony A7 IV (Body Only)',
      kind: 'rental',
      category: 'kamera',
      brand: 'Sony',
      price: 350000,
      deposit: 1000000,
      image: 'camera.jpg',
      description: 'Full-frame hybrid 33MP untuk produksi foto dan video profesional.',
      specs: { 'Sensor': '33 MP Full Frame' },
      contents: ['Body kamera Sony A7 IV'],
      condition: 'Baik',
      active: true
    });
    const u = await window.GearKita.api('admin.unit.save', {
      productId: 'sony-a7-iv',
      serial: 'TEST-SONY-001',
      status: 'available',
      condition: 'Baik'
    });
    window.__testUnitId = u.id;
  })()`);
  await sleep(600);

  await go(BASE + 'index.php?page=product&id=sony-a7-iv');
  const pills = await evalJs(`[...document.querySelectorAll('.rental-package-pill .pkg-name')].map(e=>e.textContent).join(',')`);
  check('Kartu paket = 6 Jam, 12 Jam, 24 Jam (1 Hari)', pills === '6 Jam,12 Jam,24 Jam (1 Hari)', pills);
  const opts = await evalJs(`[...document.querySelectorAll('#rental-other-duration option')].slice(1).map(o=>o.value).join(',')`);
  check('Dropdown Lainnya = 18 Jam, 2 Hari, ketik hari', opts === '18h,2d,custom', opts);
  check('Tidak ada label "Langkah"', !(await evalJs(`/Langkah\\s*\\d/i.test(document.querySelector('#product-form').innerText)`)));
  check('Pesan "+1 jam" lama sudah hilang', !(await evalJs(`document.body.innerText.includes('Otomatis siap sewa')`)));
  check('Pesan charge keterlambatan tampil', await evalJs(`document.body.innerText.includes('dikenakan biaya tambahan')`));
  check('Input jumlah unit disembunyikan', await evalJs(`!document.querySelector('#product-form input[name=quantity][type=number]')`));
  await evalJs(`document.querySelector('[data-package="12h"]').click()`); await sleep(300);
  check('Klik 12 Jam → harga auto-update', (await evalJs(`document.getElementById('price-display-amount').textContent`)) === 'Rp245.000', await evalJs(`document.getElementById('price-display-amount').textContent`));
  await evalJs(`(()=>{const s=document.getElementById('rental-other-duration');s.value='2d';s.dispatchEvent(new Event('change'));})()`); await sleep(300);
  check('Pilih 2 Hari di dropdown → harga auto-update', (await evalJs(`document.getElementById('price-display-amount').textContent`)) === 'Rp700.000');
  await evalJs(`document.querySelector('[data-package="24h"]').click()`); await sleep(300);
  check('Klik 24 Jam (1 Hari) → harga auto-update', (await evalJs(`document.getElementById('price-display-amount').textContent`)) === 'Rp350.000');
  await evalJs(`(()=>{const s=document.getElementById('rental-other-duration');s.value='custom';s.dispatchEvent(new Event('change'));const i=document.getElementById('custom-days-input');i.value='5';i.dispatchEvent(new Event('input'));})()`); await sleep(300);
  check('Ketik 5 hari → harga auto-update', (await evalJs(`document.getElementById('price-display-amount').textContent`)) === 'Rp1.750.000', await evalJs(`document.getElementById('price-display-amount').textContent`));
  await evalJs(`document.getElementById('check-availability').click()`); await sleep(1500);
  check('Cek Ketersediaan: klik → tampil', await evalJs(`getComputedStyle(document.getElementById('availability-result')).display!=='none' && document.getElementById('availability-result').innerText.length>10`));
  await evalJs(`document.getElementById('check-availability').click()`); await sleep(300);
  check('Cek Ketersediaan: klik lagi → tertutup', await evalJs(`getComputedStyle(document.getElementById('availability-result')).display==='none'`));
  check('Tombol bagikan link item ada', await evalJs(`!!document.querySelector('[data-share-product]')`));

  // Cleanup test product and unit to keep database completely clean as requested by user
  await evalJs(`(async()=>{
    try {
      const dash = await window.GearKita.api('admin.dashboard');
      for (const u of (dash.units || [])) {
        if (u.productId === 'sony-a7-iv') {
          await window.GearKita.api('admin.record.delete', { entity: 'units', id: u.id, confirm: true });
        }
      }
      await window.GearKita.api('admin.record.delete', { entity: 'products', id: 'sony-a7-iv', confirm: true });
    } catch (e) {}
  })()`);

  // 6. Back-to-top
  await evalJs('window.scrollTo(0, 2000)'); await sleep(500);
  check('Tombol Kembali ke Atas muncul saat scroll', await evalJs(`document.getElementById('back-to-top')?.classList.contains('is-visible')`));

  check('Tidak ada error JavaScript di konsol', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) { check('Eksekusi skrip', false, e.message); }
finally { try { ws?.close(); } catch {} chrome.kill('SIGTERM'); await sleep(300); rmSync(profile, { recursive: true, force: true });
  const failed = results.filter(r => !r.ok).length; console.log(`\nRingkasan: ${results.length - failed} lulus, ${failed} gagal`); process.exit(failed ? 1 : 0); }

