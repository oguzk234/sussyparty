// SussyParty: Awakening. Phaser çizer, itişme hesabı burada.
// Online: her telefon kendi karakterini yönetir, odayı yöneten telefon botları, turu ve puanı da yönetir.
const $ = (id) => document.getElementById(id);
const EGIM = 0.76; // kameranın yatıklığı
let RENK, BOTAD, B, BOY, buyume; // ayar.js'den gelir, B: karakter büyüklüğü, BOY: yarıçapı, buyume: zemin büyüdükçe ağız ve kamera
function ayarOku() {
  RENK = AYAR.gorunus.renk; BOTAD = AYAR.gorunus.botAd; B = AYAR.boy; BOY = 25 * B;
  buyume = Math.max(0.6, AYAR.alan * (1 + AYAR.dalga + 0.037) / 311);
}
ayarOku();
let ben = Ag.uid, online = false, ekran = 'menu', sahne = null;
let E = {}, sesler = null;
// f: bos, lobi, hazir, oyun, bitti, mac. r: tur sayacı, t: fazda geçen süre, d: zeminin daralma saati (son ikide hızlı akar), o: maçtaki kimlikler, s: puanlar, k: kazanan
let G = { f: 'bos', r: 0, t: 0, o: [], s: {}, k: '' };
let vurus = [], vsira = 0, gordu = {}, gonder = 0;
const kol = { x: 0, y: 0 }, tus = {};
let itIste = 0;
const deneme = { dur: false, sabit: false }; // atölyede: botlar durur, zemin daralmaz ve düşen geri gelir

const yonetici = () => !online || Ag.kurucu();
const botMu = (id) => id[0] === 'b';
const benimMi = (id) => id === ben || (botMu(id) && yonetici());
const adi = (id) => id === ben ? adim() : botMu(id) ? BOTAD[+id.slice(1)] : (E[id] && E[id].ad) || 'Oyuncu';
const adim = () => $('ad').value.trim() || 'Oyuncu';
const oynuyor = () => G.f === 'hazir' || G.f === 'oyun' || G.f === 'bitti';

// ---- zemin ----
const girinti = (a) => 1 + AYAR.dalga * Math.sin(a * AYAR.kol + 1) + 0.025 * Math.sin(a * 7) + 0.012 * Math.sin(a * 13 + 2);
function alanR() {
  if (G.f === 'hazir' || G.f === 'lobi' || G.f === 'bos') return AYAR.alan;
  if (deneme.sabit) return AYAR.alan;
  return AYAR.alan * (1 - Phaser.Math.Clamp(((G.d || 0) - AYAR.daralBasla) / (AYAR.daralBitir - AYAR.daralBasla), 0, 1));
}
const kenar = (x, y) => alanR() * girinti(Math.atan2(y, x)) - Math.hypot(x, y); // eksi olursa boşlukta

// ---- karakterler ----
function karakter(id) {
  return E[id] || (E[id] = { id, ad: '', x: 0, y: 0, vx: 0, vy: 0, a: 0, r: -1, yx: 0, yy: 1, kay: 0, bekle: 0, sersem: 0, vurdu: {}, d: 0, zeka: 0, hx: 0, hy: 0 });
}
function dogur(e) {
  const i = G.o.indexOf(e.id), a = i / G.o.length * Math.PI * 2 + 0.6;
  Object.assign(e, { r: G.r, a: 1, x: Math.cos(a) * AYAR.alan * 0.6, y: Math.sin(a) * AYAR.alan * 0.6, vx: 0, vy: 0, yx: -Math.cos(a), yy: -Math.sin(a), kay: 0, bekle: 0, sersem: 0, zeka: 0 });
}
function atil(e) {
  if (e.bekle > 0 || e.sersem > 0 || !e.a) return;
  e.bekle = AYAR.atilmaBekle; e.kay = AYAR.atilmaSure; e.vurdu = {}; e.d++;
  e.vx = e.yx * AYAR.atilmaHiz; e.vy = e.yy * AYAR.atilmaHiz;
  ses('atil', e.id === ben ? 1 : 0.35);
}
function savur(e, nx, ny, g) {
  e.vx = nx * g; e.vy = ny * g; e.sersem = AYAR.sersem; e.kay = 0;
  carpEfekt(e.x - nx * BOY, e.y - ny * BOY, e.id === ben);
}
function botDusun(e, dt) {
  if ((e.zeka -= dt) > 0) return;
  e.zeka = (0.12 + Math.random() * 0.16) * (1.5 - AYAR.botZorluk);
  if (deneme.dur) { e.hx = e.hy = 0; return; }
  let hedef = null, u = 1e9;
  for (const o of canlilar()) if (o !== e) { const d = Math.hypot(o.x - e.x, o.y - e.y) * (0.7 + Math.random() * 0.6); if (d < u) { u = d; hedef = o; } }
  let x = -e.x, y = -e.y;
  if (hedef && kenar(e.x, e.y) > alanR() * 0.27) {
    // hedefin içeride kalan yanına geçip dışarı doğru iter
    const hm = Math.hypot(hedef.x, hedef.y) || 1, geri = u > 120 ? 45 : 0;
    x = hedef.x - hedef.x / hm * geri - e.x; y = hedef.y - hedef.y / hm * geri - e.y;
    const l = Math.hypot(x, y) || 1, uc = kenar(e.x + x / l * 130, e.y + y / l * 130);
    if (G.t > 1 && u < 125 && uc > 5 && Math.random() < AYAR.botZorluk * 0.76) { e.yx = x / l; e.yy = y / l; atil(e); }
  }
  const l = Math.hypot(x, y) || 1, s = (Math.random() - 0.5) * 0.7;
  e.hx = (x / l) * Math.cos(s) - (y / l) * Math.sin(s); e.hy = (x / l) * Math.sin(s) + (y / l) * Math.cos(s);
}
// Son iki kişi kalınca kısa bir bekleme, sonra hızlı daralma. Beklerken normal daralma işler, yani zemin hiçbir zaman normalden geç daralmaz.
let ikiSure = 0;
function daralt(dt) {
  ikiSure = G.t > 1 && sonIki() ? ikiSure + dt : 0;
  const gec = ikiSure - (AYAR.sonBekle ?? 1.5), hizli = gec > 0;
  G.d = (G.d || 0) + dt * (hizli ? 1 + (AYAR.sonHiz - 1) * Math.min(1, gec / 0.8) : 1); // hız bir anda değil, 0,8 saniyede artar
  if (hizli) G.d = Math.max(G.d, AYAR.daralBasla);
}
const sonIki = () => G.o.length > 2 && canlilar().length <= 2; // iki kişi başlayan maçta hızlanmaz
const canlilar = () => G.o.map((id) => E[id]).filter((e) => e && e.a && e.r === G.r);

