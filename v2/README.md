# Salinas Automoció · versió 2 (estil Old School Wrap)

Segona versió de la web del taller, inspirada en la web de cotxes que va fer DOSDUO (Old School Wrap):
càmera que recorre el cotxe servei a servei, franja de serveis, treballs reals numerats, seguiment per
matrícula i formulari per passos. En català, sense dependències (HTML + CSS + JS).

- En línia: https://beltranalvarezz.github.io/salinas-automocio/v2/
- En local: `npx http-server "Webs negocios/Salinas Automocio/Web" -p 5180` i obrir http://localhost:5180/v2/
  (amb doble clic a `index.html` no funcionen el vídeo ni algunes coses).

## On es canvia cada cosa

| Què | On |
|---|---|
| WhatsApp, correu, Google Analytics, horari, demo de matrícula | `assets/js/main.js`, objecte `CONFIG` a dalt de tot |
| Textos, serveis, preguntes freqüents, opinions | `index.html` (cada secció té un comentari en majúscules) |
| On mira la càmera a cada servei | `index.html`, atributs `data-fx` / `data-fy` (punt de la foto en %) i `data-z` (zoom) de cada `article.svc` |
| Colors i tipografia | `assets/css/web.css`, variables de `:root` |
| Fotos del taller | `assets/img/taller/foto-01..12.webp` |
| Fotos de la demo de seguiment | `assets/img/demo/etapa-0..7.webp` |
| Dades legals | `legal/*.html` (marcades en groc) |
| Pàgina 404 | `404.html` (i còpia a l'arrel del repo `../404.html`, que és la que fa servir GitHub Pages) |

## D'on surt cada dada

| Dada | Font |
|---|---|
| Nom, adreça, telèfon 938 03 91 77, horari | Fitxa de Google Maps «SLN Salinas Automoció», consultada el 16-12-2026 |
| Nota 4,7 i 129 opinions | Google Maps, 16-12-2026 (109×5★, 15×4★, 1×3★, 0×2★, 4×1★) |
| Les 3 opinions (Adrian Pérez, A MR, Fernando Cano) | Ressenyes públiques de Google, literals |
| Des de 1998, serveis, ITV amb hores reservades, recanvis amb garantia, Jeep/Chrysler/Dodge, clàssics | Web antiga salinasautomocio.com |
| Fotos 01–12 de «Treballs reals» | Web antiga (són petites, 600×401) |
| SEAT 1430 SLN i vídeo de restauració | Recreacions amb IA (Higgsfield) del cotxe del taller. A la web hi diu |
| Seguiment per matrícula | DEMO amb dades inventades. A la web hi diu |

## Pendent

1. **WhatsApp del taller**: ara el formulari envia al número de Beltrán (temporal per a la demo). Canviar `CONFIG.whatsapp`.
2. **Dades legals**: raó social, NIF/CIF i correu (marcats en groc a `legal/`).
3. **Seguiment per matrícula real**: cal un petit panell perquè el taller pugi l'estat i les fotos de cada cotxe (backend). Ara és una demo.
4. **Fotos noves**: les del taller són de baixa resolució. Amb Higgsfield (cal iniciar sessió al navegador) es poden fer imatges del cotxe per a cada servei.
5. **Domini propi**: quan es passi a salinasautomocio.com, canviar `canonical`, `og:url`, `og:image`, `sitemap.xml` i posar `robots.txt` a l'arrel.
6. **Google Analytics**: posar l'ID a `CONFIG.ga4` si el volen.
