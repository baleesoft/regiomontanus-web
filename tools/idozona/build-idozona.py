#!/usr/bin/env python3
"""
Történeti időzóna-tábla a böngészőnek: public/js/idozona-adat.js

    python3 tools/idozona/build-idozona.py [--tz 2026f] [--munka /tmp/regio-idozona]

Miért kell: a böngésző Intl-adatbázisa a tzdb alapértelmezett változata. Abban 1970 előtt egy
ország minden települése a zónanévadó város történetét kapja, és a backzone (a régebbi, országon
belüli eltérések) hiányzik. Ráadásul böngészőnként más tzdb-változat lehet benne.

Mit csinál:
  1. letölti a tzdb forrását a GitHubról (eggert/tz, a megadott címkével) és lefordítja a zic/zdump-ot;
  2. elkészíti a main.zi-t a backzone-nal (PACKRATDATA=backzone PACKRATLIST=zone.tab, a tzdb
     ajánlása a teljes történethez), és a kivetelek.zi-vel együtt zic-kel lefordítja;
  3. minden zónára (IANA-név, link és Regio/… kivétel) kiírja az átmeneteket 1800-tól 1970-ig
     (a kivételzónáknál a @utana évéig) a public/js/idozona-adat.js fájlba;
  4. önellenőrzés: a kiírt táblát véletlen időpontokban összeveti a lefordított zónafájlokkal
     (Python zoneinfo), és a kivételzónáknál ellenőrzi, hogy a @utana évtől egyeznek az átvevő zónával.

1970 után a tzdb szerint a backzone már nem tér el, ott a böngésző Intl-adata számol (kozos.js).

Kell hozzá: git, make, C-fordító (a zic/zdump fordításához), awk – csak a fejlesztői gépen, a
tárhelyre csak a kész public/js/idozona-adat.js kerül.

A tzdb közkincs (public domain); a kivetelek.zi a Regiomontanus része (AGPL-3.0).
"""
import argparse
import datetime
import json
import os
import random
import re
import subprocess
import sys
import zoneinfo

GYOKER = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
KIVETELEK = os.path.join(GYOKER, 'tools', 'idozona', 'kivetelek.zi')
KIMENET = os.path.join(GYOKER, 'public', 'js', 'idozona-adat.js')
TZ_REPO = 'https://github.com/eggert/tz'
ALAP_VEG = 1970          # eddig az évig (kizárólag) kerül a táblába az átmenet
KEZDET = 1800


def futtat(parancs, **kw):
    print('  $ ' + ' '.join(parancs), file=sys.stderr)
    return subprocess.run(parancs, check=True, **kw)


def tzdb_elokeszit(cimke, munka):
    forras = os.path.join(munka, 'tz-' + cimke)
    if not os.path.isdir(forras):
        futtat(['git', 'clone', '-q', '-c', 'advice.detachedHead=false', '--depth', '1',
                '--branch', cimke, TZ_REPO, forras])
    futtat(['make', '-s', '-C', forras, 'zic', 'zdump'])
    futtat(['make', '-s', '-C', forras, 'PACKRATDATA=backzone', 'PACKRATLIST=zone.tab', 'main.zi'])
    return forras


def utana_beolvas():
    """# @utana <zóna> <IANA-zóna> <év>"""
    ki = {}
    with open(KIVETELEK, encoding='utf-8') as f:
        for sor in f:
            m = re.match(r'#\s*@utana\s+(\S+)\s+(\S+)\s+(\d{4})\s*$', sor)
            if m:
                ki[m.group(1)] = (m.group(2), int(m.group(3)))
    return ki


def nevek(fajlok):
    """Az összes Zone és Link név a forrásfájlokból."""
    ki = set()
    for fajl in fajlok:
        with open(fajl, encoding='utf-8') as f:
            for sor in f:
                p = sor.split('#', 1)[0].split()
                if len(p) >= 2 and p[0] in ('Zone', 'Z'):
                    ki.add(p[1])
                elif len(p) >= 3 and p[0] in ('Link', 'L'):
                    ki.add(p[2])
    return sorted(ki)


IDO = re.compile(r'^(-?\d+)-(\d\d)-(\d\d)$')