function yuru(e, dt) {
  e.bekle = Math.max(0, e.bekle - dt); e.sersem = Math.max(0, e.sersem - dt);
  let ix = 0, iy = 0;
  if (G.f === 'hazir') { if (e.id === ben) itIste = 0; } // sayarken basılan İT başlayınca kullanılmasın
  else {
    if (e.id === ben) {
      ix = kol.x + (tus.KeyD || tus.ArrowRight ? 1 : 0) - (tus.KeyA || tus.ArrowLeft ? 1 : 0);
      iy = kol.y + (tus.KeyS || tus.ArrowDown ? 1 : 0) - (tus.KeyW || tus.ArrowUp ? 1 : 0);
      const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
    } else { botDusun(e, dt); ix = e.hx; iy = e.hy; }
    const l = Math.hypot(ix, iy);
    if (l > 0.15 && e.kay <= 0) { e.yx = ix / l; e.yy = iy / l; }
    // erken basış biraz bekletilir, bekleme biter bitmez kayar
    if (e.id === ben && itIste > 0) { itIste -= dt; if (e.bekle <= 0 && e.sersem <= 0) { itIste = 0; atil(e); } }
  }
  if (e.kay > 0) { e.kay -= dt; if (e.kay <= 0) { e.vx *= 0.45; e.vy *= 0.45; } }
  else {
    const k = 1 - Math.exp(-(e.sersem > 0 ? 1.3 : AYAR.tutunma) * dt), h = e.sersem > 0 ? 0 : AYAR.hiz;
    e.vx += (ix * h - e.vx) * k; e.vy += (iy * h - e.vy) * k;
  }
  e.x += e.vx * dt; e.y += e.vy * dt;
}
function carpis() {
  const L = canlilar();
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j], A = benimMi(a.id), B = benimMi(b.id);
    if (!A && !B) continue;
    let nx = b.x - a.x, ny = b.y - a.y; const d = Math.hypot(nx, ny) || 0.01;
    if (d >= BOY * 2) continue;
    nx /= d; ny /= d;
    const ust = BOY * 2 - d, pay = A && B ? 0.5 : 1;
    if (A) { a.x -= nx * ust * pay; a.y -= ny * ust * pay; }
    if (B) { b.x += nx * ust * pay; b.y += ny * ust * pay; }
    // kaymayı yapanın telefonu vuruşa karar verir
    const av = A && a.kay > 0 && !a.vurdu[b.id], bv = B && b.kay > 0 && !b.vurdu[a.id];
    if (av) vur(a, b, nx, ny);
    if (bv) vur(b, a, -nx, -ny);
    if (av || bv) continue;
    const y = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (y > 0) {
      const g = y * AYAR.omuz;
      if (A && a.kay <= 0) { a.vx -= nx * g; a.vy -= ny * g; }
      if (B && b.kay <= 0) { b.vx += nx * g; b.vy += ny * g; }
    }
  }
}
function vur(e, o, nx, ny) {
  e.vurdu[o.id] = 1; const cift = o.kay > 0;
  if (benimMi(o.id)) savur(o, nx, ny, AYAR.itme);
  else { vurus.push([++vsira, o.id, +nx.toFixed(2), +ny.toFixed(2), G.r]); vurus = vurus.slice(-6); carpEfekt(o.x, o.y, e.id === ben); }
  if (!cift) { e.kay = 0; e.vx = -nx * 90; e.vy = -ny * 90; }
}

