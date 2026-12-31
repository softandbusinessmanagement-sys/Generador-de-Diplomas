#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== Diplomas Web UC: verificación del proyecto =="
echo "Directorio: $(pwd)"
echo

echo "== 1/5 TypeScript =="
npm run typecheck
echo

echo "== 2/5 ESLint =="
npm run lint
echo

echo "== 3/5 Pruebas =="
npm test
echo

echo "== 4/5 Build de producción =="
npm run build
echo

echo "== 5/5 Estado Git =="
git status -sb
git log --oneline -3
echo

if [ "${1:-}" = "--push" ]; then
  echo "== Publicando en GitHub =="
  git push origin main
fi

echo "Verificación completada."
