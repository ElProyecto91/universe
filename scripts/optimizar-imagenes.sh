#!/usr/bin/env bash
# Convierte las imágenes JPG/JPEG de public/ a WebP al tamaño con el que se pintan.
# Los originales se mueven a assets-src/imagenes/<carpeta>/ (no se despliegan).
#
# Uso (desde la raíz del repo, con ImageMagick instalado):
#   bash scripts/optimizar-imagenes.sh
#
# Idempotente: si no queda ningún JPG/JPEG en las carpetas de la lista, no hace nada.
# Para una imagen nueva: déjala en public/<carpeta>/ como JPG y ejecuta el script.
set -euo pipefail

command -v convert >/dev/null || { echo "Falta ImageMagick (convert)"; exit 1; }

# carpeta : lado máximo en px : calidad
# El tamaño cubre la imagen más grande con que se pinta en esa pantalla, a 2x–3x de densidad (móviles Android actuales).
REGLAS=(
  "tzolkin:336:80"      # sellos: se pintan a 48–112 px (336 = 112 px a 3x)
  "cristales:520:80"    # miniaturas de 40–96 px; son apaisadas y se recortan al centro: el lado corto debe dar 96 px a 3x
  "ogham:704:80"        # cuadrícula y ficha de 128 px; apaisadas y recortadas: lado corto ≥ 128 px a 3x
  "elementos:1000:78"   # banner de ancho completo
  "arboles:1000:78"     # banner de ancho completo
  "pagan:1000:78"       # banner de ancho completo
  "plantas:900:80"      # láminas botánicas, alto máximo 320 px
)

convertidas=0
for regla in "${REGLAS[@]}"; do
  IFS=: read -r carpeta lado calidad <<< "$regla"
  destino_originales="assets-src/imagenes/$carpeta"
  shopt -s nullglob nocaseglob
  for f in public/"$carpeta"/*.jpg public/"$carpeta"/*.jpeg; do
    base="$(basename "${f%.*}")"
    mkdir -p "$destino_originales"
    convert "$f" -auto-orient -strip -resize "${lado}x${lado}>" -quality "$calidad" \
      "public/$carpeta/$base.webp"
    git mv "$f" "$destino_originales/$(basename "$f")" 2>/dev/null || mv "$f" "$destino_originales/"
    convertidas=$((convertidas + 1))
  done
  shopt -u nullglob nocaseglob
done
echo "Imágenes convertidas: $convertidas"