// ---- ağ ----
const yuv = Math.round;
function agOku(dt) {
  const L = Ag.peers().slice(1), var_ = new Set([ben]);
  for (const { peer: id, presence: p, sessiz } of L) {
    var_.add(id);
    const e = karakter(id); e.ad = String(p.n || '').slice(0, 10); e.sessiz = sessiz;
    if (!yonetici() && p.h) durumAl(p.h);
    // vuruşlar: sadece benim yönettiklerime gelenler, her biri bir kez
    const v = p.v || [], son = v.length ? v[v.length - 1][0] : 0;
    if (gordu[id] === undefined) gordu[id] = son;
    for (const [s, k, nx, ny, r] of v) if (s > gordu[id] && r === G.r && G.f === 'oyun' && benimMi(k) && E[k] && E[k].a) savur(E[k], nx, ny, AYAR.itme);
    gordu[id] = Math.max(gordu[id], son);
    uzak(e, p.p, p.r, sessiz, dt);
    if (p.h && p.h.b && !yonetici()) for (const b in p.h.b) uzak(karakter(b), p.h.b[b], p.r, sessiz, dt);
  }
  for (const id in E) if (!botMu(id) && !var_.has(id)) E[id].a = 0, E[id].yok = 1; else E[id].yok = 0;
}
// uzaktaki karakter: [x, y, vx, vy, canlı, kayma sayısı]
function uzak(e, p, r, sessiz, dt) {
  if (!p) return;
  const t = Math.min(sessiz / 1000 + 0.05, 0.25), x = p[0] + p[2] * t, y = p[1] + p[3] * t;
  if (e.r !== r || Math.hypot(x - e.x, y - e.y) > 220) { e.x = x; e.y = y; e.d = p[5]; e.kay = 0; }
  e.r = r; const k = 1 - Math.exp(-16 * dt);
  e.x += (x - e.x) * k; e.y += (y - e.y) * k; e.vx = p[2]; e.vy = p[3]; e.a = p[4];
  const h = Math.hypot(e.vx, e.vy); if (h > 25) { e.yx = e.vx / h; e.yy = e.vy / h; }
  if (p[5] !== e.d) { e.d = p[5]; e.kay = AYAR.atilmaSure; ses('atil', 0.35); }
  e.kay = Math.max(0, e.kay - dt);
}
function durumAl(h) {
  const degisti = h.f !== G.f || h.r !== G.r;
  const t = degisti || Math.abs(h.t - G.t) > 0.35 ? h.t : G.t;
  if (degisti) fazSes(h.f);
  G = { f: h.f, r: h.r, t, o: h.o || [], s: h.s || {}, k: h.k || '', d: h.r !== G.r || Math.abs(h.d - (G.d || 0)) > 0.35 ? h.d : G.d };
}
const paket = (e) => [yuv(e.x), yuv(e.y), yuv(e.vx), yuv(e.vy), e.a, e.d];
function agYaz() {
  const e = karakter(ben), o = { n: adim(), p: paket(e), r: G.r, v: vurus };
  if (yonetici()) {
    const b = {}; for (const id of G.o) if (botMu(id) && E[id]) b[id] = paket(E[id]);
    o.h = { f: G.f, r: G.r, t: +G.t.toFixed(1), o: G.o, s: G.s, k: G.k, d: +(G.d || 0).toFixed(1), b };
  }
  Ag.presence(o);
}

// ---- tur ----
function faz(f) { G.f = f; G.t = 0; fazSes(f); }
function yeniTur() { G.r++; G.k = ''; G.d = 0; faz('hazir'); }
function macBaslat() {
  const L = [ben, ...(online ? Ag.peers().slice(1).map((p) => p.peer) : [])].slice(0, 6);
  if (online && L.length < 2) return;
  if (!online) for (let i = 0; L.length < AYAR.doldur; i++) L.push('b' + i); // bot sadece "Botlarla oyna"da
  G.o = L; G.s = {}; for (const id of L) G.s[id] = 0;
  yeniTur();
}
function yonet() {
  if (G.f === 'lobi') { // renkler sırayla gitsin
    const L = [ben, ...Ag.peers().slice(1).map((p) => p.peer)];
    G.o = [...G.o.filter((id) => L.includes(id)), ...L.filter((id) => !G.o.includes(id))];
  } else if (online && (G.f === 'hazir' || G.f === 'bitti') && G.o.filter((id) => E[id] && !E[id].yok).length < 2) { G.o = []; faz('lobi'); } // tek kişi kaldı
  else if (G.f === 'hazir' && G.t > 2.6) faz('oyun');
  else if (G.f === 'oyun') {
    // sesi kesilen (telefonu arkaya alan) turu kilitlemesin
    const L = G.o.filter((id) => { const e = E[id]; return e && !e.yok && (benimMi(id) || e.sessiz < 4000) && (e.r === G.r ? e.a : G.t < 2); });
    if (L.length < 2 && !deneme.sabit) { G.k = L[0] || ''; if (G.k) G.s[G.k]++; faz('bitti'); }
  } else if (G.f === 'bitti' && G.t > 2.2) { if (G.k && G.s[G.k] >= AYAR.hedef) faz('mac'); else yeniTur(); }
  else if (G.f === 'mac' && G.t > 5) { if (online) { G.o = []; faz('lobi'); } else cikis(); }
}

