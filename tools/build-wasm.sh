#!/usr/bin/env bash
# Swiss Ephemeris -> WebAssembly (public/swe/swe.wasm), reprodukálható fordítás.
# Követelmény: git, python3, pip install ziglang
# Használat: tools/build-wasm.sh [swisseph-commit]
set -euo pipefail

COMMIT="${1:-a7a49ba}"   # aloistr/swisseph, 2026-11-22 (v2.10.04: új Delta T, fájlhatár-javítás, 2026. novemberi sepl/seas)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet https://github.com/aloistr/swisseph "$WORK/swisseph"
git -C "$WORK/swisseph" checkout --quiet "$COMMIT"
SRC="$WORK/swisseph"

EXPORTS=(swe_set_ephe_path swe_version swe_julday swe_revjul swe_utc_to_jd swe_deltat
         swe_calc_ut swe_calc swe_houses_ex swe_houses_ex2 swe_houses_armc swe_house_pos swe_fixstar2_ut
         swe_sidtime swe_get_ayanamsa_ut swe_set_sid_mode swe_difdeg2n swe_degnorm
         swe_solcross_ut swe_mooncross_ut swe_get_planet_name swe_rise_trans swe_pheno_ut swe_time_equ
         swe_close malloc free)
LDFLAGS=()
for f in "${EXPORTS[@]}"; do LDFLAGS+=("-Wl,--export=$f"); done

python3 -m ziglang cc -target wasm32-wasi -O2 -DNO_SWE_GLP -mexec-model=reactor \
  -o "$ROOT/public/swe/swe.wasm" \
  "$SRC"/{swecl,swedate,swehel,swehouse,swejpl,swemmoon,swemplan,sweph,swephlib}.c \
  "${LDFLAGS[@]}" -lm

# Adatfájlok: 600 éves blokkok i. sz. 600 – 2999 (a böngésző évszám szerint, igény szerint tölti be). Korábbra a
# tárhely mérete miatt nincs fájl: Moshier-efemerisz (sweph.js EPHE_BLOKKOK – a kettőnek egyeznie kell).
# MINDIG az összeset egyszerre és ugyanabból a commitból: régi és új generációs sepl/seas fájl egymás mellett
# a fájlhatár közelében fokos hibát adhat a Jupiterre és a Szaturnuszra (Swiss Ephemeris, 2026.11.21-i levél).
for b in _06 _12 _18 _24; do
  for p in sepl semo seas; do cp "$SRC/ephe/${p}${b}.se1" "$ROOT/public/swe/ephe/"; done
done
# A sefstars.txt NEM innen jön: a Windows-os Regiomontanus 2018-as katalógusa van a repóban (ugyanazok a pozíciók,
# és benne van mind a 737 csillag – az újabbal a ,32Dra nem található).

ls -la "$ROOT/public/swe/swe.wasm"
