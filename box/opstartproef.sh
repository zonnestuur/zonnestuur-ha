#!/usr/bin/env bash
# Laat een SD-kaartbeeld echt opstarten (systemd met alle diensten, in een afgeschermde omgeving) en kijkt of de app het doet.
#   sudo opstartproef.sh box.img
# Draait op een ARM-machine. Wat dit NIET toetst: de wifi-chip, de kernel en de sd-kaart van een echte Raspberry Pi.
set -euo pipefail
IMG="$1"; M=/mnt/proef; N=boxproef
fout() { echo "::error title=Opstartproef::$1"; exit 1; }
LOOP="$(losetup -Pf --show "$IMG")"
klaar() {
  set +e
  machinectl terminate "$N" 2>/dev/null; sleep 2
  umount "$M/boot/firmware" 2>/dev/null; umount "$M" 2>/dev/null; losetup -d "$LOOP"; docker rm -f motorproef >/dev/null 2>&1
}
trap klaar EXIT
mkdir -p "$M"; mount "${LOOP}p2" "$M"; mkdir -p "$M/boot/firmware"; mount "${LOOP}p1" "$M/boot/firmware"
IMAGES="$M/opt/zonnestuur/motor/images"
ls -lh "$IMAGES" || fout "de koppelmotor zit niet in het beeld"
HA="$(ls "$IMAGES"/*home-assistant_stable.tar 2>/dev/null | head -1)"
[ -n "$HA" ] || fout "de koppelmotor zit niet in het beeld"
# de koppelmotor draait in zijn eigen omgeving; die proef doen we apart (hieronder)
ln -sf /dev/null "$M/etc/systemd/system/zonnestuur-motor.service"
ln -sf /dev/null "$M/etc/systemd/system/zonnestuur-motor.path"
echo "Opstarten…"
systemd-run --unit="$N" --collect systemd-nspawn -q -D "$M" --machine="$N" --boot --resolv-conf=copy-host --private-users=no
VER="$(basename "$(readlink "$M/opt/zonnestuur/current")")"
S=0
for i in $(seq 1 90); do
  sleep 2
  if curl -fsS -m 5 http://127.0.0.1/api/status -o /tmp/status.json 2>/dev/null; then S=$((i * 2)); break; fi
done
inbox() { systemd-run -q --machine="$N" --pipe --wait "$@" 2>&1; }
if [ "$S" = 0 ]; then
  inbox /usr/bin/systemctl status zonnestuur.service --no-pager -l | tail -25 | tee /tmp/uit.txt || true
  inbox /usr/bin/journalctl -u zonnestuur.service --no-pager | tail -25 | tee -a /tmp/uit.txt || true
  journalctl -u "$N" --no-pager | tail -30 | tee -a /tmp/uit.txt || true
  fout "de app antwoordt niet na 3 minuten: $(tail -c 1500 /tmp/uit.txt | tr '\n' ' ')"
fi
python3 - "$VER" <<'PY' || fout "verkeerde versie in de app"
import json, sys
d = json.load(open("/tmp/status.json"))
print("versie", d.get("version"))
sys.exit(0 if d.get("version") == sys.argv[1] else 1)
PY
# eerste start: naar het welkom, en elke pagina die een nieuwe klant ziet
curl -fsS -o /dev/null -w '%{redirect_url}\n' http://127.0.0.1/ | grep -q 'start=1' || fout "de eerste start gaat niet naar het welkomstscherm"
for p in "apparaten?start=1" "kennismaking?start=1" instellingen hulp wifi api/koppel/huis; do
  curl -fsS -m 20 -o /dev/null "http://127.0.0.1/$p" || fout "pagina $p geeft een fout"
done
sleep 5
inbox /usr/bin/systemctl is-active zonnestuur.service | grep -qx active || fout "de app is weer gestopt"
inbox /usr/bin/systemctl --failed --no-legend --no-pager | tee /tmp/mislukt.txt || true
grep -q 'zonnestuur' /tmp/mislukt.txt && fout "een dienst van Zonnestuur start niet: $(tr '\n' ' ' < /tmp/mislukt.txt)"
machinectl terminate "$N" || true; sleep 3
echo "Koppelmotor starten…"
docker load -q -i "$HA"
mkdir -p /tmp/ha && printf 'default_config:\n' > /tmp/ha/configuration.yaml
docker run -d --name motorproef --network host -v /tmp/ha:/config ghcr.io/home-assistant/home-assistant:stable >/dev/null
K=0
for i in $(seq 1 90); do sleep 2; if curl -fsS -m 5 http://127.0.0.1:8123/api/onboarding -o /tmp/on.json 2>/dev/null; then K=$((i * 2)); break; fi; done
[ "$K" != 0 ] || fout "de koppelmotor antwoordt niet na 3 minuten: $(docker logs --tail 15 motorproef 2>&1 | tr '\n' ' ' | tail -c 1200)"
echo "::notice title=Opstartproef gelukt::versie $VER, app na $S s, koppelmotor na $K s. Mislukte diensten: $(tr '\n' ' ' < /tmp/mislukt.txt)"