function adimla(dt) {
  if (ekran === 'menu') return;
  G.t += dt;
  if (G.f === 'oyun') daralt(dt);
  if (online) agOku(dt);
  if (yonetici()) yonet();
  if (ekran === 'menu') return;
  if (oynuyor()) {
    for (const id of G.o) if (benimMi(id) && karakter(id).r !== G.r) dogur(E[id]);
    for (let n = Math.ceil(dt / 0.012), i = 0; i < n; i++) {
      for (const e of canlilar()) if (benimMi(e.id)) yuru(e, dt / n);
      carpis();
    }
    if (G.f === 'oyun') for (const e of canlilar()) if (benimMi(e.id) && kenar(e.x, e.y) < -4) { e.a = 0; e.dustu = 0; }
    if (deneme.sabit) for (const id of G.o) if (E[id] && !E[id].a && (E[id].dustu += dt) > 1.2) dogur(E[id]);
  }
  if (online && (gonder -= dt) <= 0) { gonder = Ag.peers().length > 4 ? 0.083 : 0.05; agYaz(); }
}

// ---- çizim ----
const FIRLA = 1.05; // düşenin fırlayıp kaybolma süresi (sn)
const KARE = 102; // karakterin oyundaki boyu, AYAR.boy 1 iken
// Doku ekrandaki boyuna yakın hazırlanır, yoksa çizgiler küçülürken tırtıklanır
const DOKU = Math.min(1, KARE * 1.1 * B * Math.max(360, Math.min(screen.width, screen.height)) * Math.min(devicePixelRatio || 1, 2) / 610 / RESIM.h);
RESIM.w = Math.round(RESIM.w * DOKU); RESIM.h = Math.round(RESIM.h * DOKU);
const sayi = (renk) => parseInt(renk.slice(1), 16);
// k: 1'den küçükse koyusu, büyükse açığı
const ton = (renk, k) => { const n = sayi(renk); return [16, 8, 0].reduce((t, b) => { const v = n >> b & 255; return t | Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1)) << b; }, 0); };
function kanvas(s, ad, w, h, f) { if (s.textures.exists(ad)) s.textures.remove(ad); const t = s.textures.createCanvas(ad, w, h); f(t.getContext()); t.refresh(); }
const R = {};
const cizimYukle = () => Promise.all(['govde', 'cizgi', 'yuz', 'dil'].map(async (k) => { const im = R[k] = new Image(); im.src = RESIM[k]; await im.decode(); }));
const cizimKoy = (c, im) => { c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, RESIM.w, RESIM.h); };
function karakterler(s) {
  maskot();
  const { w, h } = RESIM;
  RENK.forEach((renk, i) => kanvas(s, 'on' + i, w, h, (c) => {
    cizimKoy(c, R.govde); c.globalCompositeOperation = 'source-in'; c.fillStyle = renk; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; cizimKoy(c, R.cizgi); cizimKoy(c, R.yuz);
  }));
  // senin karakterinin çevresi: çizimin gölgesi önce siyah, üstüne biraz daha dar renkli yayılır
  const kalin = AYAR.gorunus.cerceve ?? 5, px = h / KARE, p = Math.ceil((kalin + 3) * px), golge = document.createElement('canvas'); golge.width = w; golge.height = h;
  const yay = (c, renk, r) => {
    const g = golge.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); for (const k of ['govde', 'cizgi', 'yuz']) cizimKoy(g, R[k]);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = renk; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 32; i++) c.drawImage(golge, p + Math.cos(i / 16 * Math.PI) * r, p + Math.sin(i / 16 * Math.PI) * r);
  };
  kanvas(s, 'cerceve', w + p * 2, h + p * 2, (c) => { if (kalin > 0) { yay(c, '#1b1011', (kalin + 1.5) * px); yay(c, AYAR.gorunus.benim, kalin * px); } });
}
// menüdeki karakter, çizimin kendi boyunda
function maskot() {
  const w = R.govde.naturalWidth, h = R.govde.naturalHeight;
  for (const el of document.querySelectorAll('.maskot')) {
    el.width = w; el.height = h; const c = el.getContext('2d');
    c.drawImage(R.govde, 0, 0, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = RENK[1]; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over'; for (const k of ['cizgi', 'yuz', 'dil']) c.drawImage(R[k], 0, 0, w, h);
  }
}
function resimler(s) {
  karakterler(s);
  kanvas(s, 'dil', RESIM.w, RESIM.h, (c) => cizimKoy(c, R.dil));
  kanvas(s, 'golge', 220, 100, (c) => { c.fillStyle = '#1b1011'; c.beginPath(); c.ellipse(110, 50, 104, 44, 0, 0, 7); c.fill(); });
  kanvas(s, 'toz', 48, 48, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(24, 24, 20, 0, 7); c.fill(); });
}
class Sahne extends Phaser.Scene {
  async create() {
    this.izler = {}; await Promise.all([cizimYukle(), document.fonts.load('20px "Russo One"').catch(() => {})]); resimler(this);
    this.agiz = this.add.graphics().setDepth(-950);
    this.zemin = this.add.graphics().setDepth(-800);
    const ortak = { emitting: false, scale: { start: 0.2, end: 0 } };
    this.toz = this.add.particles(0, 0, 'toz', { ...ortak, tint: 0x8a7867, speed: { min: 60, max: 210 }, lifespan: 380 }).setDepth(900);
    this.salya = this.add.particles(0, 0, 'toz', { ...ortak, tint: 0xa81832, speed: { min: 90, max: 260 }, angle: { min: 215, max: 325 }, gravityY: 620, lifespan: 620 }).setDepth(900);
    sahne = this; this.renkle(); boyutla();
  }
  renkle() { document.documentElement.style.background = AYAR.gorunus.arka; this.agizCiz(); }
  update(z, ms) {
    if (!sahne) return;
    adimla(Math.min(ms / 1000, 0.05));
    Sayko.ciz(Math.min(ms / 1000, 0.05)); this.zeminCiz();
    const goster = ekran !== 'menu' && (oynuyor() || G.f === 'mac');
    for (const id in E) { const i = G.o.indexOf(id); if (goster && i >= 0 && E[id].r === G.r) this.karakterCiz(E[id], i, z / 1000, ms / 1000); else this.sil(id); }
    for (const id in this.izler) if (!E[id]) this.sil(id);
    arayuz();
  }
  sil(id) { const s = this.izler[id]; if (s) { for (const k of ['govde', 'dil', 'golge', 'yazi', 'cerceve']) if (s[k]) s[k].destroy(); delete this.izler[id]; } }
  // zeminin altındaki kocaman ağız, düşen buraya düşer
  agizCiz() {
    const g = this.agiz.clear().setScale(buyume), agiz = AYAR.gorunus.agiz, dis = AYAR.gorunus.dis, halka = (r, n = 90) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = r * (1 + 0.012 * Math.sin(a * 5) + 0.008 * Math.sin(a * 11)); return { x: Math.cos(a) * k, y: Math.sin(a) * k * EGIM }; });
    g.fillStyle(0x1b1011).fillPoints(halka(386), true); g.fillStyle(sayi(agiz)).fillPoints(halka(380), true); g.fillStyle(ton(agiz, 0.53)).fillPoints(halka(362), true); g.fillStyle(ton(agiz, 0.2)).fillPoints(halka(250), true);
    for (let i = 0; i < 26; i++) {
      const a = (i + 0.5) / 26 * Math.PI * 2, y = 0.092, u = 314 - (i * 7 % 5) * 5, n = (r, b) => ({ x: Math.cos(b) * r, y: Math.sin(b) * r * EGIM }), p = [n(366, a - y), n(366, a + y), n(u, a + 0.02)];
      g.fillStyle(sayi(dis)).fillPoints(p, true); g.lineStyle(3, 0xe0d5c4).strokePoints(p, true, true);
    }
  }
  zeminCiz() {
    const g = this.zemin.clear(), R = alanR(), zemin = AYAR.gorunus.zemin; if (R < 3) return;
    const kat = (k, dy) => Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2, r = R * girinti(a) * k; return { x: Math.cos(a) * r, y: Math.sin(a) * r * EGIM + dy }; });
    g.fillStyle(ton(zemin, 0.5)).fillPoints(kat(1, 20), true); g.lineStyle(4, 0x0b0707).strokePoints(kat(1, 20), true, true);
    g.fillStyle(ton(zemin, 0.93)).fillPoints(kat(1, 0), true); g.strokePoints(kat(1, 0), true, true); g.fillStyle(sayi(zemin)).fillPoints(kat(0.88, 0), true);
  }
  karakterCiz(e, i, t, dt) {
    let s = this.izler[e.id];
    if (!s) s = this.izler[e.id] = {
      golge: this.add.image(0, 0, 'golge').setScale(0.3 * B).setAlpha(0.3).setDepth(-700), govde: this.add.image(0, 0, 'on' + i), cerceve: e.id === ben ? this.add.image(0, 0, 'cerceve') : null, dil: this.add.image(0, 0, 'dil').setOrigin(RESIM.kok[0], RESIM.kok[1]),
      yazi: this.add.text(0, 0, '', { fontFamily: '"Russo One", sans-serif', fontSize: '14px', color: e.id === ben ? AYAR.gorunus.benim : '#ffffff', stroke: '#260b58', strokeThickness: 4, resolution: 3 }).setOrigin(0.5, 1).setDepth(800), a: 1, tur: e.r, faz: 0, bat: 0, yon: e.yx > 0 };
    if (s.tur !== e.r) { s.tur = e.r; s.a = 1; s.bat = 0; }
    const x = e.x, y = e.y * EGIM, h = Math.hypot(e.vx, e.vy);
    if (s.a && !e.a) { s.bx = x; s.by = y; s.bat = 0.001; s.salyadi = 0;
      // yavaşça kenardan çıkan da dışarı doğru fırlasın
      const m = Math.hypot(e.x, e.y) || 1, vx = e.vx + e.x / m * 160, vy = e.vy + e.y / m * 160, v = Math.hypot(vx, vy) || 1, u = (230 + Math.min(v, 800) * 0.4) * buyume;
      s.fx = vx / v * u; s.fy = vy / v * u;
       Sayko.cos(); ses('dus', e.id === ben ? 1 : 0.6); if (e.id === ben) titret(90); }
    s.a = e.a;
    if (Math.abs(e.yx) > 0.15) s.yon = e.yx > 0; // çizim sola bakıyor, sağa giderken çevrilir
    if (!e.a) { // savrulduğu yöne uzağa fırlar, havada döner, küçülüp kaybolur
      if (s.salyadi) return; // kayboldu
      s.bat += dt; const k = Math.min(1, s.bat / FIRLA), yol = 1 - (1 - k) ** 1.7, buyu = k < 0.18 ? 1 + k * 1.4 : 1.25 * (1 - (k - 0.18) / 0.82) ** 0.9;
      const fx = s.bx + s.fx * yol, fy = s.by + s.fy * EGIM * yol - Math.sin(Math.PI * Math.min(1, k * 1.15)) * 95;
      this.koy(s, 'on' + i, fx, fy - 44 * B, (s.fx < 0 ? -1 : 1) * k * 15, buyu, buyu, 1, Math.sin(k * 40) * 0.7, 850);
      if (k < 0.75 && Math.random() < dt * 40) this.toz.explode(1, fx, fy - 30 * B);
      if (k >= 1 && !s.salyadi) { s.salyadi = 1; s.govde.setVisible(false); s.dil.setVisible(false); if (s.cerceve) s.cerceve.setVisible(false); this.salya.explode(14, fx, fy - 44 * B); }
      s.golge.setVisible(false); s.yazi.setVisible(false); return;
    }
    s.govde.setVisible(true);
    if (e.sersem > 0) { // savrulurken döner
      s.don = (s.don || 0) + dt * 13 * (e.vx > 0 ? 1 : -1);
      this.koy(s, 'on' + i, x, y - 42 * B, s.don, 1, 1, 1, 0.5, y);
    } else if (e.kay > 0) { // kafa önde atılır, dil arkada savrulur
      const a = Math.atan2(e.yy * EGIM, e.yx) + Math.PI / 2;
      this.koy(s, 'on' + i, x, y - 34 * B, a, 0.92, 1.12, 1, -0.9, y);
      if (Math.random() < dt * 30) this.toz.explode(1, x, y);
    } else {
      s.don = 0; s.faz += h * dt * 0.075;
      const nefes = Math.sin(t * 3 + i) * 0.015, zip = Math.abs(Math.sin(s.faz)) * Math.min(5, h / 36);
      this.koy(s, 'on' + i, x, y - 46 * B - zip, Math.sin(s.faz) * Math.min(0.17, h / 900), 1 - nefes, 1 + nefes, 1, Math.sin(t * 5 + i * 2) * 0.12 + Math.sin(s.faz * 2) * Math.min(0.3, h / 600), y);
    }
    s.golge.setVisible(true).setPosition(x, y + 1);
    s.yazi.setVisible(true).setText(e.id === ben ? 'Sen' : adi(e.id)).setScale(Math.max(1, buyume)).setPosition(x, y - 100 * B);
  }
  // gövdeyi ortasından yerleştirir, dili ağızdaki köküne takar
  koy(s, doku, x, y, aci, ex, ey, al, dilAci, derin) {
    const f = s.yon ? -1 : 1, CB = KARE * B / RESIM.h, dx = (RESIM.kok[0] - 0.5) * RESIM.w * CB * ex * f, dy = (RESIM.kok[1] - 0.5) * RESIM.h * CB * ey, c = Math.cos(aci), n = Math.sin(aci);
    s.govde.setTexture(doku).setPosition(x, y).setRotation(aci).setScale(CB * ex * f, CB * ey).setAlpha(al).setDepth(derin);
    if (s.cerceve) s.cerceve.setVisible(true).setPosition(x, y).setRotation(aci).setScale(CB * ex * f, CB * ey).setAlpha(al).setDepth(derin - 0.01);
    s.dil.setVisible(true).setPosition(x + dx * c - dy * n, y + dx * n + dy * c).setRotation(aci + dilAci * f).setScale(CB * ex * f, CB * ey).setAlpha(al).setDepth(derin + 0.01);
  }
}
function carpEfekt(x, y, benimki) {
  if (!sahne) return;
  sahne.toz.explode(12, x, y * EGIM - 14); ses('vur', benimki ? 1 : 0.5);
  if (benimki) { sahne.cameras.main.shake(110, 0.006); titret(35); }
}
const titret = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

