# site/ — plataforma de yield farming Yield Lean (pixel farm + Phantom)

Web bilingüe (ES/EN) que funciona como **plataforma real de yield farming** sobre el programa
inmutable `Hex9cpYwiLWrqYVaGmGvEMVRzRNgSMkAzwCj5LAFCGBk`: explora granjas on-chain, muestra
posiciones del usuario, y permite **depositar, retirar, harvest, reclamar recompensas, salida de
emergencia y abrir granjas permissionless** firmando cada transacción en **Phantom de escritorio**.
No es custodial: nunca pide frase semilla ni custodia claves; la web solo lee datos públicos por
RPC y muestra la transacción a Phantom para que el usuario la apruebe.

Dominio previsto: **https://yieldlean.farm** (meta/canonical apuntan ahí; mientras el DNS no
exista, el espejo activo es https://aethel369.github.io/solana-yield-farm-lean/).

> **No añadir `site/CNAME` hasta que el DNS de `yieldlean.farm` apunte al hosting.** Si se añade
> antes, GitHub Pages redirige el espejo `.github.io` al dominio (todavía inexistente) y la web
> deja de cargar. Cuando el DNS esté listo: `printf 'yieldlean.farm\n' > site/CNAME` y configurar
> el dominio en Pages.

## Build

`site/app.js` es un bundle IIFE generado con `esbuild` desde `site/src/main.js` (dependencias
`@solana/web3.js`, `@solana/spl-token`, `bs58`, `buffer`); se commitea el bundle para que Pages lo
sirva sin build en CI.

```sh
cd site
npm ci
npm run build     # regenera app.js (minificado, sin sourcemap)
npm run dev       # build con sourcemap + watch
```

## Archivos

* `index.html` — página bilingüe ES/EN; cada texto traducible lleva `data-en="..."` (el ES es el
  contenido base). Secciones: hero con estado del Fair Launch, wallet/plataforma `#farm`, Fair
  Launch, proofs y bounties, token `$YL`, guía + FAQ y footer.
* `styles.css` — tema pixel art de granja (paleta verde/tierra/oro, fuentes pixel locales,
  bordes duros, responsive a 1440/880/620 px, `prefers-reduced-motion`).
* `config.js` — único lugar a editar para direcciones, hashes, fechas, RPC y enlaces.
  Incluye `rpc` (QuikNode demo público, soporta CORS y `getTokenAccountsByOwner`) y `rpcFallback`
  (`api.mainnet-beta.solana.com`).
* `src/main.js` + `src/global-shim.js` — código fuente de la web: i18n, copiar, fases/contador,
  wallet Phantom, lectura/escritura on-chain (`getProgramAccounts`, parseo de granjas/posiciones,
  `accrue`/`settle` en JS, construcción de instrucciones) y UI de la plataforma.
* `app.js` — bundle generado (no editar a mano).
* `fonts/` — `PressStart2P-400.woff2`, `Silkscreen-400.woff2`, `Silkscreen-700.woff2` (locales,
  sin CDN; licencias OFL).
* `img/` — `avatar-800.png`, `banner-1500x500.png` (marca pixel art) e `img/icons/*.png`
  (iconos pixel generados por `tools/make_icons.py`).
* `tools/make_icons.py` — script determinista que dibuja los iconos 24×24 y los escala ×4 a PNG
  de 96×96 (`python3 tools/make_icons.py`).
* `.nojekyll` — evita el procesado Jekyll en GitHub Pages.

## Plataforma on-chain (programa YieldFarm)

Instrucciones soportadas (mismos layouts/PDAs que `clients/ts` y `YieldFarm/Program.lean`):

| Acción | Instrucción | Notas |
|---|---|---|
| Abrir granja | `initializeFarm` (tag 0) | Crea granja (152 B), autoridad PDA `["farm", farm]`, ATAs de vaults; transfiere el presupuesto completo `rate × (stop-start)` al reward vault. Cualquiera puede abrirla. |
| Depositar | `deposit` (tag 1) | Crea una posición nueva (104 B, firmada por Phantom) o añade a la existente; transfiere stake al vault. |
| Retirar | `withdraw` (tag 2) | Devuelve stake; conserva recompensas pendientes. |
| Harvest | `settle` (tag 3) | Actualiza `accW/accF/last` de la granja; permissionless (cualquier wallet conectada paga la fee). |
| Reclamar | `claimRewards` (tag 4) | Transfiere las recompensas acumuladas de la posición desde el reward vault. |
| Salida de emergencia | `emergencyExit` (tag 5) | Devuelve el stake completo y **renuncia a las recompensas no reclamadas**; pide confirmación en un diálogo. |

