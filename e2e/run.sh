#!/bin/zsh
# Roda os roteiros do cliente em ordem e copia os screenshots para screenshots/<tag>/.
# Uso: ./run.sh <udid> [tag]   (ex.: ./run.sh 13E4C59A-... v0.1.0)
# Pré-condição: build da tag instalada no simulador (bundle app.conceitos.budismo).
set -u
UDID=${1:?udid}; TAG=${2:-v0.1.1}
cd "$(dirname "$0")"
OUT=$(mktemp -d)
export MAESTRO_DRIVER_STARTUP_TIMEOUT=240000
rc=0
for f in 01-onboarding.yaml 02-unit1-lessons.yaml 03-meditation.yaml 04-persistence.yaml 05-history.yaml; do
  echo "=== $f"
  timeout 1500 maestro --device "$UDID" test --test-output-dir "$OUT/${f%.yaml}" "$f" || rc=1
done
mkdir -p "screenshots/$TAG"
find "$OUT" -name 'flow-*.png' -exec cp {} "screenshots/$TAG/" \;
exit $rc