// ---- ses ----
function sesAc() { if (!sesler) try { sesler = new AudioContext(); } catch {} if (sesler && sesler.state === 'suspended') sesler.resume(); }
function ses(ad, g = 1) {
  const c = sesler; if (!c || c.state !== 'running') return;
  const t = c.currentTime, z = c.createGain(); z.connect(c.destination);
  const zarf = (v, s) => { z.gain.setValueAtTime(v * g, t); z.gain.exponentialRampToValueAtTime(0.0008, t + s); };
  const ton = (tip, a, b, s) => { const o = c.createOscillator(); o.type = tip; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + s); o.connect(z); o.start(t); o.stop(t + s); };
  const hisirti = (f1, f2, s) => {
    const n = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const b = c.createBufferSource(), f = c.createBiquadFilter(); b.buffer = n; f.type = 'bandpass'; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + s); b.connect(f); f.connect(z); b.start(t);
  };
  if (ad === 'atil') { zarf(0.22, 0.22); hisirti(2600, 900, 0.22); }
  if (ad === 'vur') { zarf(0.5, 0.16); ton('sine', 210, 70, 0.16); }
  if (ad === 'dus') { zarf(0.3, 0.6); ton('triangle', 620, 70, 0.6); }
  if (ad === 'bip') { zarf(0.16, 0.12); ton('triangle', 520, 520, 0.12); }
  if (ad === 'basla') { zarf(0.22, 0.3); ton('triangle', 780, 790, 0.3); }
}
const fazSes = (f) => { if (f === 'oyun' || f === 'mac') ses('basla'); };