Detalles de la UI:

* Lista de granjas reales vía `getProgramAccounts` filtrado por `YFARM001`; estados
  Próxima/Activa/Finalizada según el slot on-chain (`getSlot`). Al seleccionar una granja se leen
  sus vaults/mints (`getParsedAccountInfo`) y se muestran stake total, reward vault, presupuesto,
  rate, calendario y mint addresses con los saldos del usuario.
* Posiciones del usuario vía `getProgramAccounts` filtrado por `YFPOS001` + owner (offset 40).
  Si hay varias, se elige con un selector; se ofrece «Nueva posición» para crear otra cuenta.
  Las recompensas se calculan con la misma matemática on-chain (`accrueAt`/`owedAt`, aritmética
  BigInt de 64 bits).
* Las transacciones se construyen con `@solana/web3.js` (`Transaction`), se firman en Phantom
  (`provider.signTransaction`) y se confirman consultando `getSignatureStatuses` por HTTP; la UI
  muestra el enlace al Explorer y errores mapeados (códigos custom 1–9, fondos insuficientes,
  cancelación en Phantom).
* La primera granja del proyecto (USDC/ISOL) abre tras el settlement del Fair Launch; mientras
  tanto la plataforma muestra las granjas reales existentes y permite abrir granjas permissionless.

## Wallets + seguridad

* **Selector de wallet interactivo:** detecta y conecta **Phantom** (`window.phantom.solana`,
  aunque alguna versión no exponga `isPhantom`), **Solflare**, **Backpack** (`window.backpack` /
  `window.xnft.solana`), **Coin98**, **Glow**, **OKX Wallet**, **Bitget Wallet**, **Bybit Wallet**,
  **Trust Wallet**, **MathWallet**, **Nightly**, **Exodus**, **XDEFI**, **Magic Eden**, **Jupiter**,
  **Clover**, **Brave Wallet**, **Zeal**, **SafePal**, **OneKey**, **Coinbase Wallet** y cualquier
  wallet **Wallet Standard** vía `@wallet-standard/app` (`standard:connect`,
  `solana:signTransaction`, `standard:events`, `standard:disconnect`). El modal muestra las
  detectadas y una sección «Otras wallets de Solana» con enlaces oficiales de instalación para las
  no detectadas; permite reintentar la detección y explica los casos habituales: extensión
  deshabilitada/otro navegador, `file://` o iframes. La detección se repite durante 9 s tras cargar
  y al enfocar la pestaña. No hay botón de diagnóstico.
* **Causa típica de «Phantom instalada pero no detectada»:** Phantom solo inyecta su provider en
  `https://`, `http://localhost` o `127.0.0.1`; no inyecta en `file://` ni en iframes. Si se abre
  `site/index.html` con doble clic no aparecerá; usar la URL publicada o un servidor local.
* `connect()` directo o `standard:connect`; reconexión silenciosa con `onlyIfTrusted` para
  proveedores inyectados; se escuchan `connect`/`disconnect`/`accountChanged` o
  `standard:events` para mantener la UI sincronizada.
* Muestra dirección, saldo SOL (`getBalance`) y saldo `$YL` (`getTokenAccountsByOwner`); botones
  para copiar dirección y abrir el Explorer.
* **Vista previa + simulación antes de firmar:** cada acción construye la transacción, la simula
  por JSON-RPC (`simulateTransaction`, `sigVerify:false`, `replaceRecentBlockhash:true`) y, si la
  simulación falla, **no** pide firma. Si pasa, abre un modal con el título de la acción, importes,
  granja, posición, programa, red y compute units; las acciones destructivas (salida de emergencia,
  abrir granja) se marcan en rojo con el aviso de renuncia/irreversibilidad. Solo tras confirmar
  se pide la firma a la wallet; cancelar no llama a `signTransaction`.
