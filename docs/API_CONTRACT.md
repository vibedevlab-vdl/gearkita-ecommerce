# GearKita local application contract

This implementation follows `reference/GearKita_Master_Blueprint_UIUX.md`. Work is authorized by the user's "Kerjakan". Business/provider decisions needed before real operation do not block local implementation. Use clearly identified sample inventory, internal identity review, manual payment confirmation, no fake OAuth/liveness/QRIS/payment success.

## Runtime and ownership

- PHP native frontend: root `index.php`, `app/` PHP templates/helpers, `assets/css/` CSS and `assets/js/` vanilla browser JavaScript. NO React, Next.js, Vite, Node runtime, framework, transpilation or build step. This user requirement supersedes previous stack choices. Query routes `?page=home`, `?page=product&id=...`, `?page=admin&section=...`.
- PHP 8.2 API at relative `api/index.php?action=...`, PDO MySQL/MariaDB (SQLite for isolated tests only), server session, CSRF. API and backend tests owned by backend worker. Frontend worker owns root `index.php`, all `app/`, `assets/css/`, `assets/js/`.
- Coordinator owns Apache/config, integration/browser tests and documentation. Asset worker owns `public/media/` only. JavaScript QA tools may live ignored under `.runtime/browser-tools/` and are never required to run the application.
- Apache serves `http://localhost/e-commerce/` directly through root `index.php`. Images reference `public/media/<name>.jpg`; CSS/JS reference `assets/`. PHP renders the page structure and templates; vanilla JavaScript enhances forms/interactions and calls the PHP API. Do not implement the whole UI as a JavaScript SPA.
- All money integer IDR. Time zone Asia/Makassar. Date-only rental duration is inclusive calendar days; one day buffer after return blocks the unit. These are configurable local defaults, explicitly stated at date selection.
- Initial admin: `admin@gearkita.local` / `GearKita!2026`; verified customer: `pelanggan@gearkita.local` / `GearKita!2026`. Local demo credentials only; use password_hash and configurable production mode disabling demo seeds. `bootstrap.settings.demoMode=true`.

## Transport

GET actions receive query parameters. POST actions receive JSON, cookies, `X-CSRF-Token` obtained from bootstrap. File upload uses multipart. Responses: `{ok:true,data:...}` or `{ok:false,error:"Indonesian message",code:"SHORT_CODE"}` with appropriate 400/401/403/404/409/422. Never return password hashes, complete NIK, private file paths, private document lists to unauthorized actors. Client api helper unwraps `data`, throws errors.

## Data shapes (camelCase)

Product: `{id:string,name:string,kind:'rental'|'sale'|'service',category:'kamera'|'livestreaming'|'camping'|'service'|'produk',brand:string,price:number,deposit:number,stock:number,image:string,images:string[],description:string,specs:Record<string,string>,features:string[],contents:string[],condition:string,active:boolean,unitCount:number}`. `image` is media filename. Suggested assets: camera.jpg, lens.jpg, gimbal.jpg, switcher.jpg, microphone.jpg, tent.jpg, backpack.jpg, battery.jpg, memory.jpg, hero-camera.jpg, hero-camping.jpg, hero-stream.jpg. Do not invent reviews/ratings.

User: `{id:string,name:string,email:string,phone:string,role:'customer'|'admin'|'rental'|'sales'|'technician'|'verifier'|'finance',verificationStatus:'unverified'|'pending'|'revision'|'verified'|'rejected',address:string,nikMasked?:string,verificationNote?:string}`.

Order: `{id:string,userId:string,customerName:string,type:'rental'|'sale'|'service',status:string,paymentStatus:'unpaid'|'pending'|'paid'|'refunded',items:Array<{productId:string,name:string,quantity:number,price:number,days:number,startDate?:string,endDate?:string,deposit:number,image:string}>,subtotal:number,deposit:number,total:number,createdAt:string,startDate?:string,endDate?:string,delivery:string,address:string,note:string,events:Array<{status:string,note:string,at:string}>,service?:{device:string,complaint:string,appointment:string,estimate:number,diagnosis:string,estimateStatus:string},extension?:{endDate:string,status:string},refundStatus?:string}`.

Notification: `{id,title,message,read,createdAt,orderId?}`. Unit: `{id,productId,serial,status,condition}`. VerificationCase: `{id,userId,name,email,status,submittedAt,note,hasKtp,hasSelfie,nikMasked,socialHandle}`; full documents served only from authenticated endpoint. Settings includes `{shopName,tagline,address,phone,email,hours,pickupHours,rentalBufferDays,demoMode,bankName,bankAccount,bankHolder,privacyRetentionDays}`.

## Public and account actions