// ---- arayüz ----
const yaz = (el, s) => { if (el._s !== s) { el._s = s; el.textContent = s; } };
const kac = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const html = (el, s) => { if (el._s !== s) { el._s = s; el.innerHTML = s; } };
let sonSay = 0;
function arayuz() {
  const macta = ekran === 'oyun' && G.f !== 'lobi' && G.f !== 'bos', b = E[ben];
  $('menu').hidden = ekran !== 'menu'; $('lobi').hidden = !(ekran === 'oyun' && G.f === 'lobi');
  $('cik').hidden = !macta; $('kol').hidden = $('it').hidden = !(macta && G.o.includes(ben));
  html($('skor'), macta ? G.o.map((id, i) => `<div class="kisi${E[id] && E[id].a ? '' : ' yok'}"><i style="background:${RENK[i]}"></i><span>${kac(adi(id))}</span><b>${G.s[id] || 0}</b></div>`).join('') : '');
  let s = '';
  if (macta) {
    if (G.f === 'hazir') { const n = Math.max(1, 3 - Math.floor(G.t / 0.87)); s = String(n); if (n !== sonSay) { sonSay = n; ses('bip'); } }
    else sonSay = 0;
    if (G.f === 'oyun') s = G.t < 0.7 ? 'İt!' : !G.o.includes(ben) ? 'Sonraki maçta oynarsın' : '';
    if (G.f === 'bitti') s = !G.k ? 'Berabere' : G.k === ben ? 'Tur senin!' : adi(G.k) + ' turu aldı';
    if (G.f === 'mac') s = G.k === ben ? 'Maçı kazandın!' : adi(G.k) + ' maçı kazandı';
    $('it').style.setProperty('--d', b ? (1 - b.bekle / AYAR.atilmaBekle).toFixed(2) : 1);
  } else if (ekran === 'oyun' && G.f === 'lobi') {
    yaz($('kod'), Ag.kod); $('basla').hidden = !yonetici(); $('basla').disabled = G.o.length < 2;
    html($('liste'), G.o.map((id, i) => `<div><i style="background:${RENK[i % 6]}"></i>${kac(adi(id))}${id === ben ? ' (sen)' : ''}</div>`).join(''));
  }
  if (performance.now() < cikSor) s = 'Çıkmak için bir daha Esc';
  yaz($('buyuk'), s);
}
const uyar = (s) => yaz($('not'), s);
function odalar() {
  if (ekran !== 'menu') return;
  html($('odalar'), Ag.odalar().slice(0, 3).map((o) => `<button class="d sade" data-k="${kac(o.kod)}"${o.dolu ? ' disabled' : ''}>${kac(o.ad)} · ${kac(o.kod)} · ${o.n}/6</button>`).join(''));
}
function sifirla() { E = {}; vurus = []; gordu = {}; kol.x = kol.y = 0; $('kol').firstElementChild.style.transform = ''; itIste = 0; G = { f: 'bos', r: 0, t: 0, o: [], s: {}, k: '' }; }
function cikis() { if (online) Ag.cik(); online = false; ekran = 'menu'; sifirla(); Ag.ac(); odalar(); }
const katil = (k) => { sesAc(); if (!/^\d{3}$/.test(k)) return uyar('Kod 3 rakam olmalı.'); $('kodgir').blur(); uyar('Odaya giriliyor…'); Ag.katil(k, adim()); };
Ag.durum = odalar;
Ag.giris = () => { // bağlantısı kopup dönen maça kaldığı yerden girer
  if (!online) { sifirla(); online = true; ekran = 'oyun'; if (Ag.kurucu()) G.f = 'lobi'; }
  uyar('');
};
Ag.hata = (s) => { if (online) cikis(); uyar(s); };
$('ad').value = localStorage.ad || ''; $('ad').onchange = () => { localStorage.ad = $('ad').value; };
$('tek').onclick = () => { sesAc(); Ag.kapat(); online = false; sifirla(); ekran = 'oyun'; macBaslat(); };
$('kur').onclick = () => { sesAc(); uyar('Oda kuruluyor…'); Ag.kur(adim()); };
$('katil').onclick = () => katil($('kodgir').value.trim());
$('odalar').onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) katil(b.dataset.k); };
$('basla').onclick = () => { if (yonetici() && G.f === 'lobi') macBaslat(); };
$('cik').onclick = $('lobicik').onclick = cikis;