* **Panel «Seguridad on-chain»:** botón que verifica en vivo contra mainnet el programa
  (`executable`, loader upgradeable oficial, ProgramData igual a `config.js`, variante 3, upgrade
  authority `NONE`, y SHA-256 del bytecode igual a `buildHash`). Muestra el resultado detallado y
  el pill `VERIFICADO`/`NO COINCIDE`.
* **No custodial:** la web nunca pide frase semilla ni firma por sí sola; solo construye y simula
  la transacción para que la wallet la apruebe. Privacidad: las consultas van directas del
  navegador al RPC configurado; no hay backend ni analítica.

## Datos y mantenimiento

Los datos on-chain son los del 2026-12-17/21 (anuncio y apertura del Fair Launch). El contador y
la fase se calculan con el reloj del navegador a partir de `opens` (2026-12-21T16:00:00Z),
`closes` (2026-12-28T16:00:00Z) y `refunds` (2026-12-30T16:00:00Z).

1. Tras el `Finalize` (2026-12-28): cuando exista la primera granja del proyecto, abrirla on-chain
   con el reward vault fondeado; la web la listará automáticamente (no hace falta hardcodearla).
2. Si se cambia `program`/RPC/hash/fechas, editar `config.js` y volver a desplegar.
3. Cuando el repo se mueva a `github.com/Yield-Lean`, actualizar `links.*` en `config.js` y los
   enlaces del repo en docs.
4. RPC: si el endpoint público falla o cambia, editar `rpc`/`rpcFallback`. Se necesita un RPC con
   CORS y soporte de `getProgramAccounts` + `getTokenAccountsByOwner`.

## Probar en local

**No abrir `site/index.html` con doble clic (`file://`)**: Phantom y las demás wallets solo inyectan
su provider en `https://`, `http://localhost` o `127.0.0.1`; en `file://` nunca aparecerán. Usa el
lanzador (sirve la carpeta y abre el navegador en `http://127.0.0.1:8765/`):

```sh
cd site
./serve.sh          # o: bash serve.sh   → http://127.0.0.1:8765/
```

En el Escritorio hay acceso directo: `Abrir Yield Lean Farm.sh` / `Abrir Yield Lean Farm.desktop`.
Para desarrollo:

```sh
cd site
npm ci && npm run build
python3 -m http.server 8765 --bind 127.0.0.1
# http://127.0.0.1:8765/
```

Comprobaciones realizadas:
* Carga sin errores en mainnet (bundle con `@solana/web3.js`), lista real con la granja mainnet
  finalizada, estado `FINALIZADA`, lectura de vaults/mints y posición del launcher (`0.699999`
  reclamables).
* QA en navegador con Phantom simulado (incluido el caso sin flag `isPhantom` y detección tardía
  con el modal abierto), 15 wallets directas simuladas (Phantom, Solflare, Backpack, Coin98, Glow,
  OKX, Bitget, Bybit, Trust, MathWallet, Nightly, Exodus, Magic Eden, Jupiter, Brave) y una wallet
  Wallet Standard simulada (`wallet-standard:register-wallet`): selector de wallets, sección «Otras
  wallets de Solana» con enlaces de instalación, conexión/desconexión (probada con OKX), saldos,
  selector de posición, disposición de botones, preview de presupuesto, **vista previa con
  simulación OK** (compute units) y cancelación sin firma. Verificación on-chain del programa:
  `VERIFICADO` con los 6 checks y `sha256 00291c9e…a7185`. Aviso específico al abrir desde
  `file://`. Cambio ES/EN y responsive (1440/390 sin overflow).
* **End-to-end en devnet (real, firmado con wallet de prueba):** con el flujo nuevo de vista
  previa: depósito de 50 tokens creando posición (`SIMULACIÓN OK ~10.781 compute units`, firma
  Phantom simulada, confirmada on-chain) y retiro de 10 con la wallet **Wallet Standard** simulada
  (`Firmar en Mock Standard Wallet`, confirmada; stake 40). En la ronda anterior se validaron
  además abrir granja permissionless, retirar, reclamar, harvest, salida de emergencia y la
  creación de una segunda granja desde la UI.

## Desplegar

El workflow `.github/workflows/pages.yml` publica `site/` en GitHub Pages con cada push a `main`
que toque `site/**`:

```sh
gh run list --workflow "Deploy site to GitHub Pages" --limit 3
# URL espejo: https://aethel369.github.io/solana-yield-farm-lean/
```
