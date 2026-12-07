/*
 * kozos.js – közös konstansok és segédfüggvények (nevek, jelek, formázás, időzóna).
 * Licenc: AGPL-3.0.
 */
(function (global) {
  'use strict';
  var R = global.Regio = global.Regio || {};

  var VS = '︎'; // szöveges (nem emoji) megjelenítés

  R.JEGYEK = ['Kos', 'Bika', 'Ikrek', 'Rák', 'Oroszlán', 'Szűz', 'Mérleg', 'Skorpió', 'Nyilas', 'Bak', 'Vízöntő', 'Halak'];
  R.JEGYGLIF = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
  R.HAZNEV = ['', 'Első', 'Második', 'Harmadik', 'Negyedik', 'Ötödik', 'Hatodik', 'Hetedik', 'Nyolcadik',
    'Kilencedik', 'Tizedik', 'Tizenegyedik', 'Tizenkettedik'];
  R.PLANETA = {
    0: ['Nap', '☉'], 1: ['Hold', '☽'], 2: ['Merkúr', '☿'], 3: ['Vénusz', '♀'], 4: ['Mars', '♂'],
    5: ['Jupiter', '♃'], 6: ['Szaturnusz', '♄'], 7: ['Uránusz', '♅'], 8: ['Neptunusz', '♆'], 9: ['Plútó', '♇'],
    10: ['Felsz.holdcs.(közepes)', '☊'], 11: ['Felsz.holdcs.(valódi)', '☊'], 12: ['Lilith', '⚸'],
    13: ['Priapus', '⚸'], 15: ['Chiron', '⚷'], 16: ['Pholus', ''], 17: ['Ceres', '⚳'], 18: ['Pallas Athene', '⚴'],
    19: ['Juno', '⚵'], 20: ['Vesta', '⚶'], 24: ['Lesz.holdcs.(közepes)', '☋'], 25: ['Lesz.holdcs.(valódi)', '☋']
  };
  // Eris, üstökösök, Nagy Magellán-felhő (CalcPlanetsPosition: swe_calc, efemerisz-idővel; saját adatfájl kell hozzájuk)
  R.PLANETA[146199] = ['Eris', ''];
  R.PLANETA[1009043] = ['Neowise (C/2020 F3)', ''];
  R.PLANETA[1009044] = ['Halley üstökös', ''];
  R.PLANETA[1009032] = ['67P/Csurjumov–Geraszimenko üstökös', ''];
  R.PLANETA[1009045] = ['\u2019Oumuamua üstökös', ''];
  R.PLANETA[1009046] = ['Hale–Bopp-üstökös', ''];
  R.PLANETA[14055] = ['Nagy Magellán-felhő', ''];
  R.SZAMOLT = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20];
  /**
   * Kisbolygók/aszteroidák (chkbKisBolygok, a Windows-os sorrendben): [id, név a beállításban, rövid felirat a keréken
   * (ha nincs jele – TPlanetConstInfoProvider.cPlanetLetter), adatfájl(ok) a swe/ephe alatt (ha a számításhoz kell)]
   */
  R.KISBOLYGOK = [
    [15, 'Chiron'], [16, 'Pholus'], [17, 'Ceres'], [18, 'Pallas Athene'], [19, 'Juno'], [20, 'Vesta'],
    [146199, 'Eris', 'Eris', ['s136199.se1']], [12, 'Lilith'],
    [1009043, 'Neowise (C/2020 F3)', 'Neow', ['ast999/s999043s.se1']], [1009044, 'Halley üstökös', 'Hall', ['ast999/s999044.se1']],
    [1009032, '67P/Csurjumov–Geraszimenko', 'Csur', ['ast999/s999032s.se1']], [1009045, '\u2019Oumuamua üstökös', 'Oumu', ['ast999/s999045.se1']],
    [1009046, 'Hale–Bopp-üstökös', 'Hale', ['ast999/s999046.se1']], [14055, 'Nagy Magellán-felhő', 'NMag-f', ['ast4/se04055.se1']]
  ];
  R.kisbolygo = function (id) { for (var i = 0; i < R.KISBOLYGOK.length; i++) if (R.KISBOLYGOK[i][0] === id) return R.KISBOLYGOK[i]; return null; };
  R.TENGELY = { 998: ['Ascendens', 'AC'], 999: ['Medium Coeli', 'MC'] };
  R.FENYSZOG = {
    1: ['Együttállás', 0, 15, '☌'], 2: ['Szembenállás', 180, 7.5, '☍'], 3: ['Negyedfény', 90, 4, '□'],
    4: ['Nyolcadfény', 45, 2, '∠'], 5: ['Három-nyolcadfény', 135, 2, '⚼'], 6: ['Harmadfény', 120, 5, '△'],
    7: ['Hatodfény', 60, 2.5, '⚹'], 8: ['Tizenkettedfény', 30, 1, '⚺'], 9: ['Öt-tizenkettedfény', 150, 1, '⚻'],
    // ötödfény ⊥, tizedfény ⫠ (rövid), két-ötödfény ⫫ – a hallgatók által megszokott jelek (a Windows-osban Q, ⊥, bQ)
    10: ['Ötödfény', 72, 3, '⊥'], 11: ['Tizedfény', 36, 2.5, '⫠'], 12: ['Két-ötödfény', 144, 3, '⫫']
  };
  R.HAZRENDSZER = { P: 'Placidus', R: 'Regiomontanus', C: 'Campanus', K: 'Koch', O: 'Porphyrius', A: 'Egyenlő' };
  R.VS = VS;

  R.pad = function (n) { return (n < 10 && n >= 0 ? '0' : '') + n; };
  R.esc = function (s) {
    return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  /** A Windows-os DoubleFokToStrW: csonkolás, nem kerekítés. mp === false: másodperc nélkül */
  R.fokStr = function (f, mp) {
    var s = Math.trunc(f) + '°', r = f - Math.trunc(f);
    if (r !== 0) {
      s += R.pad(Math.trunc(r * 60)) + '\'';
      r -= Math.trunc(r * 60) / 60;
      if (mp !== false && r !== 0) s += R.pad(Math.trunc(r * 3600)) + '"';
    }
    return s;
  };
  R.jegyben = function (lon) {
    var x = ((lon % 360) + 360) % 360, j = Math.floor(Math.floor(x) / 30);
    return { j: j, fok: x - j * 30 };
  };
  R.oraStr = function (h) {
    var s = h < 0 ? '−' : '+', t = Math.round(Math.abs(h) * 3600);
    return 'UTC' + s + R.pad(Math.floor(t / 3600)) + ':' + R.pad(Math.floor((t % 3600) / 60)) + (t % 60 ? ':' + R.pad(t % 60) : '');
  };
  R.glif = function (id) { return R.PLANETA[id] && R.PLANETA[id][1] ? R.PLANETA[id][1] + VS : ''; };
  R.jegyGlif = function (j) { return R.JEGYGLIF[j] + VS; };
  R.nev = function (id) { return R.PLANETA[id] ? R.PLANETA[id][0] : R.TENGELY[id] ? R.TENGELY[id][0] : String(id); };
  /* ---------- évszám, naptár ----------
   * Az évszám belül csillagászati (0 = i. e. 1, −62 = i. e. 63); a felületen és a .szk-ban történeti („i. e. 63”).
   * A naptár képletenként Gergely (alap, mint a Windows-os programban, visszavetítve) vagy Julián (a.naptar = 'J'). */
  R.EV_MIN = -2999; R.EV_MAX = 2999;          // i. e. 3000 – i. sz. 2999 (a Moshier-efemeriszek tartománya)
  R.evJo = function (ev) { return ev === Math.floor(ev) && ev >= R.EV_MIN && ev <= R.EV_MAX; };
  R.EV_HIBA = 'Az év i. e. 3000 és i. sz. 2999 között lehet.';
  R.evStr = function (ev) { return ev <= 0 ? 'i. e. ' + (1 - ev) : String(ev); };
  R.datumStr = function (y, mo, d, h, mi) {
    return R.evStr(y) + '.' + R.pad(mo) + '.' + R.pad(d) + (h === undefined ? '' : ' ' + R.pad(h) + ':' + R.pad(mi));
  };
  /** A naptári nap kezdetének (0h) Julián-napja – Meeus; julian: Julián-naptár, különben (visszavetített) Gergely */
  R.jdNap = function (ev, ho, nap, julian) {
    var y = ev, m = ho;
    if (m <= 2) { y--; m += 12; }
    var a = Math.floor(y / 100), b = julian ? 0 : 2 - a + Math.floor(a / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + nap + b - 1524.5;
  };
  /** Julián-nap → naptári dátum + másodperc a nap kezdetétől (egészre kerekítve) */
  R.jdBont = function (jd, julian) {
    var z = Math.floor(jd + 0.5), mp = Math.round((jd + 0.5 - z) * 86400);
    if (mp >= 86400) { z++; mp -= 86400; }
    var a = z;
    if (!julian) { var al = Math.floor((z - 1867216.25) / 36524.25); a = z + 1 + al - Math.floor(al / 4); }
    var b = a + 1524, c = Math.floor((b - 122.1) / 365.25), d = Math.floor(365.25 * c), e = Math.floor((b - d) / 30.6001);
    var nap = b - d - Math.floor(30.6001 * e), ho = e < 14 ? e - 1 : e - 13, ev = ho > 2 ? c - 4716 : c - 4715;
    return { ev: ev, ho: ho, nap: nap, ora: Math.floor(mp / 3600), perc: Math.floor(mp / 60) % 60, mp: mp % 60 };
  };
  /** Létező naptári nap-e (a Julián-naptárban pl. 1500.02.29 igen) */
  R.datumJo = function (ev, ho, nap, julian) {
    if (ho < 1 || ho > 12 || nap < 1 || nap > 31) return false;
    var t = R.jdBont(R.jdNap(ev, ho, nap, julian), julian);
    return t.ev === ev && t.ho === ho && t.nap === nap;
  };
  /** A hét napja (0 = vasárnap) */
  R.hetNapja = function (ev, ho, nap, julian) { return ((Math.floor(R.jdNap(ev, ho, nap, julian) + 1.5) % 7) + 7) % 7; };

  /* ---------- időzóna ----------
   * 1970 előtt (a Regio/… kivételzónáknál a megadott évig) a js/idozona-adat.js táblája számol: tzdb a backzone-nal
   * + tools/idozona/kivetelek.zi (a böngésző Intl-adatából a backzone hiányzik, és böngészőnként más tzdb-változat lehet).
   * Utána a böngésző Intl-adata (a tzdb szerint a backzone 1970 után már nem tér el). Tábla nélkül minden az Intl-ből. */
  var tzCache = {};
  function tzTabla(tz) {
    var D = R.IDOZONA;
    if (!D || !tz || !Object.prototype.hasOwnProperty.call(D.z, tz)) return null;
    if (tzCache[tz]) return tzCache[tz];
    var e = D.e.map(function (x) { var p = x.split(' '); return { perc: +p[0] / 60, kod: p[1], nyari: p[2] === '1' }; });
    var reszek = D.s[D.z[tz]].split(','), t = [], o = [e[parseInt(reszek[0], 36)]], ido = 0;
    for (var i = 1; i < reszek.length; i++) {
      var q = reszek[i].split(':');
      ido += parseInt(q[0], 36);   // az első delta abszolút (1970-től)
      t.push(ido * 1000); o.push(e[parseInt(q[1], 36)]);
    }
    var vegEv = (D.zonaVeg && D.zonaVeg[tz]) || D.veg;
    return (tzCache[tz] = { t: t, o: o, veg: Date.UTC(vegEv, 0, 1) });
  }
  /** A táblából: { perc, kod, nyari } a megadott UTC pillanatban, vagy null, ha ott már az Intl számol */
  function tzTablabol(utcMs, tz) {
    var d = tzTabla(tz);
    if (!d || utcMs >= d.veg) return null;
    var a = 0, b = d.t.length;                       // az utolsó átmenet, amely ≤ utcMs
    while (a < b) { var m = (a + b) >> 1; if (d.t[m] <= utcMs) a = m + 1; else b = m; }
    return d.o[a];
  }
  /** Az Intl-nek átadható név (a Regio/… kivételzónákat 1970 / a megadott év után az átvevő IANA-zóna viszi) */
  function intlNev(tz) { var u = R.IDOZONA && R.IDOZONA.utana; return (u && u[tz]) || tz; }
  /** A mai időponthoz (pl. „Most” gomb) az Intl.DateTimeFormat timeZone értéke */
  R.intlZonaNev = intlNev;
  function intlEltolas(utcMs, tz) {
    var f = new Intl.DateTimeFormat('en-US', { timeZone: intlNev(tz), hourCycle: 'h23', year: 'numeric', month: 'numeric',
      day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    var p = {}; f.formatToParts(new Date(utcMs)).forEach(function (x) { p[x.type] = x.value; });
    var d = new Date(0);
    d.setUTCFullYear(+p.year, +p.month - 1, +p.day); d.setUTCHours(+p.hour, +p.minute, +p.second, 0);
    return (d.getTime() - Math.floor(utcMs / 1000) * 1000) / 60000;
  }
  function zonaEltolas(utcMs, tz) { var x = tzTablabol(utcMs, tz); return x ? x.perc : intlEltolas(utcMs, tz); }
  /** Egy UTC pillanatban érvényes zónaeltolás percben */
  R.zonaEltolasUtc = function (utcMs, tz) { return zonaEltolas(utcMs, tz); };
  /** Helyi időből a zóna eltolása (perc) és a nyári időszámítás jelzése.
   *  lmt: a tábla szerint még helyi középidő volt (a zónanévadó város hosszúságával) */
  R.helyiZona = function (y, mo, d, h, mi, s, tz) {
    var dt = new Date(0); dt.setUTCFullYear(y, mo - 1, d); dt.setUTCHours(h, mi, s || 0, 0);
    var local = dt.getTime(), off1 = zonaEltolas(local, tz), t = local - off1 * 60000, off2 = zonaEltolas(t, tz);
    var utcMs = local - off2 * 60000, x = tzTablabol(utcMs, tz);
    if (x) return { percek: off2, nyari: x.nyari, utcMs: utcMs, lmt: x.kod === 'LMT' };
    var jan = zonaEltolas(Date.UTC(y, 0, 15), tz), jul = zonaEltolas(Date.UTC(y, 6, 15), tz);
    return { percek: off2, nyari: off2 > Math.min(jan, jul), utcMs: utcMs, lmt: false };
  };
  /** Rövid zónakód a .szk fájlba (pl. CET, CEST, EDT); ha nincs, UTC+hh:mm */
  R.zonaKod = function (utcMs, tz, orak) {
    var x = tzTablabol(utcMs, tz);
    if (x && /^[A-Za-z]+$/.test(x.kod)) return x.kod;
    function nev(loc) {
      try {
        var p = new Intl.DateTimeFormat(loc, { timeZone: intlNev(tz), timeZoneName: 'short' }).formatToParts(new Date(utcMs));
        for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') return p[i].value;
      } catch (e) { /* ismeretlen zóna */ }
      return '';
    }
    var k = x ? '' : nev('en-US');
    if (!x && (!k || /^(GMT|UTC)/.test(k))) k = nev('en-GB');
    if (!k || /^(GMT|UTC)[+-]/.test(k)) k = R.oraStr(orak).replace('−', '-');
    return k;
  };
  /** Zónaeltolás (perc) egy UT pillanatban egy adott helyen: ha a zóna története szerint akkor még helyi középidő (LMT)
   *  volt, a hely saját hosszúságával számol (a tzdb LMT-je a zónanévadó városé – a Windows-os program is a település
   *  hosszúságát veszi ilyenkor). */
  R.zonaEltolasHely = function (utcMs, tz, lon) {
    var x = tzTablabol(utcMs, tz);
    if (x && x.kod === 'LMT' && isFinite(lon)) return R.lmtPerc(lon);
    return zonaEltolas(utcMs, tz);
  };

  /* ---------- helyi közép- és valódi napidő ---------- */
  /** Helyi középidő (LMT) eltolása percben: 4 perc / hosszúsági fok, kerekítés nélkül */
  R.lmtPerc = function (lon) { return 4 * lon; };
  /**
   * Időegyenlet percben: E = helyi valódi (napóra szerinti, LAT) − helyi középidő (LMT), egy UT Julián-dátumra.
   * Ha a Swiss Ephemeris betöltődött (R.idoegyenletFv = swe_time_equ: a valódi csillagidő és a Nap látszólagos
   * rektaszcenziója – benne a földpálya excentricitása, a tengelyferdeség, a nutáció és az aberráció), azzal számol;
   * addig Meeus (Astronomical Algorithms, 28. fejezet, a 25. fejezet napképletével; ±3 mp).
   */
  R.idoegyenlet = function (jdUt) {
    if (R.idoegyenletFv) {
      var e = R.idoegyenletFv(jdUt);
      if (e !== null && isFinite(e)) return e;
    }
    return idoegyenletMeeus(jdUt);
  };
  function idoegyenletMeeus(jd) {
    var T = (jd - 2451545) / 36525, rad = Math.PI / 180;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * rad;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
      0.000289 * Math.sin(3 * M);
    var Om = (125.04452 - 1934.136261 * T) * rad, Lh = (218.3165 + 481267.8813 * T) * rad;
    var lam = (L0 + C - 0.00569 - 0.00478 * Math.sin(Om)) * rad;                       // látszólagos hossz
    var dPsi = (-17.20 * Math.sin(Om) - 1.32 * Math.sin(2 * L0 * rad) - 0.23 * Math.sin(2 * Lh) + 0.21 * Math.sin(2 * Om)) / 3600;
    var eps0 = 23 + (26 + (21.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T * T * T) / 60) / 60;
    var eps = (eps0 + (9.20 * Math.cos(Om) + 0.57 * Math.cos(2 * L0 * rad) + 0.10 * Math.cos(2 * Lh) - 0.09 * Math.cos(2 * Om)) / 3600) * rad;
    var alfa = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / rad;
    var E = L0 - 0.0057183 - alfa + dPsi * Math.cos(eps);
    E = ((E % 360) + 540) % 360 - 180;
    return 4 * E;
  }
  /** Előjeles „+12 p 34 mp” alak (percből) */
  R.percMpStr = function (p) {
    var t = Math.round(Math.abs(p) * 60);
    return (p < 0 ? '−' : '+') + Math.floor(t / 60) + ' p ' + R.pad(t % 60) + ' mp';
  };

  R.zonaErvenyes = function (tz) {
    if (tzTabla(tz)) return true;
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