// sol kol sabit durur, parmağı takip etmez
const kolEl = $('kol'); let parmak = null;
function kolOku(e) {
  const r = kolEl.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 48, y = (e.clientY - r.top - r.height / 2) / 48;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  kol.x = x; kol.y = y; kolEl.firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`;
}
kolEl.onpointerdown = (e) => { parmak = e.pointerId; kolEl.setPointerCapture(parmak); kolOku(e); };
kolEl.onpointermove = (e) => { if (e.pointerId === parmak) kolOku(e); };
kolEl.onpointerup = kolEl.onpointercancel = (e) => { if (e.pointerId !== parmak) return; parmak = null; kol.x = kol.y = 0; kolEl.firstElementChild.style.transform = ''; };
$('it').onpointerdown = () => { itIste = 0.2; $('it').classList.add('bas'); };
$('it').onpointerup = $('it').onpointercancel = $('it').onpointerleave = () => $('it').classList.remove('bas');
addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; pcYap(true); tus[e.code] = 1; if (e.code === 'Space' && ekran === 'oyun' && oynuyor()) { e.preventDefault(); if (!e.repeat) itIste = 0.2; } });
addEventListener('keyup', (e) => { tus[e.code] = 0; });
addEventListener('blur', () => { for (const k in tus) tus[k] = 0; });
addEventListener('contextmenu', (e) => e.preventDefault());

// ---- bilgisayar ----
// Son kullanılan neyse ona göre: dokununca kol ve İT düğmesi, klavye ya da fareyle bilgisayar görünümü
const atolyede = location.hash === '#atolye';
let pc = false, cikSor = 0;
const pcYap = (v) => { pc = v; document.documentElement.classList.toggle('pc', v); };
pcYap(!matchMedia('(pointer: coarse)').matches);
addEventListener('pointerdown', (e) => {
  pcYap(e.pointerType === 'mouse');
  if (pc && e.button === 0 && ekran === 'oyun' && oynuyor() && !e.target.closest('button,input')) itIste = 0.2;
}, true);
if (!atolyede) addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Escape' && ekran === 'oyun') { // yanlışlıkla maçtan çıkılmasın diye iki kez
    if (performance.now() < cikSor) { cikSor = 0; cikis(); } else cikSor = performance.now() + 2000;
  }
  if (e.code === 'Enter' && e.target.id === 'kodgir') katil(e.target.value.trim());
  if (e.code === 'Enter' && e.target.id === 'ad') e.target.blur();
  if (e.code === 'Enter' && e.target === document.body && !$('lobi').hidden && !$('basla').hidden && !$('basla').disabled) $('basla').click();
});

// ---- başlat ----
const dpr = () => Math.min(devicePixelRatio || 1, 2);
const oyun = new Phaser.Game({ type: Phaser.AUTO, parent: document.body, banner: false, transparent: true, audio: { noAudio: true }, input: { mouse: false, touch: false, keyboard: false },
  scale: { mode: Phaser.Scale.NONE, width: innerWidth * dpr(), height: innerHeight * dpr(), zoom: 1 / dpr() }, scene: Sahne });
function boyutla() {
  if (!sahne) return; const d = dpr(), w = innerWidth * d, h = innerHeight * d;
  oyun.scale.setZoom(1 / d); oyun.scale.resize(w, h);
  sahne.cameras.main.setSize(w, h).setZoom(Math.min(h / 610, w / 780) / buyume).centerOn(0, -8);
}
addEventListener('resize', boyutla);
if (location.hash !== '#atolye') Ag.ac(); // atölyedeki deneme online kişi sayısından yemesin
// Atölyenin kullandığı kapı
window.OYUN = {
  deneme, tus, get hazir() { return !!sahne; }, get E() { return E; }, get G() { return G; },
  basla() { online = false; sifirla(); ekran = 'oyun'; macBaslat(); },
  ayarla(a) { // oyun sürerken yeni ayarı uygular
    const boya = () => JSON.stringify([AYAR.gorunus.renk, AYAR.gorunus.benim, AYAR.gorunus.cerceve]), eski = boya(); Object.assign(AYAR, JSON.parse(JSON.stringify(a))); ayarOku();
    if (eski !== boya()) { for (const id in sahne.izler) sahne.sil(id); karakterler(sahne); }
    for (const id in sahne.izler) sahne.izler[id].golge.setScale(0.3 * B);
    sahne.renkle(); boyutla();
  },
};