- GET `bootstrap` => `{user:User|null,csrf:string,products:Product[],settings:Settings,categories:Array<{id,name,description}>,favorites:string[],notifications:Notification[]}`.
- GET `availability&productId=...&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&quantity=1[&package=6h|12h|18h|24h|2d|3d|custom&startTime=HH:mm&endTime=HH:mm&durationHours=N]` => `{available:boolean,availableUnits:number,days:number,durationHours:number,package:string,packageName:string,subtotal:number,deposit:number,total:number,message:string}`. Check past/reversed dates, maintenance, booking/unit/package component overlap, and auto 1-hour buffer between different bookings on the same date (or daily buffer if date-only). No date => no promise of availability.
- POST `auth.login` `{email,password}` => `{user,csrf}`.
- POST `auth.register` `{name,email,phone,password}` => `{user,csrf}`; no instant identity approval.
- POST `auth.logout` => `{csrf}`.
- POST `profile.update` `{name,phone,address}` => `User`.
- POST `auth.password` `{currentPassword,newPassword}` => `{message,csrf}`.
- POST `favorites.toggle` `{productId}` => `{favorites:string[]}`.
- POST `notifications.read` `{id?:string}` => `{notifications:Notification[]}`.
- POST `identity.submit` `{fullName,nik,birthDate,address,socialHandle,consent:true,ktpUploadId?,selfieUploadId?}` => `{user,caseId}`. Require valid contact/profile + document uploads; keep NIK encrypted/masked and do not log it. In local demo allow explicitly marked sample document workflow via `useDemoDocuments:true` (demo mode only); never claim real verification for those examples outside demo.
- POST `upload` multipart `{kind:'ktp'|'selfie'|'service'|'handover'|'payment',file}` => `{uploadId}`. Max5MB JPEG/PNG/WebP, verified MIME, protected storage outside docroot where possible; no original filename execution; docs accessed through authorized `document&id=` only. Validate actor owns target order for order uploads.
- GET `document&id=...` => image, authorized owner/verifier/admin only, no-store.

## Transactions

- GET `orders` => `Order[]` owned by current user (admin uses admin endpoint).
- GET `order&id=...` => `Order`, ownership enforced.
- POST `checkout.create` `{type:'rental'|'sale',items:Array<{productId,quantity,startDate?,endDate?}>,delivery:'pickup'|'delivery',address,note,consent:true,idempotencyKey:string}` => `Order`. Server recomputes price and availability inside transaction; require verified customer; reserve physical rental units, decrement/hold sale stock exactly once; reject cross-kind, invalid quantity/date, conflicts, forged totals.
- POST `payment.submit` `{orderId,reference,note?,uploadId?}` => `Order` with pending payment, never paid automatically.
- POST `order.cancel` `{orderId,reason}` => `Order`; only eligible unpaid orders; releases reservation and sale stock once.
- POST `extension.request` `{orderId,endDate}` => `Order`; eligibility and conflicts checked; admin approval needed.
- POST `service.create` `{device,brand,model,complaint,appointment,accessories,diagnosisConsent:true,idempotencyKey:string}` => `Order` of type service; require verified account.
- POST `service.estimate` `{orderId,decision:'approve'|'reject'}` => `Order`; explicit estimate state machine.
- POST `support.create` `{subject,message,orderId?}` => `{id,status}`; authenticated ownership.
- POST `review.create` `{orderId,productId,rating,comment}` => `{id}`; only completed owned transaction and no duplicates.
- GET `reviews&productId=...` => array of real submitted reviews (seed none).

## Admin

- GET `admin.dashboard` => `{orders:Order[],users:User[],units:Unit[],verifications:VerificationCase[],payments:Array, audit:Array<{id,actor,action,entity,createdAt,note}>,promos:Array,settings:Settings,stats:{rentalRevenue,salesRevenue,serviceRevenue,heldDeposits,activeRentals,pendingVerifications,openServices,totalOrders},support:Array}`. Enforce task-specific roles, mask identity outside review.
- POST `admin.product.save` product object => `Product`; create/update validated.
- POST `admin.unit.save` `{id?,productId,serial,status,condition}` => Unit; block maintenance inventory; no silent change affecting active bookings.
- POST `admin.order.update` `{orderId,status?,paymentStatus?,note?,trackingNumber?,handoverChecklist?,uploadIds?}` => `Order`; enforce valid transition matrix and authorized roles. Payment confirmed only admin/finance; record audit; cannot repair without accepted service estimate or finish rental without inspection.
- POST `admin.service.quote` `{orderId,diagnosis,estimate}` => `Order`; version estimate, reset customer approval.
- POST `admin.verification.review` `{userId,decision:'approve'|'revision'|'reject',reason}` => `User`; require reason, pending case, admin/verifier only, audit.
- POST `admin.extension.decide` `{orderId,decision:'approve'|'reject',reason}` => `Order`; recheck calendar atomically.
- POST `admin.refund` `{orderId,status:'requested'|'approved'|'processed',amount,reason}` => `Order`; no silent money transfer, manual reconciliation, audit.
- POST `admin.settings.save` Settings => Settings; admin only, validate.
- POST `admin.promo.save` `{id?,title,code,kind,discount,startsAt,endsAt,active}` => promo.
- POST `admin.user.save` `{id,name,role,active}` => User; admin only, prevent removal of last admin/self privilege mistakes.

