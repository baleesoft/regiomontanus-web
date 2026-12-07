# Regiomontanus – webes változat

A [Regiomontanus](https://regiomontanus.hu) asztrológiai program böngészős változata. Az eredeti Windows-os
(Delphi 6) program a Humanisztikus Asztrológia Iskola hallgatóinak készült ingyenes segédeszköz.

## Felépítés

A bolygók, házak és állócsillagok számítása a böngészőben fut: a Swiss Ephemeris 2.10.04 hivatalos
C-forrásából WebAssemblyre fordított modul olvassa a `.se1` adatfájlokat. A szervernek így nem kell
natív kódot futtatnia. A képlet-elemzést (fényszögek, házurak, énállapotok, életstratégia) egy
szerveroldali végpont (`api/szamol.php`), két képlet összevetését (keresztkapcsolati fényszögek) az
`api/osszevet.php` végzi, a településkeresést az `api/telepules.php`, a horoszkópolvasó szövegeit
az `api/olvaso.php`, a képletek közti keresést az `api/kereses.php`, a „Jegyek és játszmák” kártyát az
`api/jj.php` adja; ezek nem részei ennek a repónak (az olvasó szövegei az iskola tananyaga, ezért
csak a szerveren vannak). Nélkülük a program a pozíciókat és a kereket megmutatja, az elemzést nem, a településkereső
pedig egy rövid beépített listából keres.

```
public/                ← ez a tartalom kerül fel FTP-vel a tárhelyre
  swe/
    sweph.js           betöltő + csak olvasható WASI-réteg (függőség nélkül)
    swe.wasm           Swiss Ephemeris 2.10.04 (WebAssembly)
    ephe/              .se1 adatfájlok i. sz. 600 – 2999 (600 éves blokkok, igény szerint töltődnek; korábbra Moshier) + sefstars.txt
                       (a csillagkatalógus a Windows-os programéval azonos, 2018-as változat: ugyanazok a pozíciók)
  index.html           átirányítás az app/-ra
  app/                 a program: menüsor, eszköztár, mozaikos munkaasztal, részletes nézet, léptető
    app.js             vezérlés (menük, billentyűk, fájlkezelés, kép, nyomtatás, munkamenet)
    adatlap.js         „Születési képlet adatai” párbeszédablak
    telepules.js       településkereső mező (api/telepules.php)
    progr.js           a Progressziók menü ablakai (progressziós Hold, primer direkció, szolár, revolúciók)
    jegyzet.js         „Jegyzetek a horoszkóp elemeihez” (jobb kattintás a keréken; RTF, .mgj import/export) – adatbázisig kikapcsolva (Regio.FUNKCIO)
    mappa.js           a Windows-os Regiomontanus mappájának elérése (hors\, képek, csatolmányok; File System Access)
    kereses.js         „Keresés a képletek közt” és „Megnyitás névre kereséssel”
    kartyak.js         Kiegészítések: „Jegyek és játszmák”, „Születési értesítő” kártya
  js/kozos.js          közös nevek, jelek, formázás, időzóna (1970 előtt a js/idozona-adat.js táblája, utána a böngésző
                       IANA-adatbázisa), naptár (Gergely / Julián, i. e. évek; az év belül csillagászati: 0 = i. e. 1)
  js/idozona-adat.js   történeti időzóna-tábla 1800–1970 (generált: tools/idozona/build-idozona.py): tzdb a backzone-nal
                       + a történeti kivételzónák (Regio/…, pl. Kárpátalja)
  js/keplet.js         képletadat, zóna/LMT, Kos 0°, léptetés, planétaperspektíva, számítás (WASM + api/szamol.php)
  js/szk.js            a Windows-os program .szk képletfájljainak olvasása és írása (UTF-16LE, v3.1; a webes
                       kiegészítések: [Megjegyzes] elemenkénti jegyzetek, [Other] PictureData kicsinyített fénykép)
  js/hor.js            a magyar PLACIDUS v4.0 program horoszkópfájljainak (.hor, tömörítve .ho_) beolvasása: név, nem,
                       Gergely/Julián dátum, világidő / helyi középidő / zónaidő, koordináták, település, jegyzet, életesemények
  js/morinus.js        a Morinus program horoszkópfájljainak (.hor: egymás utáni Python-pickle-ök, 0. és bináris protokoll) beolvasása
  js/rtf.js            a Windows-os jegyzetek (RichEdit RTF, RegiomontanusWIN szimbólumok) és a .mgj fájl olvasása/írása
  js/nyomtatas.js      A4-es nyomtatási / exportálási lapkép SVG-ben (fejléc, kerék, táblák, lábléc)
  js/kerek.js          a képletkerék SVG-ben, a Windows-os program geometriája szerint (összevetésnél bi-kerék,
                       személyiségrajz-szűrő, data-olv jelölések a horoszkópolvasónak); a Beállítások › Megjelenítés
                       lehetőségei: jegyek és analóg planéták, tengelyek (Vertex, Keletpont, Koascendens, Sarki ASC),
                       házhatárok/házszámok, planéták, fokjelölők, énjelölő kör/háromszög, planétaméret, planéta fokszáma,
                       fényszögfajták és -jelek, fényszögelt elemek, fényszögvonalak a planétákig / az eredeti helyhez
  js/idotech.js        időbeli technikák: tranzit, progressziós Hold, primer (1° = 1 év) direkció, szolár, revolúció-kereső
  js/primer.js         valódi primer direkciók: Placidus-félív, zodiákális / mundán, Ptolemaiosz / Naibod / valódi napív kulcs
  js/tablak.js         a Táblázatok menü táblái
  js/suti.js           látogatottsági statisztika (Google Analytics 4) csak beleegyezéssel; a mérési azonosító a
                       js/ga-azonosito.js-ben – a nyilvános forrásban üres (nincs mérés, nincs sáv)
  js/egbolt.js         égbolt-nézet („mini Stellarium”): a képlet planétái a valódi égen, forgatható gömbön (Canvas 2D,
                       sztereografikus vetítés); nézőpont Föld / Nap / planéta, ekliptika- vagy horizont-keret
  js/egbolt-adat.js    az égbolt adatai (generált, lustán töltődik): 5044 csillag 6m-ig, csillagképvonalak, -határok, -nevek
  js/csillagkepek.js   az asztroszkóp adatai: a csillagképek ekliptikai hosszúság-ívei (IAU-határok és az alakzatok
                       csillagai szerint, J2000; generált)
  js/allocsillagok.js  a Windows-os program 737 állócsillaga (név, nómenklatúra, csillagkép latinul és magyarul)
  js/tarolo.js         beállítások, legutóbbi képletek, munkamenet (localStorage)
  js/beallini.js       a Windows-os program beállításfájlja (settings.ini) – betöltés és mentés (Beállítások › Betöltés fájlból /
                       Mentés fájlba); a webes beállítások a [WebRegiomontanus] szakaszban
  js/nyelv.js          a felület nyelve: magyar (alap) / angol (`?lang=en`, a választás megmarad); a megjelenő
                       szöveget fordítja (MutationObserver) a lang/<nyelv>.js szótárával; a data-nofordit részek kimaradnak
  lang/en.js           az angol szótár (generált: tools/i18n/build-lang.py)
  fonts/               asztrológiai jelek: Noto Sans Symbols / Symbols 2 részhalmaz (SIL OFL 1.1, OFL.txt) –
                       a 3. és 4. a választható Uránusz- és Plútó-jelek (⛢, ⯓, ⯖), az 5. a fényszögjelek ⊥ ⫠ ⫫ ∠
                       (Noto Sans Math);
                       Amatic SC, Bebas Neue, Source Sans 3 (SIL OFL 1.1) a Kiegészítések kártyáihoz;
                       a kártyák dizájnképei nem részei a repónak (a tárhelyen: kieg/)
  proba/               próbaoldal: pozíciók + képlet-elemzés (api/szamol.php) + .szk megnyitás
tools/
  build-wasm.sh        a swe.wasm reprodukálható fordítása a hivatalos forrásból
  genref.py            referenciaértékek a natív swetest-ből
  browsertest.py       a próbaoldal ellenőrzése headless böngészőben
  build-egbolt.py      a js/egbolt-adat.js előállítása a d3-celestial (BSD-3) adataiból (`npm pack d3-celestial`)
  build-csillagkepek.py  a js/csillagkepek.js előállítása (astropy; IAU-csillagképhatárok, Roman 1987, CDS VI/42;
                       az alakzatok a d3-celestial vonalas ábráiból, a csillagképek csillagai a Swiss Ephemeris sefstars.txt-jéből:
                       `python3 tools/build-csillagkepek.py <d3-celestial/data> <sefstars.txt>`)
  idozona/             a js/idozona-adat.js előállítása (`python3 tools/idozona/build-idozona.py [--tz 2026f]`),
                       a kivételzónák (kivetelek.zi) és a teszt (`node tools/idozona/teszt.js [<települési adatmappa>]`)
  i18n/en_szotar.py    az angol felület szótára (pontos szövegek + {0}-s mintázatok); `python3 tools/i18n/build-lang.py`
                       → public/lang/en.js; a szakkifejezések: i18n/FOGALMAK.md
```

## Nyelvek

A felület magyarul indul; angolul: `app/index.html?lang=en` vagy a menüsor jobb végén a nyelvválasztó (HU / EN).
A választás a böngészőben megmarad. Angolul is magyar marad: a képletnevek és más felhasználói adatok, a horoszkópolvasó
szövegei, a Jegyek és játszmák és a Születési értesítő kártya. Új szöveg a felületen: a magyar szöveg maga a kulcs –
ha nincs a szótárban, magyarul jelenik meg (a `tools/i18n/en_szotar.py`-be kell felvenni).

## Billentyűk

A Windows-os gyorsbillentyűk közül a böngésző fenntartja a Ctrl+N, Ctrl+W, Ctrl+Tab és Ctrl+F4 kombinációt,
ezért: új képlet **Alt+N**, bezárás **Alt+W**, váltás a megnyitott képletek közt **Alt+1…9**.
Változatlan: Ctrl+O, Ctrl+S, Ctrl+P, Ctrl+A, Ctrl+B/H/F/J/E (táblák), Ctrl+L (léptető), Ctrl+Q (horoszkópolvasó),
Esc (vissza a mozaikhoz).

## A swe.wasm újrafordítása

```bash
pip install ziglang
tools/build-wasm.sh            # alapértelmezés: aloistr/swisseph a7a49ba (2.10.04)
```

A `public/swe/ephe/` .se1 fájljait mindig együtt, ugyanabból a commitból kell cserélni (a szkript ezt teszi), és
feltöltéskor is mind egyszerre: régi és új generációs `sepl*/seas*` fájl egymás mellett a 600 éves fájlhatár közelében
fokos hibát adhat a Jupiter és a Szaturnusz helyében. Cserénél a `sweph.js` `ADAT_VER` értékét is át kell írni
(és a `sweph.js?v=` hivatkozást az `app/` és a `proba/` `index.html`-jében), hogy a böngésző ne keverje a régi
gyorsítótárazott fájlokat az újakkal.

## Történeti időzónák

A böngésző beépített időzóna-adatbázisa (Intl) a tzdb alapváltozata: 1970 előtt egy ország minden települése a
zónanévadó város történetét kapja, a régebbi, országon belüli eltérések (a tzdb `backzone` fájlja) hiányoznak, és
böngészőnként más tzdb-változat lehet benne. Ezért 1970 előtt a `js/idozona-adat.js` táblája számol: a tzdb a
`backzone`-nal (`PACKRATDATA=backzone PACKRATLIST=zone.tab`), kiegészítve a `tools/idozona/kivetelek.zi` történeti
kivételzónáival (`Regio/…`; ezek nem IANA-nevek, a `# @utana` sor adja meg, melyik IANA-zóna veszi át őket és mikortól).
1970 után marad az Intl (a tzdb szerint a backzone onnan már nem tér el).
A zónaidő bevezetése előtti időszakra (a tzdb „LMT”) a program a hely saját hosszúságából számolja a helyi középidőt
(nem a zónanévadó városéból). Választható a helyi valódi napidő (LAT, napóra szerinti idő) is: ekkor az időegyenletet a
Swiss Ephemeris `swe_time_equ` függvénye adja (a motor betöltése előtt egy Meeus-féle közelítés, ±3 mp). A települések zónáját a szerveroldali
települési adatbázis adja (koordinátából, a kivételzónákkal együtt).

Frissítés új tzdb-kiadáskor: `python3 tools/idozona/build-idozona.py --tz <címke>` (git, make, C-fordító kell hozzá;
a szkript a tábla minden zónáját összeveti a lefordított zónafájlokkal), utána `node tools/idozona/teszt.js`.

## Licenc

AGPL-3.0 (lásd `LICENSE`). A `public/fonts/` betűkészletei a Noto Project munkái, SIL Open Font License 1.1
(`public/fonts/OFL.txt`). A Swiss Ephemeris © Astrodienst AG, AGPL-3.0 / Swiss Ephemeris Professional
License kettős licenccel: <https://www.astro.com/swisseph/>. A csillagképhatárok az IAU hivatalos határai (Delporte 1930;
Roman 1987, CDS VI/42) – közkincs. Az égbolt-nézet csillag- és csillagképadatai, valamint az asztroszkóp alakzat-kiterjedései a d3-celestial-ből származnak:
Copyright (c) 2015, Olaf Frohn, BSD-3-Clause (`public/js/egbolt-adat.LICENSE`); eredeti források: XHIP (Anderson & Francis 2012),
IAU, Davenhall & Leggett (1989).
