# site/ — web de Yield Lean (pixel farm + Phantom)

Sitio estático sin build ni dependencias npm: HTML, CSS, JS y fuentes/iconos locales. Se sirve
tal cual desde GitHub Pages (rama `main`, carpeta `/site`) o cualquier hosting estático. Dominio
previsto: **https://yieldlean.farm** (meta/canonical ya apuntan ahí; mientras el DNS no exista, el
espejo activo es https://aethel369.github.io/solana-yield-farm-lean/).

> **No añadir `site/CNAME` hasta que el DNS de `yieldlean.farm` apunte al hosting.** Si se añade
> antes, GitHub Pages redirige el espejo `.github.io` al dominio (todavía inexistente) y la web
> deja de cargar. Cuando el DNS esté listo: `printf 'yieldlean.farm\n' > site/CNAME` y configurar
> el dominio en Pages.

## Archivos

* `index.html` — página bilingüe ES/EN; cada texto traducible lleva `data-en="..."` (el ES es el
  contenido base). Secciones: hero con estado del Fair Launch, **pase de granjero / wallet**,
  Fair Launch, proofs y bounties, token `$YL`, guía + FAQ y footer.
* `styles.css` — tema pixel art de granja (paleta verde/tierra/oro, fuentes pixel locales,
  bordes duros, responsive a 1440/880/620 px, `prefers-reduced-motion`).
* `config.js` — único lugar a editar para direcciones, hashes, fechas, RPC y enlaces.
  Incluye `rpc` (QuikNode demo público, soporta CORS y `getTokenAccountsByOwner`) y `rpcFallback`
  (`api.mainnet-beta.solana.com`).
* `app.js` — rellena direcciones/enlaces/bounties, botones de copiar, fase + contador
  (`notice → open → closed → refund`), conmutador ES/EN (`localStorage`) y la integración
  **Phantom**.
* `fonts/` — `PressStart2P-400.woff2`, `Silkscreen-400.woff2`, `Silkscreen-700.woff2` (locales,
  sin CDN; licencias OFL).
* `img/` — `avatar-800.png`, `banner-1500x500.png` (marca pixel art) e `img/icons/*.png`
  (iconos pixel generados por `tools/make_icons.py`).
* `tools/make_icons.py` — script determinista que dibuja los iconos 24×24 y los escala ×4 a PNG
  de 96×96 (`python3 tools/make_icons.py`).
* `.nojekyll` — evita el procesado Jekyll en GitHub Pages.

## Conexión Phantom (escritorio)

* Detecta `window.phantom.solana` (extensión de navegador de Phantom para escritorio) y, como
  compatibilidad, `window.solana.isPhantom`. Si no existe, abre el diálogo «Phantom no detectada»
  con instrucciones y enlace de descarga.
* `connect()`: pide autorización a Phantom y muestra la dirección pública. Reconexión silenciosa
  con `connect({ onlyIfTrusted: true })` si el usuario ya confió en el sitio.
* Escucha eventos `connect`, `disconnect` y `accountChanged` para mantener la UI sincronizada.
* **Solo lectura:** lee la dirección, el saldo SOL (`getBalance`) y el saldo `$YL`
  (`getTokenAccountsByOwner` con el mint de `config.js`) desde un RPC público de mainnet-beta.
  No solicita frase semilla, no pide firma y no envía transacciones. La clave nunca sale de
  Phantom.
* Si el usuario rechaza la conexión (código 4001) o Phantom no responde, se muestra un aviso
  breve (toast) sin bloquear la página.
* Privacidad: los saldos se consultan directamente desde el navegador al RPC configurado; la web
  no tiene backend ni analítica.

## Datos y mantenimiento

Los datos on-chain son los del 2026-12-17/21 (anuncio y apertura del Fair Launch). El contador y
la fase se calculan con el reloj del navegador a partir de `opens` (2026-12-21T16:00:00Z),
`closes` (2026-12-28T16:00:00Z) y `refunds` (2026-12-30T16:00:00Z).

1. Antes de anunciar la apertura (hecho 2026-12-21): re-ejecutar `review_fair_launch` y
   `check_presale`; si cambia algo, editar `config.js` y volver a desplegar.
2. Tras el `Finalize` (2026-12-28): añadir el pool, el NFT de posición y la granja abierta en la
   sección de granja; mientras no exista granja, mantener «la primera granja aún no está abierta»
   y «yield previsto USDC/ISOL» sin prometer rendimiento.
3. Cuando el repo se mueva a `github.com/Yield-Lean`, actualizar `links.repo`, `threatModel`,
   `fairLaunchDoc`, `auditDoc` y `verifyGuide` en `config.js` y los enlaces del repo en docs.
4. RPC: si el endpoint público falla o cambia, editar `rpc`/`rpcFallback` en `config.js`. Se
   necesita un RPC con CORS y `getTokenAccountsByOwner` (no sirve uno que bloquee consultas
   indexadas).

## Probar en local

```sh
cd site
python3 -m http.server 8765
# http://127.0.0.1:8765/
```

Comprobaciones realizadas en el rediseño: carga sin errores, fuentes locales cargadas, 0 imágenes
rotas, sin desbordamiento horizontal a 1440 y 390 px, modal de Phantom ausente, conexión/
desconexión con Phantom simulado (dirección + saldos SOL y `$YL`), cambio ES/EN y botones de
copiar.

## Desplegar

El workflow `.github/workflows/pages.yml` publica `site/` en GitHub Pages con cada push a `main`
que toque `site/**`:

```sh
gh run list --workflow "Deploy site to GitHub Pages" --limit 3
# URL espejo: https://aethel369.github.io/solana-yield-farm-lean/
```