def eltolas_mp(s):
    """+011620 / -05 / +0530 -> másodperc"""
    jel = -1 if s[0] == '-' else 1
    s = s[1:]
    h, m, mp = int(s[0:2]), int(s[2:4] or 0), int(s[4:6] or 0)
    return jel * (h * 3600 + m * 60 + mp)


def zdump_atmenetek(zdump, utvonal, veg_ev):
    """[(utc_mp vagy None az első sornál, eltolás_mp, rövidítés, nyári)]"""
    ki_szoveg = subprocess.run([zdump, '-i', '-c', '%d,%d' % (KEZDET, veg_ev), utvonal],
                               check=True, capture_output=True, text=True).stdout
    sorok = []
    for sor in ki_szoveg.splitlines():
        if not sor or sor.startswith('TZ='):
            continue
        p = sor.split('\t')
        datum, ido, elt = p[0], p[1], p[2]
        tobbi = p[3:]
        # a zdump a számszerű rövidítést (pl. +0220) elhagyja, ha az eltolással azonos
        rov = tobbi.pop(0) if tobbi and tobbi[0] != '1' else elt
        nyari = bool(tobbi) and tobbi[0] == '1'
        e = eltolas_mp(elt)
        if datum == '-':
            sorok.append((None, e, rov, nyari))
            continue
        m = IDO.match(datum)
        ev, ho, nap = int(m.group(1)), int(m.group(2)), int(m.group(3))
        t = (ido + '::').split(':')
        hh, mm, ss = int(t[0]), int(t[1] or 0), int(t[2] or 0)
        helyi = (datetime.date(ev, ho, nap) - datetime.date(1970, 1, 1)).days * 86400 + hh * 3600 + mm * 60 + ss
        sorok.append((helyi - e, e, rov, nyari))
    return sorok


def b36(n):
    jel = '-' if n < 0 else ''
    n = abs(n)
    jegyek = '0123456789abcdefghijklmnopqrstuvwxyz'
    s = ''
    while True:
        n, r = divmod(n, 36)
        s = jegyek[r] + s
        if n == 0:
            return jel + s


def ellenoriz(zonafajl, sorok, veg_mp, veletlen):
    """A tábla és a lefordított zónafájl összevetése: minden átmenet körül és véletlen pontokban."""
    zi = zoneinfo.ZoneInfo.from_file(open(zonafajl, 'rb'))
    utc = datetime.timezone.utc
    alap = datetime.datetime(1970, 1, 1, tzinfo=utc)
    pontok = [veletlen.randint(-5364662400, veg_mp - 1) for _ in range(60)]   # 1800-tól
    for t, _, _, _ in sorok[1:]:
        pontok += [t - 1, t, t + 1]
    hibak = 0
    for p in pontok:
        if p >= veg_mp:
            continue
        vart = tabla_keres(sorok, p)
        dt = alap + datetime.timedelta(seconds=p)
        if dt.year < 1800:
            continue
        valodi = int(dt.astimezone(zi).utcoffset().total_seconds())
        if vart != valodi:
            hibak += 1
    return hibak


def tabla_keres(sorok, utc_mp):
    e = sorok[0][1]
    for t, el, _, _ in sorok[1:]:
        if t > utc_mp:
            break
        e = el
    return e