## Customer and admin UI

Polished orange/white Indonesian commerce UI inspired by supplied images: broad desktop header search, dark slim utility strip, orange category nav, cinematic hero with genuine local equipment imagery, 5 category shortcuts, rental cards, curated camping/live banners, sale products, support/footer; mobile 2-column cards + bottom nav, no fake phone chrome. Elegant admin sidebar and functional tables/dialogs, full roles and specific panels. No placeholder pages or dead CTA. All 71 blueprint screens mapped in docs; related screens may be tabs/dialogs in shared templates if complete behavior remains. Use explicit unavailable messages for external providers, never fake Google/social connection, liveness, government verification, shipping tracking, or payment confirmation.

Create full-page routes for home, search/categories, rental listings/detail/calendar/packages/cart/checkout, sale list/detail/cart/checkout, service start/form/schedule/tracking/estimate/results, orders/tracking/handover/return/history, promotions/favorites/notifications/account/help/reviews/policies, login/register/contact/identity/privacy/documents/selfie/social/review/status/revision/security, plus all 22 admin areas. Keep keyboard focus, error/loading/empty states, readable contrast, responsive nav, functional form validation.
# Pembaruan keamanan — 2 November 2026

Pembaruan CRUD admin: lihat `docs/ADMIN_CRUD.md`. `admin.user.save` menerima ID opsional (kosong = buat akun), profil/kontak, role, active, dan password awal/baru; pelanggan tidak dapat otomatis diverifikasi. `admin.category.save` memakai `parentId` untuk subkategori; `create=true` menolak ID yang sudah digunakan. `bootstrap` menambahkan `subcategories`, sedangkan `categories` tetap lima pilar. `admin.dashboard` menambahkan `mediaFiles` (nama gambar lokal saja). `service.create` menerima `serviceProductId` opsional dan memvalidasi layanan yang masih aktif.

POST `admin.record.delete` menerima `{entity,id,confirm:true}`. Entitas yang diizinkan: `categories`, `products` (termasuk paket/layanan), `units`, `promos`, `users`. Hasil `{id,entity,action:"deleted"|"archived",message}`. Server mengembalikan 403 untuk peran yang tidak sesuai, 404 jika tidak ditemukan, 409 jika masih terikat pesanan/paket atau merupakan data utama yang dilindungi, dan 422 jika konfirmasi/entitas tidak valid. Semua mutasi melalui transaksi dan audit; endpoint ini tidak menghapus pesanan, pembayaran, keputusan KYC, atau audit.

Runtime tetap PHP native. Database operasional menggunakan MySQL/MariaDB dan akun khusus GearKita; SQLite hanya untuk tes terisolasi. Jika MySQL tidak tersedia, respons 503 `DATABASE_UNAVAILABLE`; tidak ada fallback otomatis.

Password baru: minimal 12 karakter, maksimal 72 byte, spasi signifikan. Semua POST JSON selain upload wajib `Content-Type: application/json`, token CSRF, dan Origin yang sama bila header Origin dikirim. Pembatasan percobaan menghasilkan 429 dengan `Retry-After`. `auth.password` mengembalikan token CSRF baru dan mencabut sesi perangkat lain. Batas sesi: idle 30 menit, absolut 8 jam.

`profile.update` atas identitas/kontak pelanggan verified/pending mengubah verifikasi menjadi `revision`. Nomor telepon harus unik. `upload` dibatasi 5 MB/16 megapiksel, direkode dan dienkripsi; respons tetap `{uploadId}`. `document` memeriksa kepemilikan/peran dan mencatat akses. Unggahan handover hanya petugas operasional.

`payment.submit` menggantikan bukti pending sebelumnya dengan status `superseded`. Untuk perpanjangan rental yang disetujui, nominal bukti adalah biaya tambahan dan `purpose=extension`. `admin.order.update` hanya mengonfirmasi bukti terbaru dengan nominal yang sesuai. Pesanan mempunyai `paidAmount`; `extension.paymentStatus` terpisah dari pembayaran pokok. Pendapatan dan plafon refund berasal dari pembayaran terkonfirmasi. Perpanjangan berikutnya dan penyelesaian rental memerlukan pelunasan tambahan sebelumnya.

Lihat `docs/SECURITY_AUDIT_2026-11-02.md` untuk bukti pengujian dan batas produksi. Rincian lama di bawah harus dibaca bersama pembaruan ini.

