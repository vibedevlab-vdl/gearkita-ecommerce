<?php
declare(strict_types=1);
function gk_seed(PDO $db): void {
    $exists = $db->query("SELECT 1 FROM records WHERE collection='settings' AND id='main'")->fetchColumn();
    if ($exists) return;

    $isMysql = $db->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql';
    if ($isMysql) {
        $db->beginTransaction();
    } else {
        $db->exec('BEGIN IMMEDIATE');
    }

    try {
        if ($db->query("SELECT 1 FROM records WHERE collection='settings' AND id='main'")->fetchColumn()) {
            if ($isMysql) $db->commit(); else $db->exec('COMMIT');
            return;
        }
        $put = function(string $type, array $row) use ($db, $isMysql): void {
            $json = gk_json($row);
            if ($isMysql) {
                $s = $db->prepare('INSERT INTO records(collection,id,data) VALUES(?,?,?) ON DUPLICATE KEY UPDATE data=VALUES(data)');
                $s->execute([$type, $row['id'], $json]);
                gk_sync_mysql_table($db, $type, $row);
            } else {
                $s = $db->prepare('INSERT INTO records(collection,id,data) VALUES(?,?,?)');
                $s->execute([$type, $row['id'], $json]);
            }
        };

        $put('settings', [
            'id'                   => 'main',
            'shopName'             => 'Nosandjayo',
            'tagline'              => 'Rental Kamera, Camping, Livestreaming & Outdoor Palu',
            'address'              => 'Jl. Suprapto No. 26, Besusu Tengah, Kec. Palu Timur, Kota Palu, Sulawesi Tengah',
            'phone'                => '0852-9871-0997',
            'email'                => 'contact@gearkita.local',
            'hours'                => 'Senin–Minggu, 09.00–21.00 WITA',
            'pickupHours'          => '09.00–20.00 WITA',
            'rentalBufferDays'     => 1,
            'demoMode'             => gk_demo(),
            'bankName'             => 'QRIS Nosandjayo / Transfer Bank Mandiri & BCA (Konfirmasi Manual)',
            'bankAccount'          => '151-00-88992026-1',
            'bankHolder'           => 'Nosandjayo Official Store',
            'privacyRetentionDays' => 90,
        ]);

        $put('appearance', gk_appearance_defaults());

        $emptyItems = getenv('GEARKITA_CLEAN_SEED') === '1' || getenv('GEARKITA_EMPTY_ITEMS') === '1';
        if (!$emptyItems) {
            $products = [
            // === PILAR 1: RENTAL KAMERA, LENSA, GIMBAL, ACTION CAM & DRONE (Nosandjayo + Katalog Utama) ===
            ['sony-a7-iv', 'Sony A7 IV (Body Only)', 'rental', 'kamera', 'Kamera', 'Sony', 350000, 1000000, 3, 'camera.jpg', 'Full-frame hybrid 33MP untuk produksi foto dan video profesional.', ['Sensor' => '33 MP Full Frame', 'Video' => '4K 60p 10-bit', 'Mount' => 'Sony E'], ['Body kamera Sony A7 IV', 'Baterai NP-FZ100', 'Charger', 'Strap', 'Tas Kamera'], 4.9, 127],
            ['canon-eos-r6', 'Canon EOS R6 (Body Only)', 'rental', 'kamera', 'Kamera', 'Canon', 300000, 1000000, 2, 'camera.jpg', 'Autofokus Dual Pixel CMOS AF II responsif untuk foto dan video.', ['Sensor' => '24.2 MP Full Frame', 'Video' => '4K 60p', 'IBIS' => 'Hingga 8-stop'], ['Body kamera Canon R6', 'Baterai LP-E6NH', 'Charger', 'Strap'], 4.9, 96],
            ['canon-rp', 'Canon EOS RP Mirrorless Full-Frame', 'rental', 'kamera', 'Kamera', 'Canon', 150000, 500000, 3, 'nj-canon-rp.jpg', 'Kamera mirrorless full-frame 26.2MP ringkas dari katalog Nosandjayo Palu, favorit untuk portrait, wedding, dan travel.', ['Sensor' => '26.2 MP Full Frame CMOS', 'Processor' => 'DIGIC 8', 'Video' => '4K UHD & Full HD 60p', 'Mount' => 'Canon RF'], ['Body Kamera Canon RP', '2x Baterai LP-E17', 'Charger Original', 'Strap Canon', 'Tas Kamera Nosandjayo'], 4.9, 142],
            ['sony-a7-mark-ii', 'Sony Alpha A7 Mark II Full-Frame', 'rental', 'kamera', 'Kamera', 'Sony', 260000, 750000, 2, 'nj-sony-a7m2.jpg', 'Mirrorless full-frame 24.3MP dengan 5-Axis SteadyShot INSIDE untuk foto tajam dan video sinematik.', ['Sensor' => '24.3 MP Full Frame Exmor CMOS', 'Stabilizer' => '5-Axis In-Body IS', 'Mount' => 'Sony E-Mount'], ['Body Sony A7 Mark II', '2x Baterai NP-FW50', 'Charger', 'Strap', 'Tas Kamera'], 4.8, 88],
            ['canon-70-d', 'Canon EOS 70D DSLR Kit', 'rental', 'kamera', 'Kamera', 'Canon', 85000, 300000, 3, 'nj-canon-70d.jpg', 'DSLR tangguh dengan layar sentuh vari-angle dan Dual Pixel CMOS AF, ekonomis untuk dokumentasi acara dan tugas kuliah.', ['Sensor' => '20.2 MP APS-C CMOS', 'AF' => 'Dual Pixel CMOS AF', 'Layar' => '3.0" Vari-Angle Touchscreen'], ['Body Canon EOS 70D', 'Lensa Kit 18-55mm IS STM', 'Baterai LP-E6', 'Charger & Tas'], 4.8, 119],
            ['sony-24-70', 'Sony FE 24-70mm f/2.8 GM', 'rental', 'kamera', 'Lensa', 'Sony', 250000, 750000, 3, 'lens.jpg', 'Lensa zoom standar G Master tajam untuk segala skenario produksi.', ['Focal length' => '24–70 mm', 'Aperture' => 'f/2.8 konstan', 'Filter' => '82 mm'], ['Lensa 24-70mm GM', 'Front & Rear Cap', 'Lens Hood', 'Pouch'], 4.9, 68],
            ['canon-rf-28-70-mm-f2-8', 'Canon RF 28-70mm f/2.8 IS STM', 'rental', 'kamera', 'Lensa', 'Canon', 130000, 500000, 2, 'nj-rf-28-70.jpg', 'Lensa zoom bukaan konstan f/2.8 untuk Canon RF-Mount dengan Optical Image Stabilizer yang tajam di kondisi low-light.', ['Focal Length' => '28–70 mm', 'Aperture' => 'f/2.8 Konstan', 'Stabilizer' => 'Optical IS 5.5-stop', 'Mount' => 'Canon RF'], ['Lensa Canon RF 28-70mm f/2.8', 'Lens Cap Depan & Belakang', 'Lens Hood', 'Pouch Lensa'], 4.9, 64],
            ['canon-rf-24-105-mm-f4-f7-1', 'Canon RF 24-105mm F4-7.1 IS STM', 'rental', 'kamera', 'Lensa', 'Canon', 75000, 300000, 3, 'nj-rf-24-105.jpg', 'Lensa all-round serbaguna dari wide 24mm hingga telephoto 105mm untuk liputan event dan traveling.', ['Focal Length' => '24–105 mm', 'Stabilizer' => '5-stop Optical IS', 'Mount' => 'Canon RF'], ['Lensa Canon RF 24-105mm', 'Front & Rear Cap', 'Pouch'], 4.8, 73],
            ['canon-rf-35-mm-f1-8', 'Canon RF 35mm f/1.8 IS Macro STM', 'rental', 'kamera', 'Lensa', 'Canon', 75000, 300000, 2, 'nj-rf-35.jpg', 'Lensa fix prime f/1.8 dengan kemampuan macro 1:2 dan Hybrid IS, menghasilkan bokeh lembut untuk potret dan kuliner.', ['Focal Length' => '35 mm', 'Max Aperture' => 'f/1.8', 'Macro' => '0.5x Magnification'], ['Lensa Canon RF 35mm f/1.8', 'Front & Rear Cap', 'Pouch'], 4.9, 59],
            ['sigma-x-sony-17-40-f1-8-dc-art', 'Sigma X Sony 17-40mm F1.8 DC Art', 'rental', 'kamera', 'Lensa', 'Sigma', 150000, 500000, 2, 'nj-sigma-17-40.jpg', 'Lensa zoom seri Art bukaan super besar f/1.8 konstan untuk ketajaman sinematik kelas atas di bodi Sony E-mount.', ['Focal Length' => '17–40 mm', 'Aperture' => 'f/1.8 Konstan (Art Series)', 'Mount' => 'Sony E'], ['Lensa Sigma Art', 'Lens Hood', 'Front & Rear Cap', 'Hard Pouch'], 4.9, 52],
            ['7artisans-10mm-f2-8', '7Artisans 10mm f/2.8 Mark II Fisheye Sony E', 'rental', 'kamera', 'Lensa', '7Artisans', 50000, 200000, 2, 'nj-7artisans-10mm.jpg', 'Lensa ultra-wide fisheye 185° full-frame untuk efek visual kreatif, arsitektur, dan olahraga ekstrem.', ['Focal Length' => '10 mm Fisheye', 'Aperture' => 'f/2.8', 'Angle of View' => '185° Diagonal'], ['Lensa 7Artisans 10mm f/2.8 II', 'Front & Rear Cap', 'Pouch'], 4.8, 41],
            ['dji-rs3', 'DJI RS 3 Pro (Gimbal Stabilizer)', 'rental', 'kamera', 'Gimbal', 'DJI', 200000, 500000, 2, 'gimbal.jpg', 'Stabilizer 3-axis karbon untuk pergerakan kamera sinematik yang presisi.', ['Payload' => '4.5 kg', 'Stabilization' => '3-Axis Motorized', 'Baterai' => '12 Jam'], ['Gimbal DJI RS 3 Pro', 'BG30 Battery Grip', 'Quick-Release Plate', 'Tripod Mini', 'Hardcase'], 4.8, 54],
            ['dji-pocket-4p', 'DJI Osmo Pocket Creator Combo', 'rental', 'kamera', 'Action Cam', 'DJI', 200000, 500000, 3, 'nj-dji-pocket.jpg', 'Kamera gimbal saku 3-axis 4K dari Nosandjayo lengkap dengan wireless mic untuk vlogging, travel, dan konten kreator.', ['Sensor' => 'CMOS 4K 60fps', 'Stabilisasi' => 'Gimbal Mekanis 3-Axis', 'Audio' => 'DJI Wireless Mic Transmitter'], ['Unit DJI Osmo Pocket', 'Wireless Mic + Windscreen', 'Mini Tripod & Do-It-All Handle', 'Protective Cover & Tas'], 4.9, 134],
            ['dji-osmo-360-ii', 'DJI Osmo 360 II Action Camera', 'rental', 'kamera', 'Action Cam', 'DJI', 200000, 500000, 2, 'nj-dji-osmo360.jpg', 'Kamera aksi panorama & horizon-steady untuk rekaman motoran, olahraga outdoor, dan sudut pandang imersif.', ['Resolusi' => '4K HDR / Panorama', 'Stabilisasi' => 'RockSteady & HorizonSteady', 'Waterproof' => 'Tahan Air & Guncangan'], ['Unit Kamera DJI Osmo', '2x Baterai Extreme', 'Invisible Selfie Stick / Mount', 'Hardcase'], 4.9, 76],
            ['dji-action-6', 'DJI Osmo Action 4K Waterproof', 'rental', 'kamera', 'Action Cam', 'DJI', 150000, 400000, 3, 'nj-dji-action.jpg', 'Action cam dual-screen tahan air dengan warna 10-bit D-Log M untuk diving, touring, dan petualangan alam.', ['Video' => '4K 120fps Ultra-Wide 155°', 'Layar' => 'Dual Full-Color Touchscreen', 'Baterai' => 'Fast Charging Extreme Battery'], ['Unit DJI Action', 'Protective Frame', '2x Baterai + Charging Case', 'Mounting Adapter'], 4.9, 92],
            ['dji-mavic-air-2s', 'Drone DJI Mavic Air 2S Fly More Combo', 'rental', 'kamera', 'Drone', 'DJI', 600000, 1500000, 2, 'nj-mavic-air2s.jpg', 'Drone profesional dengan sensor 1-inci 20MP dan video 5.4K untuk pemetaan maupun dokumentasi udara sinematik.', ['Sensor' => '1-Inch CMOS 20 MP', 'Video' => '5.4K 30fps / 4K 60fps', 'Transmisi' => 'O3 (OcuSync 3.0) 12 km'], ['Aircraft DJI Air 2S', 'Remote Controller RC-N1', '3x Intelligent Flight Battery', 'Charging Hub & ND Filters', 'Tas Bahu DJI'], 4.9, 67],
            ['dji-mavic-air-2', 'Drone DJI Mavic Air 2 Combo', 'rental', 'kamera', 'Drone', 'DJI', 500000, 1200000, 2, 'nj-mavic-air2.jpg', 'Drone lipat 48MP dengan perekaman 4K 60fps dan waktu terbang hingga 34 menit per baterai.', ['Foto' => '48 MP Quad Bayer', 'Video' => '4K 60fps HDR', 'Flight Time' => 'Hingga 34 Menit / Baterai'], ['Unit DJI Mavic Air 2', 'Remote Controller', '3x Baterai Intelligent', 'Charger Hub & Tas'], 4.8, 53],
            ['monitor-atomos-ninja-v', 'Monitor Atomos Ninja V 5" 4K Recorder', 'rental', 'kamera', 'Monitor', 'Atomos', 175000, 500000, 2, 'nj-atomos-ninjav.jpg', 'Field monitor HDR 5 inci 1000nit sekaligus perekam Apple ProRes / RAW melalui HDMI untuk produksi video serius.', ['Layar' => '5.2" 1000nit Daylight Viewable HDR', 'Recording' => '4K 60p ProRes & DNxHR', 'I/O' => 'HDMI 2.0 In & Loop-Out'], ['Monitor Atomos Ninja V', '2x Baterai NP-F750', 'Charger', 'Magic Arm / Hotshoe Mount', 'Kabel HDMI'], 4.9, 49],
            ['trigger-godox-x3', 'Trigger Godox X3 Touchscreen TTL', 'rental', 'kamera', 'Aksesoris', 'Godox', 50000, 150000, 3, 'nj-godox-x3.jpg', 'Trigger flash wireless generasi terbaru dengan layar OLED touchscreen dan baterai lithium internal USB-C.', ['Layar' => 'OLED Touchscreen', 'Sistem' => 'Godox 2.4GHz Wireless X', 'Fitur' => 'TTL, HSS 1/8000s, TCM'], ['Unit Trigger Godox X3', 'Kabel Charging USB-C', 'Pouch Penyimpanan'], 4.9, 44],

            // === PILAR 2: RENTAL LIVESTREAMING, AUDIO & LIGHTING (Nosandjayo + Katalog Utama) ===
            ['atem-mini', 'Blackmagic ATEM Mini Pro', 'rental', 'livestreaming', 'Switcher', 'Blackmagic', 250000, 750000, 2, 'switcher.jpg', 'Video switcher 4-input HDMI untuk siaran langsung multicam profesional.', ['Input' => '4x HDMI', 'Output' => 'USB-C Webcam & HDMI Multiview', 'Streaming' => 'Direct RTMP Ethernet'], ['Unit ATEM Mini Pro', 'Adaptor Daya', 'Kabel USB-C', '2x Kabel HDMI'], 4.9, 82],
            ['accsoon-cine-view-master-4k', 'Accsoon CineView Master 4K Wireless Video', 'rental', 'livestreaming', 'Transmitter', 'Accsoon', 175000, 500000, 2, 'nj-accsoon-4k.jpg', 'Transmitter & receiver video wireless tri-band (2.4GHz + 5GHz + 6GHz) resolusi 4K60 dengan latensi ultra-rendah untuk multicam live.', ['Resolusi' => '4K 60fps End-to-End', 'Frekuensi' => 'Tri-Band 2.4G + 5G + 6GHz', 'Input/Output' => '3G-SDI & HDMI'], ['1x Transmitter + 1x Receiver', '4x Baterai NP-F', 'Charger', 'Cold Shoe Mount & Kabel HDMI/SDI', 'Hardcase'], 4.9, 61],
            ['rode-wireless', 'RØDE Wireless GO II (Dual Mic)', 'rental', 'livestreaming', 'Audio', 'RØDE', 120000, 350000, 3, 'microphone.jpg', 'Mikrofon nirkabel dual-channel jernih untuk wawancara dan livestream.', ['Channels' => '2 Transmitter + 1 Receiver', 'Range' => '200m Line of Sight', 'Internal Rec' => 'On-board recording'], ['2x Transmitter', '1x Receiver', '3x Fur Windshield', 'Kabel TRS & USB-C', 'Pouch'], 4.9, 110],
            ['dji-mic-3', 'DJI Mic Wireless Dual-Channel Kit', 'rental', 'livestreaming', 'Audio', 'DJI', 150000, 400000, 3, 'nj-dji-mic3.jpg', 'Sistem mikrofon wireless dual-transmitter dengan charging case, perekaman internal 32-bit float, dan noise cancelling.', ['Transmitter' => '2x TX + 1x RX + Charging Case', 'Jarak Transmisi' => 'Hingga 250m', 'Fitur' => 'Intelligent Noise Cancelling & Internal Rec'], ['2x Transmitter DJI Mic', '1x Receiver Touchscreen', 'Charging Case', 'Adapter Lightning, USB-C & Kabel TRS', '2x Windscreen'], 4.9, 98],
            ['mixer-10-channel', 'Audio Mixer 10 Channel Live Broadcast', 'rental', 'livestreaming', 'Audio', 'Nosandjayo Audio', 50000, 200000, 3, 'nj-mixer-10ch.jpg', 'Mixer audio 10 channel dengan phantom power +48V, DSP reverb effect, dan koneksi USB interface untuk webinar dan live musik.', ['Channel' => '10 Channel Input (XLR / TRS)', 'Phantom Power' => '+48V Condenser Ready', 'Interface' => 'USB Audio & Bluetooth'], ['Unit Mixer 10 Channel', 'Adaptor Daya', 'Kabel Audio Output'], 4.8, 72],
            ['rexus-hdmi-capture-card-4k', 'Rexus HDMI Video Capture Card 4K', 'rental', 'livestreaming', 'Switcher', 'Rexus', 20000, 100000, 5, 'nj-capture-4k.jpg', 'Capture card HDMI ke USB 3.0 dengan HDMI Loop-Out untuk menghubungkan kamera mirrorless/DSLR ke OBS Studio dan Zoom.', ['Input' => 'HDMI 4K 60Hz + Loop-Out', 'Output' => 'USB 3.0 / Type-C 1080p 60fps', 'Kompatibilitas' => 'OBS, vMix, Zoom, YouTube Live'], ['Unit Rexus Capture Card', 'Kabel USB 3.0', 'Kabel HDMI'], 4.8, 104],
            ['mic-set-stand', 'Mic Condenser Set + Boom Stand Podcast', 'rental', 'livestreaming', 'Audio', 'Nosandjayo Audio', 20000, 100000, 4, 'nj-mic-stand.jpg', 'Paket mikrofon condenser jernih lengkap dengan stand meja / boom arm dan pop filter untuk podcast, dubbing, dan webinar.', ['Tipe' => 'Cardioid Condenser Microphone', 'Stand' => 'Adjustable Boom Arm / Desk Stand'], ['Unit Mikrofon', 'Stand & Holder', 'Kabel XLR / Jack Audio'], 4.8, 65],
            ['stream-light', 'Godox SL60W LED Studio Light', 'rental', 'livestreaming', 'Lighting', 'Godox', 85000, 250000, 3, 'gimbal.jpg', 'Pencahayaan kontinyu daylight 5600K dengan softbox untuk studio dan event.', ['Power' => '60 W LED', 'Color Temp' => '5600K ± 200K', 'Mount' => 'Bowens'], ['Lampu Godox SL60W', 'Light Stand 2m', 'Softbox Octa', 'Kabel Power'], 4.8, 64],
            ['godox-ml-100-r', 'Godox ML100R RGB Portable LED Light', 'rental', 'livestreaming', 'Lighting', 'Godox', 100000, 300000, 3, 'nj-godox-ml100r.jpg', 'Lampu video LED 100W full-color RGB ringkas dan bertenaga dengan kontrol aplikasi Bluetooth dan efek pencahayaan FX.', ['Daya' => '100 W RGBWW', 'CCT' => '1800K – 10000K + Full RGB', 'CRI / TLCI' => '95+ / 95+'], ['Unit Godox ML100R', 'Reflector Lens', 'Adaptor Daya', 'Light Stand', 'Tas Penyimpanan'], 4.9, 57],
            ['godox-bp-se-85-kit', 'Godox Softbox Parabolic BP SE-85 Kit', 'rental', 'livestreaming', 'Lighting', 'Godox', 100000, 300000, 2, 'nj-godox-softbox.jpg', 'Paket lampu studio + parabolic softbox 85cm untuk pencahayaan wawancara dan livestreaming yang lembut serta merata.', ['Diameter Softbox' => '85 cm Parabolic', 'Mount' => 'Bowens / Godox Mount'], ['Lampu LED Studio', 'Parabolic Softbox SE-85 + Diffuser', 'Light Stand Kokoh', 'Tas Kit'], 4.9, 48],

            // === PILAR 3: RENTAL CAMPING, GLAMPING & POWER STATION (Nosandjayo + Katalog Utama) ===
            ['naturehike-cloud', 'Tenda Naturehike 4P (Rental Camping)', 'rental', 'camping', 'Tenda', 'Naturehike', 75000, 200000, 4, 'tent.jpg', 'Tenda double-layer tahan cuaca untuk kemah nyaman hingga 4 orang.', ['Capacity' => '4 Orang', 'Waterproof' => 'PU 3000mm', 'Frame' => 'Aluminium Alloy'], ['Inner & Flysheet Tenda', 'Frame Aluminium', 'Pasak & Tali Angin', 'Footprint / Groundsheet'], 4.9, 94],
            ['alltrek-tenda-otomatis-peak-villa', 'ALLTREK Tenda Otomatis Peak Villa Glamping', 'rental', 'camping', 'Glamping', 'ALLTREK', 450000, 1000000, 2, 'nj-alltrek-villa.jpg', 'Tenda glamping kabin otomatis ukuran besar model Peak Villa dari Nosandjayo dengan kanopi teras luas untuk kemah keluarga mewah.', ['Kapasitas' => '5–8 Orang (Kabin Glamping)', 'Mekanisme' => 'Tiang Otomatis Teleskopik Cepat Pasang', 'Waterproof' => 'Oxford PU3000mm + UV Protection'], ['Tenda Utama ALLTREK Peak Villa', 'Tiang Kanopi Teras', 'Pasak Baja & Guyline', 'Tas Carry Glamping'], 4.9, 83],
            ['tenda-great-outdoor-java', 'Tenda Great Outdoor × Java 5-6 Orang 2 Layer', 'rental', 'camping', 'Tenda', 'Great Outdoor', 70000, 200000, 4, 'nj-tenda-java.jpg', 'Tenda dome kapasitas besar 5–6 orang dengan 2 layer tahan hujan dan teras depan untuk penyimpanan sepatu/alat masak.', ['Kapasitas' => '5–6 Orang', 'Layer' => 'Double Layer Waterproof', 'Ventilasi' => '2 Pintu + Mesh Anti-Serangga'], ['Inner & Flysheet Tenda Java', 'Set Frame & Pasak', 'Tali Pengikat & Tas'], 4.9, 112],
            ['tenda-nsm-4-5-orang', 'Tenda NSM 4-5 Orang Double Layer', 'rental', 'camping', 'Tenda', 'NSM Outdoor', 50000, 150000, 5, 'nj-tenda-nsm.jpg', 'Tenda camping 4–5 orang hemat, ringan, dan mudah didirikan untuk kemah pantai, danau, atau perbukitan.', ['Kapasitas' => '4–5 Orang', 'Layer' => '2 Layer Anti-Hujan'], ['Inner & Outer Tenda NSM', 'Frame Fiberglass', 'Pasak & Tas Tenda'], 4.8, 128],
            ['bluetti-eb3a', 'Bluetti EB3A Power Station 600W / 268Wh', 'rental', 'camping', 'Power Station', 'Bluetti', 250000, 750000, 2, 'nj-bluetti-eb3a.jpg', 'Portable power station LiFePO4 600W (1200W surge) dengan stopkontak AC 220V, USB-C 100W, dan wireless charging untuk glamping & syuting outdoor.', ['Kapasitas Baterai' => '268.8 Wh LiFePO4', 'Output AC' => '600W Pure Sine Wave (1200W Surge)', 'Port' => 'AC 220V, USB-C 100W, USB-A, DC 12V, Wireless Pad'], ['Unit Bluetti EB3A', 'Kabel AC Fast Charging', 'Tas Pelindung'], 4.9, 74],
            ['cooler-box-26l', 'Cooler Box 26L Glamping & Piknik', 'rental', 'camping', 'Glamping', 'Nosandjayo Glamping', 100000, 250000, 3, 'nj-cooler-26l.jpg', 'Kotak pendingin 26 liter berinsulasi tebal untuk menjaga minuman, daging BBQ, dan bahan makanan tetap segar selama kemah.', ['Kapasitas' => '26 Liter', 'Daya Tahan Dingin' => 'Hingga 24–48 Jam (dengan Ice Pack)'], ['Cooler Box 26L Bersih', '2x Ice Pack Beku'], 4.9, 56],
            ['kasur-angin', 'Kasur Angin Glamping Double + Pompa', 'rental', 'camping', 'Glamping', 'Bestway / Intex', 100000, 250000, 3, 'nj-kasur-angin.jpg', 'Kasur angin beludru empuk ukuran double lengkap dengan pompa untuk kenyamanan tidur setara hotel di dalam tenda.', ['Ukuran' => 'Double / Queen (2 Orang)', 'Permukaan' => 'Flocked Velvet Lembut'], ['Kasur Angin Double', 'Pompa Pengisi Angin', 'Tas Penyimpanan'], 4.9, 69],
            ['eiger-carrier', 'Eiger Carrier Rhinos 60L', 'rental', 'camping', 'Carrier', 'Eiger', 50000, 150000, 4, 'backpack.jpg', 'Tas gunung ergonomis dengan backsystem nyaman untuk ekspedisi akhir pekan.', ['Capacity' => '60 Liter', 'Raincover' => 'Termasuk', 'Material' => 'Nylon Ripstop'], ['Carrier 60L', 'Raincover Original'], 4.8, 71],
            ['hydropack', 'Tas Hydropack Trail & Outdoor', 'rental', 'camping', 'Carrier', 'Nosandjayo Outdoor', 50000, 150000, 4, 'nj-hydropack.jpg', 'Rompi tas hydropack ringan dan pas di badan untuk trail running, summit attack, dan bersepeda lintas alam.', ['Model' => 'Vest Hydropack Ergonomis', 'Material' => 'Breathable Mesh & Nylon'], ['Unit Tas Hydropack Bersih'], 4.8, 47],
            ['kompor-portable', 'Kompor Portable Camping + Koper', 'rental', 'camping', 'Alat Masak', 'Nosandjayo Outdoor', 50000, 150000, 5, 'nj-kompor.jpg', 'Kompor gas kaleng portable dengan pemantik piezo elektrik dan koper plastik rapi, praktis untuk masak & grill di alam.', ['Bahan Bakar' => 'Gas Kaleng Butane (Hi-Cook)', 'Fitur' => 'Windshield & Piezo Ignition'], ['Kompor Portable', 'Koper Hardcase'], 4.9, 136],
            ['camp-sleeping', 'Sleeping Bag Polar Mummy', 'rental', 'camping', 'Perlengkapan', 'Consina', 30000, 100000, 6, 'backpack.jpg', 'Kantong tidur hangat dan bersih untuk istirahat maksimal di alam terbuka.', ['Type' => 'Mummy Polar', 'Comfort Temp' => '10–15 °C'], ['Sleeping Bag', 'Compression Stuff Sack'], 4.9, 115],
            ['kursi-dan-meja', 'Set Kursi & Meja Lipat Outdoor', 'rental', 'camping', 'Glamping', 'Nosandjayo Outdoor', 25000, 100000, 8, 'nj-kursi-meja.jpg', 'Set meja dan kursi lipat portable dengan sarung jinjing untuk santai sore di pantai, bukit, atau perkemahan.', ['Rangka' => 'Baja Ringan & Kain Oxford 600D', 'Portabilitas' => 'Lipat Instan + Tas Jinjing'], ['Meja Lipat Outdoor', 'Kursi Lipat Outdoor', 'Tas Sarung'], 4.9, 164],
            ['nesting-set-teko', 'Nesting Cooking Set + Teko Camping', 'rental', 'camping', 'Alat Masak', 'Nosandjayo Outdoor', 25000, 100000, 6, 'nj-nesting.jpg', 'Paket panci masak aluminium anodize anti-lengket lengkap dengan penggorengan dan teko air untuk seduh kopi di gunung.', ['Material' => 'Hard Anodized Aluminium', 'Isi Set' => 'Panci, Wajan, Teko, Mangkok & Sendok Lipat'], ['1 Set Nesting + Teko', 'Jaring Penyimpanan'], 4.9, 108],
            ['trekking-pole', 'Trekking Pole Aluminium Teleskopik', 'rental', 'camping', 'Perlengkapan', 'Nosandjayo Outdoor', 15000, 75000, 8, 'nj-trekking-pole.jpg', 'Tongkat pendakian teleskopik 3-segmen dengan sistem pengunci kuat dan pegas anti-shock untuk menjaga tumpuan lutut.', ['Material' => 'Aluminium Alloy', 'Panjang' => 'Adjustable 65–135 cm'], ['1 Unit Trekking Pole', 'Rubber Tip & Mud Basket'], 4.8, 93],

            // === PILAR 4: PENJUALAN PRODUK, AKSESORIS MARKETPLACE & MERCHANDISE (Nosandjayo + Shopee/Tokopedia Official) ===
            ['sandisk-128', 'Memory Card SanDisk 64GB Extreme Pro', 'sale', 'produk', 'Aksesoris', 'SanDisk', 215000, 0, 20, 'memory.jpg', 'Kartu memori SDXC UHS-I berkecepatan tinggi 200MB/s untuk foto RAW dan video 4K.', ['Capacity' => '64 GB', 'Speed' => 'Up to 200 MB/s Read, V30 U3', 'Garansi' => 'Resmi Original'], ['Kartu Memori SanDisk 64GB', 'Kemasan Segel Resmi'], 4.9, 322],
            ['battery-npfz100', 'Baterai Sony NP-FZ100 (Original)', 'sale', 'produk', 'Kamera', 'Sony', 1250000, 0, 12, 'battery.jpg', 'Baterai InfoLITHIUM seri Z original untuk Sony Alpha A7 III, A7 IV, FX3, dan A6700.', ['Capacity' => '2280 mAh / 16.4 Wh', 'Compatibility' => 'Sony Alpha Series'], ['Baterai Sony NP-FZ100 Original', 'Kemasan Resmi'], 4.9, 97],
            ['camera-strap', 'Peak Strap Quick-Release Everyday', 'sale', 'produk', 'Aksesoris', 'GearKita', 185000, 0, 15, 'lens.jpg', 'Strap kamera nyaman dengan anchor quick-release yang kuat dan aman.', ['Material' => 'Seatbelt Nylon Webbing', 'Load Rating' => 'Hingga 50 kg'], ['Camera Strap', '4x Anchor Connectors'], 4.8, 58],
            ['tshirt-culture-nosandjayo', 'T-Shirt Culture Ala Nosandjayo (Original Merch)', 'sale', 'produk', 'Merchandise', 'Nosandjayo', 150000, 0, 25, 'nj-tshirt-culture.jpg', 'Kaos edisi spesial "Culture Ala Nosandjayo" berbahan katun combed premium yang adem dan nyaman untuk aktivitas lapangan maupun harian.', ['Material' => '100% Cotton Combed 24s Premium', 'Sablon' => 'Plastisol High Density Tahan Cuci', 'Ukuran' => 'M / L / XL / XXL'], ['1x T-Shirt Culture Ala Nosandjayo', 'Sticker Pack & Ziplock Bag'], 4.9, 145],
            ['kaos-pejalan-nosandjayo', 'Kaos Pejalan Ala Nosandjayo Outdoor Edition', 'sale', 'produk', 'Merchandise', 'Nosandjayo', 100000, 0, 30, 'nj-kaos-pejalan.jpg', 'Merchandise resmi Kaos Pejalan Nosandjayo untuk para petualang, pendaki, dan kreator Sulawesi Tengah.', ['Material' => 'Cotton Combed Breathable', 'Ukuran' => 'M / L / XL'], ['1x Kaos Pejalan Nosandjayo', 'Kemasan Resmi'], 4.9, 118],
            ['sandisk-extreme-128gb', 'SanDisk Extreme PRO SDXC 128GB 200MB/s V30', 'sale', 'produk', 'Aksesoris', 'SanDisk', 349000, 0, 24, 'memory.jpg', 'Kartu memori best-seller e-commerce (Shopee Mall / Tokopedia Official) kapasitas 128GB untuk perekaman 4K UHD tanpa frame drop.', ['Kapasitas' => '128 GB SDXC UHS-I', 'Kecepatan' => 'Read 200 MB/s · Write 90 MB/s (V30 U3)', 'Garansi' => 'Resmi Datascrip / Astrindo'], ['1x SanDisk Extreme Pro 128GB Segel', 'Kode Lisensi RescuePRO Deluxe'], 4.9, 412],
            ['ulanzi-vl49-rgb', 'Ulanzi VL49 RGB Mini LED Video Light 2000mAh', 'sale', 'produk', 'Lighting', 'Ulanzi', 165000, 0, 18, 'nj-godox-ml100r.jpg', 'Lampu LED pocket RGB favorit kreator Shopee & Tokopedia dengan 3 cold shoe mount, magnet belakang, dan baterai isi ulang USB-C.', ['Baterai' => '2000 mAh Internal (USB Type-C)', 'Warna' => '2500K–9000K + 360° Full RGB', 'CRI' => '95+'], ['1x Ulanzi VL49 RGB', 'Kabel USB Type-C', 'Buku Panduan'], 4.9, 286],
            ['vsgo-cleaning-kit', 'VSGO Camera & Lens Cleaning Kit 7-in-1', 'sale', 'produk', 'Aksesoris', 'VSGO', 145000, 0, 22, 'camera.jpg', 'Paket pembersih kamera & lensa lengkap best-seller marketplace dengan Hurricane Air Blower, Lens Pen, cairan optik bebas alkohol, dan kain microfiber.', ['Isi Paket' => '7-in-1 Professional Optical Care', 'Keamanan' => 'Bebas Alkohol — Aman untuk Coating Lensa'], ['Air Blower', 'Lens Cleaning Pen', 'Lens Cleaner 30ml', 'Microfiber Cloth & Wet Wipes', 'Pouch Travel'], 4.9, 230],
            ['kingma-dual-charger', 'KingMa Dual LCD USB-C Charger (Sony FZ100 / Canon LP-E6)', 'sale', 'produk', 'Aksesoris', 'KingMa', 175000, 0, 16, 'battery.jpg', 'Charger dual-slot dengan layar indikator LCD bisa diisi lewat powerbank, laptop, atau adaptor USB-C saat liputan luar ruang.', ['Input' => 'USB Type-C & Micro USB 5V/2.1A', 'Slot' => '2 Baterai Simultan dengan Layar LCD'], ['1x Unit Dual Charger KingMa', 'Kabel USB Type-C', 'Box Original'], 4.8, 174],
            ['gas-portable-butane', 'Tabung Gas Kaleng Portable Butane 230g (Baru)', 'sale', 'produk', 'Outdoor', 'Hi-Cook / Tokai', 28000, 0, 50, 'nj-kompor.jpg', 'Tabung gas butane baru dan bersegel untuk kompor portable camping, torch BBQ, dan kegiatan masak outdoor.', ['Berat Bersih' => '230 gram Liquefied Butane', 'Kondisi' => '100% Baru & Bersegel Resmi (Bukan Refill)'], ['1x Kaleng Gas Butane 230g Baru'], 4.9, 510],
            ['kff-uv-filter-67mm', 'K&F Concept Nano-X MCUV Filter Lensa (67mm / 77mm)', 'sale', 'produk', 'Aksesoris', 'K&F Concept', 189000, 0, 20, 'nj-rf-28-70.jpg', 'Filter pelindung optik lensa multi-coated 28-layer tahan gores dan cipratan air dari official store e-commerce.', ['Coating' => '28-Layer Nano Multi-Resistant', 'Frame' => 'Ultra-Slim CNC Aluminium'], ['1x Filter Lensa K&F Concept', 'Kotak Pelindung & Kain Microfiber'], 4.9, 195],
            ['headlamp-outdoor-rechargeable', 'Headlamp LED Camping USB-C Waterproof IPX4', 'sale', 'produk', 'Outdoor', 'Naturehike / Eiger', 95000, 0, 35, 'nj-hydropack.jpg', 'Lampu kepala pendakian super terang dengan baterai isi ulang USB-C, mode cahaya merah darurat, dan sensor gerak.', ['Brightness' => '350 Lumens Dual-Beam', 'Baterai' => 'Rechargeable Lithium USB-C', 'Waterproof' => 'IPX4 Tahan Hujan'], ['1x Headlamp LED Outdoor', 'Strap Kepala Elastis', 'Kabel USB-C'], 4.9, 264],

            // === PILAR 5: JASA SERVICE, CLEANING & KALIBRASI ===
            ['sensor-cleaning', 'Cleaning & Maintenance Kamera / Lensa', 'service', 'service', 'Cleaning', 'GearKita', 150000, 0, 0, 'camera.jpg', 'Pembersihan sensor, optik lensa, dan bodi kamera secara menyeluruh oleh teknisi.', ['Layanan' => 'Cleaning & Maintenance', 'Persetujuan' => 'Estimasi biaya dikonfirmasi sebelum tindakan'], ['Pemeriksaan Awal', 'Pembersihan Sensor & Optik', 'Laporan Kondisi Akhir'], 4.9, 89],
            ['camera-repair', 'Service, Perbaikan & Kalibrasi Alat', 'service', 'service', 'Perbaikan', 'GearKita', 100000, 0, 0, 'camera.jpg', 'Perbaikan shutter, tombol, autofokus, audio, dan kalibrasi alat produksi.', ['Layanan' => 'Service & Perbaikan', 'Biaya Final' => 'Sesuai estimasi yang disetujui pelanggan'], ['Diagnosis Teknisi', 'Rincian Estimasi Biaya', 'Garansi Pengerjaan'], 4.9, 63],
            ['drone-gimbal-calibration', 'Kalibrasi & Perbaikan Gimbal / Drone DJI', 'service', 'service', 'Kalibrasi', 'GearKita', 175000, 0, 0, 'nj-mavic-air2s.jpg', 'Penanganan motor gimbal miring, kalibrasi IMU/kompas drone DJI, penggantian kabel fleksibel, dan uji terbang.', ['Layanan' => 'Kalibrasi & Servis Gimbal / Drone', 'Persetujuan' => 'Pengerjaan dimulai setelah estimasi disetujui'], ['Pengecekan Diagnostik', 'Kalibrasi Sensor & Motor', 'Uji Fungsi & Garansi Servis'], 4.9, 46],
        ];

        foreach ($products as $i => $r) {
            [$id, $name, $kind, $category, $subcategory, $brand, $price, $deposit, $stock, $image, $description, $specs, $contents, $rating, $reviewCount] = $r;
            $p = compact('id', 'name', 'kind', 'category', 'subcategory', 'brand', 'price', 'deposit', 'image', 'description', 'specs', 'contents', 'rating', 'reviewCount');
            $p += [
                'images'      => [$image],
                'features'    => ['Unit Terawat', 'Siap Pakai', 'Support Teknis', 'Ambil / Antar*'],
                'condition'   => 'Unit terawat & siap pakai — diperiksa sebelum serah terima',
                'active'      => true,
                'unitCount'   => $kind === 'rental' ? $stock : 0,
                'stock'       => $kind === 'sale' ? $stock : 0,
                'isPackage'   => false,
                'sort'        => $i,
            ];
            $put('products', $p);
            if ($kind === 'rental') {
                for ($n = 1; $n <= $stock; $n++) {
                    $put('units', [
                        'id'        => $id . '-unit-' . $n,
                        'productId' => $id,
                        'serial'    => strtoupper($id) . '-' . str_pad((string)$n, 3, '0', STR_PAD_LEFT),
                        'status'    => 'available',
                        'condition' => 'Baik — Siap Sewa',
                    ]);
                }
            }
        }

        $packages = [
            ['creator-kit', 'Paket Kamera & Lensa Creator Pro', 'kamera', 'Kamera', 520000, 1500000, 'camera.jpg', [['productId' => 'sony-a7-iv', 'quantity' => 1], ['productId' => 'sony-24-70', 'quantity' => 1]], ['Sony A7 IV (Body Only)', 'Lensa Sony FE 24-70mm f/2.8 GM', '2x Baterai & Charger'], 4.9, 44],
            ['streaming-kit', 'Paket Live Event Hemat (Switcher + Audio + Light)', 'livestreaming', 'Switcher', 390000, 1000000, 'switcher.jpg', [['productId' => 'atem-mini', 'quantity' => 1], ['productId' => 'rode-wireless', 'quantity' => 1], ['productId' => 'stream-light', 'quantity' => 1]], ['ATEM Mini Pro Switcher', 'RØDE Wireless GO II', 'Godox SL60W Studio Light'], 4.9, 51],
            ['camping-kit', 'Paket Camping Lengkap (Tenda 4P + 2 Sleeping Bag)', 'camping', 'Tenda', 120000, 350000, 'tent.jpg', [['productId' => 'naturehike-cloud', 'quantity' => 1], ['productId' => 'camp-sleeping', 'quantity' => 2]], ['Tenda Naturehike 4P', '2x Sleeping Bag Polar'], 4.9, 78],
            ['paket-chef-dadakan', 'Paket Chef Dadakan Nosandjayo (Kompor + Nesting + Meja Kursi)', 'camping', 'Alat Masak', 70000, 200000, 'nj-paket-chef.jpg', [['productId' => 'kompor-portable', 'quantity' => 1], ['productId' => 'nesting-set-teko', 'quantity' => 1], ['productId' => 'kursi-dan-meja', 'quantity' => 1]], ['Kompor Portable + Koper', 'Nesting Set + Teko', 'Set Meja & Kursi Lipat'], 4.9, 65],
            ['paket-nongki-4', 'Paket Nongki Outdoor 4 Orang (Meja Lipat + 4 Kursi + Kompor)', 'camping', 'Glamping', 80000, 200000, 'nj-paket-nongki.jpg', [['productId' => 'kursi-dan-meja', 'quantity' => 2], ['productId' => 'kompor-portable', 'quantity' => 1]], ['Meja Lipat Outdoor', '4x Kursi Lipat Santai', 'Kompor Portable Camping'], 4.9, 89],
        ];

        foreach ($packages as $i => $r) {
            [$id, $name, $category, $subcategory, $price, $deposit, $image, $components, $contents, $rating, $reviewCount] = $r;
            $put('products', [
                'id'          => $id,
                'name'        => $name,
                'kind'        => 'rental',
                'category'    => $category,
                'subcategory' => $subcategory,
                'brand'       => 'GearKita × Nosandjayo',
                'price'       => $price,
                'deposit'     => $deposit,
                'stock'       => 0,
                'image'       => $image,
                'images'      => [$image],
                'description' => 'Paket bundling hemat siap pakai dari katalog Nosandjayo & GearKita. Ketersediaan dihitung otomatis dari komponen unit fisik.',
                'specs'       => ['Jenis' => 'Paket Bundling Rental', 'Durasi' => 'Harian Kalender Inklusif'],
                'features'    => ['Unit Terawat', 'Setup Siap Pakai', 'Support Tim', 'Ambil / Antar*'],
                'contents'    => $contents,
                'condition'   => 'Komponen diperiksa lengkap sebelum serah terima',
                'active'      => true,
                'unitCount'   => 0,
                'isPackage'   => true,
                'components'  => $components,
                'rating'      => $rating,
                'reviewCount' => $reviewCount,
                'sort'        => 100 + $i,
            ]);
        }
        }

        foreach ([
            ['kamera', 'Rental Kamera', 'Sewa kamera, lensa, gimbal, action cam & drone'],
            ['livestreaming', 'Rental Livestreaming', 'Sewa switcher, wireless video, audio & lighting'],
            ['camping', 'Rental Camping & Glamping', 'Sewa tenda, glamping, power station & alat masak'],
            ['service', 'Jasa Service', 'Perbaikan, perawatan & kalibrasi alat'],
            ['produk', 'Penjualan Produk', 'Kamera, aksesoris marketplace & merchandise resmi'],
        ] as $r) {
            $put('categories', ['id' => $r[0], 'name' => $r[1], 'description' => $r[2], 'active' => true]);
        }

        if (!$emptyItems) {
            $promos = [
                ['id' => 'promo-rental-30', 'code' => 'RENTAL30', 'title' => 'Diskon Rental s.d. 30% — Kamera, Lensa & Drone Pilihan', 'kind' => 'percent', 'discount' => 30, 'startsAt' => '2026-01-01', 'endsAt' => '2027-12-31', 'active' => true],
                ['id' => 'promo-live-hemat', 'code' => 'LIVEEVENT', 'title' => 'Paket Live Event Hemat — Switcher, Accsoon 4K & DJI Mic', 'kind' => 'fixed', 'discount' => 65000, 'startsAt' => '2026-01-01', 'endsAt' => '2027-12-31', 'active' => true],
                ['id' => 'promo-camping-50k', 'code' => 'CAMPING50K', 'title' => 'Paket Kemping & Nongki Mulai Rp50.000/hari — Siap Akhir Pekan', 'kind' => 'fixed', 'discount' => 25000, 'startsAt' => '2026-01-01', 'endsAt' => '2027-12-31', 'active' => true],
            ];
            foreach ($promos as $pr) {
                $put('promos', $pr);
            }

            $sampleReviews = [
                ['id' => 'rev-1', 'productId' => 'sony-a7-iv', 'orderId' => 'GK-DEMO01', 'userId' => 'demo-customer', 'userName' => 'Budi Pratama', 'rating' => 5, 'comment' => 'Unit kamera sangat bersih, sensor mulus, baterai awet seharian untuk liputan.', 'createdAt' => gk_now()],
                ['id' => 'rev-2', 'productId' => 'canon-rp', 'orderId' => 'GK-DEMO02', 'userId' => 'demo-customer', 'userName' => 'Rizky Saputra', 'rating' => 5, 'comment' => 'Sewa Canon RP & lensa RF di Nosandjayo/GearKita Palu mantap, unit terawat dan pelayanan ramah.', 'createdAt' => gk_now()],
                ['id' => 'rev-3', 'productId' => 'alltrek-tenda-otomatis-peak-villa', 'orderId' => 'GK-DEMO03', 'userId' => 'demo-customer', 'userName' => 'Andi Kurniawan', 'rating' => 5, 'comment' => 'Tenda glamping Peak Villa bersih, wangi, dan mudah dipasang bareng keluarga di akhir pekan!', 'createdAt' => gk_now()],
            ];
            foreach ($sampleReviews as $rv) {
                $put('reviews', $rv);
            }
        }

        if (gk_demo()) {
            $put('users', [
                'id'                 => 'demo-admin',
                'name'               => 'Admin GearKita',
                'email'              => 'admin@gearkita.local',
                'phone'              => '085298710997',
                'role'               => 'admin',
                'passwordHash'       => password_hash('GearKita!2026', PASSWORD_DEFAULT),
                'verificationStatus' => 'verified',
                'address'            => 'Jl. Suprapto No. 26, Besusu Tengah, Palu Timur, Kota Palu, Sulawesi Tengah',
                'active'             => true,
                'favorites'          => [],
                'createdAt'          => gk_now(),
                'demoIdentity'       => true,
            ]);
            $put('users', [
                'id'                 => 'demo-customer',
                'name'               => 'Budi Pratama',
                'email'              => 'pelanggan@gearkita.local',
                'phone'              => '081234567890',
                'role'               => 'customer',
                'passwordHash'       => password_hash('GearKita!2026', PASSWORD_DEFAULT),
                'verificationStatus' => 'verified',
                'nikMasked'          => '************0001',
                'birthDate'          => '2000-08-12',
                'address'            => 'Jl. Mawar No. 10, Desa Beraban, Kec. Balinggi, Kab. Parigi Moutong, Sulawesi Tengah',
                'socialHandle'       => 'IG: @budi.pratama · FB: Budi Pratama · Google: budi.pratama@email.com',
                'instagram'          => '@budi.pratama',
                'facebook'           => 'Budi Pratama',
                'googleEmail'        => 'pelanggan@gearkita.local',
                'active'             => true,
                'favorites'          => ['sony-a7-iv', 'canon-rp', 'dji-pocket-4p', 'alltrek-tenda-otomatis-peak-villa'],
                'createdAt'          => gk_now(),
                'demoIdentity'       => true,
            ]);
        } else {
            $email = getenv('GEARKITA_ADMIN_EMAIL');
            $password = getenv('GEARKITA_ADMIN_PASSWORD');
            if ($email && $password && strlen($password) >= 12) {
                $put('users', [
                    'id'                 => gk_id('u'),
                    'name'               => 'Administrator',
                    'email'              => strtolower($email),
                    'phone'              => '',
                    'role'               => 'admin',
                    'passwordHash'       => password_hash($password, PASSWORD_DEFAULT),
                    'verificationStatus' => 'verified',
                    'address'            => '',
                    'active'             => true,
                    'favorites'          => [],
                    'createdAt'          => gk_now(),
                ]);
            }
        }

        if ($isMysql) $db->commit(); else $db->exec('COMMIT');
    } catch (Throwable $e) {
        if ($isMysql) {
            if ($db->inTransaction()) $db->rollBack();
        } else {
            @$db->exec('ROLLBACK');
        }
        throw $e;
    }
}