def utana_ellenoriz(zoneinfo_dir, zona, atvevo, ev):
    a = zoneinfo.ZoneInfo.from_file(open(os.path.join(zoneinfo_dir, zona), 'rb'))
    b = zoneinfo.ZoneInfo.from_file(open(os.path.join(zoneinfo_dir, atvevo), 'rb'))
    utc = datetime.timezone.utc
    t = datetime.datetime(ev, 1, 1, tzinfo=utc)
    veg = datetime.datetime(2100, 1, 1, tzinfo=utc)
    while t < veg:
        if t.astimezone(a).utcoffset() != t.astimezone(b).utcoffset():
            raise SystemExit('HIBA: %s és %s eltér %s-kor (a @utana év után)' % (zona, atvevo, t.isoformat()))
        t += datetime.timedelta(hours=6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tz', default='2026f', help='a tzdb címkéje a GitHubon (eggert/tz)')
    ap.add_argument('--munka', default='/tmp/regio-idozona', help='munkakönyvtár (tzdb-forrás, lefordított zónák)')
    ap.add_argument('--ki', default=KIMENET)
    arg = ap.parse_args()

    os.makedirs(arg.munka, exist_ok=True)
    forras = tzdb_elokeszit(arg.tz, arg.munka)
    zoneinfo_dir = os.path.join(arg.munka, 'zoneinfo-' + arg.tz)
    main_zi = os.path.join(forras, 'main.zi')
    futtat([os.path.join(forras, 'zic'), '-d', zoneinfo_dir, main_zi, KIVETELEK])

    utana = utana_beolvas()
    for zona, (atvevo, ev) in utana.items():
        utana_ellenoriz(zoneinfo_dir, zona, atvevo, ev)

    zdump = os.path.join(forras, 'zdump')
    veletlen = random.Random(1436)            # ismételhető
    eltolasok, eltolas_index = [], {}
    sorozatok, sorozat_index = [], {}
    zonak, veg = {}, {}
    hibak = 0
    for nev in nevek([main_zi, KIVETELEK]):
        veg_ev = utana[nev][1] if nev in utana else ALAP_VEG
        sorok = zdump_atmenetek(zdump, os.path.join(zoneinfo_dir, nev), veg_ev)
        veg_mp = (datetime.date(veg_ev, 1, 1) - datetime.date(1970, 1, 1)).days * 86400
        hibak += ellenoriz(os.path.join(zoneinfo_dir, nev), sorok, veg_mp, veletlen)
        # kódolás: „eltolásindex” majd „,delta:eltolásindex” …; a delta másodperc, 36-os számrendszerben
        reszek, elozo = [], None
        for t, e, rov, ny in sorok:
            kulcs = '%d %s %d' % (e, rov, 1 if ny else 0)
            if kulcs not in eltolas_index:
                eltolas_index[kulcs] = len(eltolasok)
                eltolasok.append(kulcs)
            i = b36(eltolas_index[kulcs])
            if t is None:
                reszek.append(i)
            else:
                reszek.append(b36(t if elozo is None else t - elozo) + ':' + i)
                elozo = t
        s = ','.join(reszek)
        if s not in sorozat_index:
            sorozat_index[s] = len(sorozatok)
            sorozatok.append(s)
        zonak[nev] = sorozat_index[s]
        if veg_ev != ALAP_VEG:
            veg[nev] = veg_ev
    if hibak:
        raise SystemExit('HIBA: %d eltérés a tábla és a lefordított zónafájlok között' % hibak)

    adat = {
        'ver': arg.tz,
        'veg': ALAP_VEG,
        'zonaVeg': veg,
        'utana': {z: v[0] for z, v in utana.items()},
        'e': eltolasok,
        's': sorozatok,
        'z': zonak,
    }
    szoveg = ('/*\n'
              ' * idozona-adat.js – GENERÁLT (tools/idozona/build-idozona.py), kézzel ne szerkeszd.\n'
              ' * Az időzónák átmenetei %d-tól %d-ig: tzdb %s a backzone-nal (közkincs) + tools/idozona/kivetelek.zi.\n'
              ' * Formátum: e = „eltolás_mp rövidítés nyári”, s = sorozatok („kezdőindex,delta:index,…”, 36-os\n'
              ' * számrendszer, a delta UTC-másodperc), z = zónanév → sorozat. 1970 után (zonaVeg) az Intl számol.\n'
              ' */\n'
              '(function (g) { (g.Regio = g.Regio || {}).IDOZONA = %s; })'
              '(typeof window !== \'undefined\' ? window : globalThis);\n'
              % (KEZDET, ALAP_VEG, arg.tz, json.dumps(adat, ensure_ascii=False, separators=(',', ':'))))
    with open(arg.ki, 'w', encoding='utf-8', newline='\n') as f:
        f.write(szoveg)
    print('%s: %d zóna, %d különböző sorozat, %d eltolás, %d bájt'
          % (os.path.relpath(arg.ki, GYOKER), len(zonak), len(sorozatok), len(eltolasok), len(szoveg.encode('utf-8'))),
          file=sys.stderr)


if __name__ == '__main__':
    main()
