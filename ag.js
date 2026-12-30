// Online bağlantı: Photon Realtime (İstanbul). Oyun kuralı bilmez, sadece oda kurar ve mesaj taşır.
// Herkes presence() ile kendi durumunu yazar, peers() odadakilerin son durumunu verir. Sadece değişen alanlar gider.
const Ag = (() => {
  const APP = 'b4925c6a-c6d6-45d3-ae5f-72ff480df4da'; // gizli değil, oyunun Photon'daki adı
  // Ayarları ya da kuralları farklı olan sürümler birbirinin odasını görmez. Oyun kuralı ya da mesaj biçimi değişirse baştaki sayıyı elle artır.
  // Photon uygulaması Güvercin Kavgası ile ortak (20 kişi sınırı da ortak), baştaki 'sussy' odaları ayırır.
  let ozet = 7;
  for (const ch of JSON.stringify({ ...AYAR, gorunus: undefined })) ozet = (Math.imul(ozet, 31) + ch.charCodeAt(0)) | 0;
  const SURUM = 'sussy1-' + (ozet >>> 0).toString(36);
  const BOLGE = 'tr', KISI = 6, OLAY = 1;
  const LBC = Photon.LoadBalancing.LoadBalancingClient, S = LBC.State;
  const uid = 'p' + Math.random().toString(36).slice(2, 9); // bağlantı kopup geri gelince de aynı kalır

  let c = null, want = null, joined = false, people = {}, last = {}, tries = 0, timer = 0;
  const ag = { uid, kod: '', kurdum: false, giris() {}, koptu() {}, hata() {}, durum() {} };
  const yeniKod = () => String(Math.random() * 1000 | 0).padStart(3, '0');

  function baglan() {
    clearTimeout(timer);
    const me = c = new LBC(Photon.ConnectionProtocol.Wss, APP, SURUM);
    me.setLogLevel(Photon.LogLevel.OFF);
    const bizim = (f) => function (...a) { if (c === me) f(...a); };
    me.onStateChange = bizim((s) => {
      if (s === S.JoinedLobby) { if (want) gir(); ag.durum(); }
      else if (s === S.Joined) {
        tries = 0; joined = true; people = {}; last = {};
        ag.kod = me.myRoom().name; ag.kurdum = !!want.kur;
        want = { kod: ag.kod, ad: want.ad, tekrar: true };
        ag.giris();
      } else if (s === S.Disconnected || s === S.Error) {
        if (joined) { joined = false; ag.koptu(); }
        ag.durum();
        tekrar();
      }
    });
    me.onOperationResponse = bizim((err, msg, op) => {
      if (!err) return;
      if (err === 32757) return bitir('Şu an online çok kalabalık, biraz sonra dene.');
      if (!want || (op !== 226 && op !== 227)) return;
      if (want.kur && err === 32766) { want.kod = yeniKod(); return gir(); }
      if (want.tekrar) { timer = setTimeout(() => { if (c === me && want) gir(); }, 2000); return; }
      want = null;
      ag.hata(err === 32758 ? 'Bu kodda açık oda yok.' : err === 32765 ? 'Oda dolu.' : 'Odaya girilemedi (' + err + ').');
    });
    me.onError = bizim(() => tekrar());
    me.onRoomList = me.onRoomListUpdate = bizim(() => ag.durum());
    me.onActorJoin = bizim(() => { last = {}; }); // yeni gelene her şeyi baştan yolla
    me.onActorLeave = bizim((a) => { delete people[a.actorNr]; });
    me.onEvent = bizim((kod, d, nr) => {
      if (kod !== OLAY || !d || typeof d !== 'object') return;
      const eski = people[nr];
      if (!eski && !d.u) return; // ilk tam mesajı bekle
      const p = { ...(d.u ? {} : eski.p), ...d };
      if (d.h && !d.u) p.h = { ...(eski.p.h || {}), ...d.h };
      people[nr] = { u: d.u ? String(d.u) : eski.u, p, z: performance.now() };
    });
    me.connectToRegionMaster(BOLGE);
  }
  // oda değiştirirken de kısa süre kopuk görünür, o yüzden biraz bekleyip gerçekten kopuksa yeniden bağlan
  function tekrar() {
    const me = c;
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!c || c !== me || joined || me.isInLobby()) return;
      if (++tries > 8) return bitir('Bağlanılamadı, internetini kontrol et.');
      c = null; try { me.disconnect(); } catch {}
      baglan();
    }, 1500);
  }
  function bitir(s) { ag.kapat(); ag.hata(s); }
  function gir() {
    const o = { maxPlayers: KISI, customGameProperties: { k: want.ad }, propsListedInLobby: ['k'] };
    if (want.kur) c.createRoom(want.kod, o);
    else if (want.tekrar) c.joinRoom(want.kod, { createIfNotExists: true }, o);
    else c.joinRoom(want.kod);
  }
  const iste = (w) => { want = w; if (!c) baglan(); else if (c.isInLobby()) gir(); };

  ag.ac = () => { tries = 0; if (!c) baglan(); };
  ag.hazir = () => !!c && c.isInLobby();
  ag.kur = (ad) => iste({ kod: yeniKod(), ad, kur: true });
  ag.katil = (kod, ad) => iste({ kod, ad });
  ag.cik = () => { want = null; people = {}; if (joined) { joined = false; c.leaveRoom(); } };
  ag.kapat = () => { clearTimeout(timer); const o = c; c = want = null; joined = false; people = {}; if (o) try { o.disconnect(); } catch {} };
  ag.odalar = () => (ag.hazir() ? c.availableRooms() : []).filter((r) => r.isOpen && r.playerCount > 0)
    .map((r) => ({ kod: String(r.name), ad: String(r.getCustomProperty('k') || ''), n: r.playerCount, dolu: r.playerCount >= KISI }));
  ag.peers = () => {
    if (!joined) return [];
    const m = new Map();
    for (const nr of Object.keys(people).sort((a, b) => a - b)) if (people[nr].u !== uid) m.set(people[nr].u, people[nr]); // kopup dönenin yeni hali kazanır
    return [{ peer: uid, sameTab: true, presence: {} }, ...[...m].map(([peer, k]) => ({ peer, presence: k.p, sessiz: performance.now() - k.z }))];
  };
  ag.kurucu = () => joined && c.myRoomMasterActorNr() === c.myActor().actorNr; // kuran çıkarsa Photon başkasını seçer
  ag.presence = (o) => {
    if (!joined || c.myRoomActorCount() < 2) return;
    const d = {}, tam = !last.u;
    if (tam) d.u = last.u = uid;
    const fark = (yeni, eski, hedef) => { for (const k in yeni) { const j = JSON.stringify(yeni[k]); if (tam || eski[k] !== j) { eski[k] = j; hedef[k] = yeni[k]; } } };
    const { h, ...duz } = o;
    fark(duz, last, d);
    if (h) { if (!last.h || tam) last.h = {}; const dh = {}; fark(h, last.h, dh); d.h = last.hv ? dh : { ...h }; last.hv = true; }
    else if (tam || last.hv) { d.h = null; last.h = null; last.hv = false; }
    c.raiseEvent(OLAY, d);
  };
  return ag;
})();
