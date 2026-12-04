#!/usr/bin/env bash
# Swiss Ephemeris 3 -> WebAssembly (public/swe/swe.wasm), reprodukálható fordítás.
# Követelmény: git, python3, pip install ziglang
# Használat: tools/build-wasm.sh [swisseph3-commit]
set -euo pipefail

COMMIT="${1:-d8cf0d5}"   # aloistr/swisseph3, 2026-12-04 (v3.00.00: JPL DE441, sepl*.se3, Moshier nélkül)
COMMIT2="${2:-a7a49ba}"  # aloistr/swisseph, 2026-11-22 (v2.10.04) – csak a Moshier-motorhoz (swe2.wasm)
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet https://github.com/aloistr/swisseph3 "$WORK/swisseph3"
git -C "$WORK/swisseph3" checkout --quiet "$COMMIT"
git clone --quiet https://github.com/aloistr/swisseph "$WORK/swisseph"
git -C "$WORK/swisseph" checkout --quiet "$COMMIT2"
SRC="$WORK/swisseph3"

EXPORTS=(swe_set_ephe_path swe_version swe_julday swe_revjul swe_utc_to_jd swe_deltat
         swe_calc_ut swe_calc swe_houses_ex swe_houses_ex2 swe_houses_armc swe_house_pos swe_fixstar2_ut
         swe_sidtime swe_get_ayanamsa_ut swe_set_sid_mode swe_difdeg2n swe_degnorm
         swe_solcross_ut swe_mooncross_ut swe_get_planet_name swe_rise_trans swe_pheno_ut swe_time_equ
         swe_close malloc free)
LDFLAGS=()
for f in "${EXPORTS[@]}"; do LDFLAGS+=("-Wl,--export=$f"); done

# -s: debuginformáció nélkül (2,1 MB helyett ~0,4 MB, a számítás ugyanaz).
# -DSE3_NOBUILTIN: a beépített 1200–2400-as efemerisz (sepl_12/sepl_18, ~4,8 MB) NEM kerül a swe.wasm-ba – a böngésző
# a .se3 fájlt igény szerint tölti, így egy képlethez ~2,4 MB elég.
python3 -m ziglang cc -target wasm32-wasi -O2 -s -DNO_SWE_GLP -DSE3_NOBUILTIN -mexec-model=reactor \
  -o "$ROOT/public/swe/swe.wasm" \
  "$SRC"/{swecl,swedate,swehel,swehouse,swejpl,swemmoon,swemplan,sweph,swephlib}.c \
  "${LDFLAGS[@]}" -lm

# Moshier-motor: az SE3-ból kikerült a Moshier-efemerisz. Ahol nincs .se3 fájl a szerveren (alapból i. sz. 600 előtt), ott a
# sweph.js ezt tölti be (csak akkor); .se1 bolygófájlt nem kap, így Moshier-módban számol (i. e. 3000 – i. sz. 3000).
python3 -m ziglang cc -target wasm32-wasi -O2 -s -DNO_SWE_GLP -mexec-model=reactor \
  -o "$ROOT/public/swe/swe2.wasm" \
  "$WORK/swisseph"/{swecl,swedate,swehel,swehouse,swejpl,swemmoon,swemplan,sweph,swephlib}.c \
  "${LDFLAGS[@]}" -lm

# Adatfájlok: sepl*.se3, 600 éves blokkok (bolygók, Hold, Ceres–Vesta, Chiron, Pholus egy fájlban; a régi
# sepl/semo/seas*.se1-et az SE3 nem olvassa). A böngésző az évszám szerint, igény szerint tölti; ami nincs a szerveren,
# arra az időszakra a Moshier-motor számol. Alapból i. sz. 600 – 2999 (a tárhely mérete miatt); pontosabban (DE441) korábbra is:
# BLOKKOK="m30 m24 m18 m12 m06 _00 _06 _12 _18 _24" tools/build-wasm.sh  (i. e. 3000-ig, ~2,4 MB/fájl).
# A blokklistának egyeznie kell a public/swe/sweph.js EPHE_BLOKKOK értékével.
for b in ${BLOKKOK:-_06 _12 _18 _24}; do
  cp "$SRC/ephe/sepl${b}.se3" "$ROOT/public/swe/ephe/"
done
# A sefstars.txt NEM innen jön: a Windows-os Regiomontanus 2018-as katalógusa van a repóban (ugyanazok a pozíciók,
# és benne van mind a 737 csillag – az újabbal a ,32Dra nem található).

ls -la "$ROOT/public/swe/swe.wasm" "$ROOT/public/swe/swe2.wasm"
