// A történeti időzóna-tábla (public/js/idozona-adat.js) és a kozos.js időzóna-függvényeinek ellenőrzése.
// Használat: node tools/idozona/teszt.js [<regiomontanus-web-api>/api/_data/telepules]
//   A települési mappa megadásával kiírja azt is, hogy a településekhez rendelt zónáknál hol tér el
//   a tábla a böngésző (itt a Node) Intl-adatától 1900 és 1969 között – vagyis mi változik a felhasználóknál.
'use strict';
const fs = require('fs'), path = require('path');
const pub = path.resolve(__dirname, '..', '..', 'public');
globalThis.window = globalThis;
require(path.join(pub, 'js/idozona-adat.js'));
require(path.join(pub, 'js/kozos.js'));
const R = Regio;

let hiba = 0;
function eq(nev, kapott, vart) {
  const ok = typeof vart === 'number' ? Math.abs(kapott - vart) < 1e-9 : kapott === vart;
  if (!ok) { hiba++; console.log('HIBA  ' + nev + ': ' + JSON.stringify(kapott) + ' (várt: ' + JSON.stringify(vart) + ')'); }
  else console.log('ok    ' + nev);
}
const helyi = (y, mo, d, h, mi, tz) => R.helyiZona(y, mo, d, h, mi, 0, tz);

// Budapest: LMT, a magyar nyári idők (Hungaricana-alapú tzdb-adat), 1970 után Intl
eq('Budapest 1880 LMT', helyi(1880, 6, 1, 12, 0, 'Europe/Budapest').percek, 76 + 20 / 60);
eq('Budapest 1880 lmt jelző', helyi(1880, 6, 1, 12, 0, 'Europe/Budapest').lmt, true);
eq('Budapest 1940.06.01 CET', helyi(1940, 6, 1, 12, 0, 'Europe/Budapest').percek, 60);
eq('Budapest 1941.06.01 CEST', helyi(1941, 6, 1, 12, 0, 'Europe/Budapest').percek, 120);
eq('Budapest 1941.06.01 nyári', helyi(1941, 6, 1, 12, 0, 'Europe/Budapest').nyari, true);
eq('Budapest 1941.06.01 kód', R.zonaKod(helyi(1941, 6, 1, 12, 0, 'Europe/Budapest').utcMs, 'Europe/Budapest', 2), 'CEST');
eq('Budapest 1956.06.03 CEST', helyi(1956, 6, 3, 12, 0, 'Europe/Budapest').percek, 120);
eq('Budapest 1958.06.01 CET (nem volt nyári idő)', helyi(1958, 6, 1, 12, 0, 'Europe/Budapest').percek, 60);
eq('Budapest 1981.04.18 CEST (Intl)', helyi(1981, 4, 18, 21, 49, 'Europe/Budapest').percek, 120);

// Kárpátalja: a Kyiv-zóna 1930–1941 között moszkvai időt adna
eq('Kyiv 1940.06.01 MSK', helyi(1940, 6, 1, 12, 0, 'Europe/Kyiv').percek, 180);
eq('Kárpátalja 1925.06.01 CET (Csehszlovákia)', helyi(1925, 6, 1, 12, 0, 'Regio/Karpatalja').percek, 60);
eq('Kárpátalja 1940.06.01 CET (Magyarország)', helyi(1940, 6, 1, 12, 0, 'Regio/Karpatalja').percek, 60);
eq('Kárpátalja 1942.06.01 CEST', helyi(1942, 6, 1, 12, 0, 'Regio/Karpatalja').percek, 120);
eq('Kárpátalja 1950.06.01 MSK', helyi(1950, 6, 1, 12, 0, 'Regio/Karpatalja').percek, 180);
eq('Kárpátalja 1990.12.01 CET', helyi(1990, 12, 1, 12, 0, 'Regio/Karpatalja').percek, 60);
eq('Kyiv 1990.12.01 EEST (tzdb)', helyi(1990, 12, 1, 12, 0, 'Europe/Kyiv').percek, 180);
eq('Kárpátalja 2010.01.15 EET (Intl, Europe/Kyiv)', helyi(2010, 1, 15, 12, 0, 'Regio/Karpatalja').percek, 120);
eq('Kárpátalja érvényes zóna', R.zonaErvenyes('Regio/Karpatalja'), true);
eq('Ismeretlen zóna', R.zonaErvenyes('Regio/Nincs'), false);

// backzone: Amszterdam (a tzdb alapváltozatában 1970 előtt Brüsszel története)
eq('Amszterdam 1935.12.01 AMT +0:19:32', helyi(1935, 12, 1, 12, 0, 'Europe/Amsterdam').percek, 19 + 32 / 60);

// A tábla és az Intl határa: 1970 után mindig az Intl
const t1970 = Date.UTC(1975, 5, 1);
eq('1975: tábla nem, Intl igen', R.zonaEltolasUtc(t1970, 'Europe/Budapest'), 60);

console.log(hiba ? '\n' + hiba + ' HIBA' : '\nMinden rendben.');

// Eltérés-jelentés: a települések zónái, tábla kontra Intl, 1900–1969 minden hónap 1-jén és 15-én 12:00 UT
const mappa = process.argv[2];
if (mappa) {
  const zonak = new Map();
  for (const f of fs.readdirSync(mappa)) {
    for (const sor of fs.readFileSync(path.join(mappa, f), 'utf8').split('\n')) {
      const p = sor.split('\t');
      if (p.length >= 6) zonak.set(p[5], (zonak.get(p[5]) || 0) + 1);
    }
  }
  function intl(utcMs, tz) {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric',
      day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const p = {}; f.formatToParts(new Date(utcMs)).forEach(x => { p[x.type] = x.value; });
    const d = new Date(0); d.setUTCFullYear(+p.year, +p.month - 1, +p.day); d.setUTCHours(+p.hour, +p.minute, +p.second, 0);
    return (d.getTime() - Math.floor(utcMs / 1000) * 1000) / 60000;
  }
  const sorok = [];
  for (const [tz, db] of zonak) {
    if (!R.IDOZONA.z.hasOwnProperty(tz)) { sorok.push([tz, db, 'NINCS a táblában', '']); continue; }
    let elter = 0, minta = 0, elso = '', max = 0;
    for (let y = 1900; y < 1970; y++) for (let m = 0; m < 12; m++) for (const d of [1, 15]) {
      const u = Date.UTC(y, m, d, 12), a = R.zonaEltolasUtc(u, tz);
      let b; try { b = intl(u, tz); } catch (e) { b = NaN; }
      minta++;
      if (Math.abs(a - b) > 1e-6) { elter++; max = Math.max(max, Math.abs(a - b)); if (!elso) elso = y + '.' + (m + 1) + '.' + d; }
    }
    if (elter) sorok.push([tz, db, elter + '/' + minta + ' minta, max ' + Math.round(max) + ' perc', 'először ' + elso]);
  }
  sorok.sort((x, y) => y[1] - x[1]);
  console.log('\nTelepülések zónái, ahol a tábla 1900–1969 között eltér a Node Intl-adatától (' + process.versions.tz + '):');
  console.log('zóna\ttelepülés\teltérés\t');
  for (const s of sorok) console.log(s.join('\t'));
  console.log('\n' + sorok.length + ' zóna a ' + zonak.size + '-ből.');
}
process.exitCode = hiba ? 1 : 0;
