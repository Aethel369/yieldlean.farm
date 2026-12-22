import "./global-shim.js";
import {
  Connection,
  PublicKey,
  Keypair,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
} from "@solana/spl-token";
import bs58 from "bs58";
import { getWallets } from "@wallet-standard/app";

(function () {
  "use strict";
  const C = window.YL_CONFIG;
  if (!C) return;
  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  const short = (s, n = 4) => (s ? s.slice(0, n) + "…" + s.slice(-4) : "");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* =================================================================
     i18n
     ================================================================= */
  let lang = localStorage.getItem("yl-lang") || "es";
  const T = {
    es: {
      title: "Yield Lean — granja de rendimiento verificable en Solana",
      copy: "Copiar", copied: "Copiado",
      pillNotice: "upcoming", pillOpen: "live", pillClosed: "closed", pillRefund: "refund",
      phaseNotice: "Anunciado — abre el 21 dic 2026, 16:00 UTC",
      phaseOpen: "Abierto — participa antes del 28 dic 2026, 16:00 UTC",
      phaseClosed: "Cerrado — pendiente de Finalize (refunds desde el 30 dic 16:00 UTC)",
      phaseRefund: "Refunds abiertos desde el 30 dic 2026, 16:00 UTC",
      subNotice: "Raise 20–50 SOL · límite 1 SOL por wallet · ventana de 7 días",
      subOpen: "First-come · límite 1 SOL por wallet aplicado on-chain",
      subClosed: "El settlement se hace en la página del presale (dos pasos)",
      subRefund: "Si no se finalizó a tiempo, reclama tu SOL en la página del presale",
      heroNotice: "Fair Launch anunciado · 21–28 dic 2026",
      heroOpen: "Fair Launch en vivo · 21–28 dic 2026",
      heroClosed: "Fair Launch cerrado · esperando Finalize",
      heroRefund: "Refunds abiertos · desde el 30 dic 2026",
      cd: { notice: "Abre en", open: "Cierra en", closed: "Cerrado", refund: "Refunds" },
      connect: "Conectar wallet", connecting: "Conectando…",
      connectedToast: "Wallet conectada", disconnectedToast: "Wallet desconectada",
      cancelled: "Conexión cancelada", connectFail: "No se pudo conectar Phantom",
      noKey: "Phantom no devolvió una dirección pública"
    },
    en: {
      title: "Yield Lean — verifiable yield farming on Solana",
      copy: "Copy", copied: "Copied",
      pillNotice: "upcoming", pillOpen: "live", pillClosed: "closed", pillRefund: "refund",
      phaseNotice: "Announced — opens 21 Dec 2026, 16:00 UTC",
      phaseOpen: "Live — contribute before 28 Dec 2026, 16:00 UTC",
      phaseClosed: "Closed — awaiting Finalize (refunds from 30 Dec 16:00 UTC)",
      phaseRefund: "Refunds open from 30 Dec 2026, 16:00 UTC",
      subNotice: "Raise 20–50 SOL · 1 SOL limit per wallet · 7-day window",
      subOpen: "First-come · 1 SOL limit per wallet enforced on-chain",
      subClosed: "Settlement is done on the presale page (two steps)",
      subRefund: "If not finalized in time, claim your SOL on the presale page",
      heroNotice: "Fair Launch announced · 21–28 Dec 2026",
      heroOpen: "Fair Launch live · 21–28 Dec 2026",
      heroClosed: "Fair Launch closed · awaiting Finalize",
      heroRefund: "Refunds open · since 30 Dec 2026",
      cd: { notice: "Opens in", open: "Closes in", closed: "Closed", refund: "Refunds" },
      connect: "Connect wallet", connecting: "Connecting…",
      connectedToast: "Wallet connected", disconnectedToast: "Wallet disconnected",
      cancelled: "Connection cancelled", connectFail: "Could not connect Phantom",
      noKey: "Phantom did not return a public key"
    }
  };
  const tr = (es, en) => (lang === "en" ? en : es);

  /* =================================================================
     static links, addresses, bounties
     ================================================================= */
  const setLink = (id, href, text) => {
    const el = $(id);
    if (!el) return;
    if (href) el.href = href;
    if (text !== undefined) el.textContent = text;
  };
  const setAllLinks = (ids, href) => ids.forEach((id) => setLink(id, href));

  setLink("aMint", C.links.explorerMint, C.mint);
  setLink("aPresale", C.links.explorerPresale, C.presale);
  setLink("tProgram", C.links.explorerProgram, C.program);
  if ($("tHash")) $("tHash").textContent = C.buildHash;
  if ($("tSize")) $("tSize").textContent = C.programSize + " bytes · slot " + C.deploySlot;

  setAllLinks(["linkPresale", "linkPresaleHero", "linkPresale2", "linkFairFarm", "fPresale"], C.links.presale);
  setAllLinks(["linkRepo", "fRepo"], C.links.repo);
  setAllLinks(["linkProof", "linkProofHero", "fProof"], C.links.proofPage);
  setAllLinks(["linkPresaleProof"], C.links.presaleProof);
  setAllLinks(["linkDoc", "fDoc"], C.links.fairLaunchDoc);
  setAllLinks(["linkThreat", "fThreat"], C.links.threatModel);
  setAllLinks(["linkAudit", "fAudit"], C.links.auditDoc);
  setAllLinks(["linkToken", "fToken", "fToken2"], C.links.tokenPage);
  setAllLinks(["linkSecurityAudit"], C.links.auditDoc);
  setAllLinks(["fX"], C.links.x);
  setAllLinks(["linkPhantom", "linkPhantom2", "fPhantom"], C.phantomDownload || "https://phantom.com/download");

  document.querySelectorAll("[data-bounty]").forEach((el) => {
    const b = C.bounties[Number(el.dataset.bounty)];
    if (!b) return;
    const field = el.dataset.field;
    if (field === "vault") {
      el.href = "https://leanclient.app/bounties/" + b.vault;
      el.textContent = short(b.vault, 5);
      el.title = b.vault;
    } else if (field === "tx") {
      el.href = "https://explorer.solana.com/tx/" + b.tx;
      el.textContent = short(b.tx, 5);
      el.title = b.tx;
    } else if (field === "verdict") {
      el.href = "https://explorer.solana.com/tx/" + b.tx;
      el.textContent = short(b.verdict, 5);
      el.title = "verdict " + b.verdict;
    }
  });

  /* =================================================================
     copy + toasts + dialogs
     ================================================================= */
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
      }
    } catch (_) { /* fallback below */ }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) {}
    ta.remove();
    if (!ok) throw new Error("copy failed");
  }

  document.addEventListener("click", async (e) => {
    const btn = e.target.closest ? e.target.closest("[data-copy-target]") : null;
    if (!btn) return;
    const target = $(btn.dataset.copyTarget);
    if (!target) return;
    const text = target.textContent || "";
    if (!text.trim()) return;
    try {
      await copyText(text.trim());
      const prev = btn.textContent;
      btn.dataset.busy = "1";
      btn.textContent = T[lang].copied;
      setTimeout(() => { btn.textContent = prev === T[lang].copied ? T[lang].copy : prev; delete btn.dataset.busy; }, 1400);
    } catch (_) {
      btn.textContent = "✗";
      setTimeout(() => { btn.textContent = T[lang].copy; }, 1400);
    }
  });

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  function closeDialogs() {
    document.querySelectorAll("dialog[open]").forEach((d) => { try { d.close(); } catch (_) { d.removeAttribute("open"); } });
  }
  document.querySelectorAll("[data-close-dialog]").forEach((btn) => btn.addEventListener("click", closeDialogs));
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) { try { d.close(); } catch (_) { d.removeAttribute("open"); } } });
  });
  let confirmResolver = null;
  function askConfirm(title, body, okLabel) {
    return new Promise((resolve) => {
      confirmResolver = resolve;
      if ($("confirmTitle")) $("confirmTitle").textContent = title;
      if ($("confirmBody")) $("confirmBody").textContent = body;
      if ($("confirmOk")) $("confirmOk").textContent = okLabel;
      const d = $("confirmDialog");
      if (d && typeof d.showModal === "function") { try { d.showModal(); return; } catch (_) {} }
      resolve(window.confirm(title + "\n\n" + body));
    });
  }
  on("confirmOk", "click", () => {
    const r = confirmResolver; confirmResolver = null;
    const d = $("confirmDialog"); if (d) { try { d.close(); } catch (_) {} }
    if (r) r(true);
  });
  on("confirmCancel", "click", () => {
    const r = confirmResolver; confirmResolver = null;
    const d = $("confirmDialog"); if (d) { try { d.close(); } catch (_) {} }
    if (r) r(false);
  });
  if ($("confirmDialog")) $("confirmDialog").addEventListener("close", () => {
    if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); }
  });
  if ($("confirmDialog")) $("confirmDialog").addEventListener("cancel", () => {
    if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); }
  });

  /* =================================================================
     phase + countdown
     ================================================================= */
  const opens = new Date(C.opens).getTime();
  const closes = new Date(C.closes).getTime();
  const refunds = new Date(C.refunds).getTime();
  const pad = (n) => String(Math.floor(n)).padStart(2, "0");

  function currentPhase(now) {
    if (now < opens) return "notice";
    if (now < opens || now < closes) return "open";
    if (now < refunds) return "closed";
    return "refund";
  }
  function renderPhase() {
    const now = Date.now();
    const phase = now < opens ? "notice" : now < closes ? "open" : now < refunds ? "closed" : "refund";
    const t = T[lang];
    const cap = phase.charAt(0).toUpperCase() + phase.slice(1);
    const pill = $("phasePill");
    if (pill) {
      pill.textContent = t["pill" + cap];
      pill.className = "pill " + (phase === "open" ? "ok" : phase === "notice" ? "warn" : "");
    }
    if ($("phaseText")) $("phaseText").textContent = t["phase" + cap];
    if ($("phaseSub")) $("phaseSub").textContent = t["sub" + cap];
    if ($("heroKicker")) $("heroKicker").textContent = t["hero" + cap];
    if ($("cdLabel")) $("cdLabel").textContent = t.cd[phase];
    const target = phase === "notice" ? opens : phase === "open" ? closes : phase === "closed" ? refunds : 0;
    const diff = Math.max(0, target - now);
    if ($("cdD")) $("cdD").textContent = phase === "refund" ? "00" : pad(diff / 86400000);
    if ($("cdH")) $("cdH").textContent = phase === "refund" ? "00" : pad((diff % 86400000) / 3600000);
    if ($("cdM")) $("cdM").textContent = phase === "refund" ? "00" : pad((diff % 3600000) / 60000);
    if ($("cdS")) $("cdS").textContent = phase === "refund" ? "00" : pad((diff % 60000) / 1000);
  }

  /* =================================================================
     RPC helpers (raw JSON for balances + web3 Connection for program)
     ================================================================= */
  async function rpcCall(method, params) {
    const endpoints = [C.rpc, C.rpcFallback].filter(Boolean);
    let lastErr = new Error("RPC unavailable");
    for (const url of endpoints) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: ctrl.signal
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const json = await res.json();
        if (json.error) throw new Error(json.error.message || "RPC error");
        return json.result;
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr;
  }

  const RPC_URLS = [C.rpc, C.rpcFallback].filter(Boolean);
  const connections = RPC_URLS.map((u) => new Connection(u, "confirmed"));
  let activeConnIndex = 0;
  const conn = () => connections[activeConnIndex];
  async function withRpc(fn) {
    let lastErr;
    for (let i = 0; i < connections.length; i++) {
      const idx = (activeConnIndex + i) % connections.length;
      try {
        const res = await fn(connections[idx], idx);
        activeConnIndex = idx;
        return res;
      } catch (e) { lastErr = e; }
    }
    throw lastErr;
  }

  /* =================================================================
     Wallet manager — Phantom/Solflare/Backpack + Wallet Standard
     ================================================================= */
  const walletsApi = getWallets();
  let standardWalletsList = [];
  const refreshStandardWallets = () => {
    try {
      standardWalletsList = walletsApi.get().filter((w) =>
        w && Array.isArray(w.chains) && w.chains.includes("solana:mainnet") &&
        w.features && w.features["standard:connect"] &&
        w.features["solana:signTransaction"]
      );
    } catch (_) { standardWalletsList = []; }
    return standardWalletsList;
  };
  try {
    walletsApi.on("register", () => { refreshStandardWallets(); if (isWalletDialogOpen()) renderWalletList(); });
    walletsApi.on("unregister", () => { refreshStandardWallets(); if (isWalletDialogOpen()) renderWalletList(); });
  } catch (_) {}

  const WALLET_ICON = "img/icons/wallet.png";
  // Phantom inyecta en https/localhost; aceptamos el provider aunque isPhantom falte,
  // porque algunas versiones exponen window.phantom.solana sin el flag booleano.
  const providerAvailable = () => {
    const ph = window.phantom && window.phantom.solana;
    if (ph && typeof ph.connect === "function") return ph;
    if (window.solana && typeof window.solana.connect === "function" && window.solana.isPhantom) return window.solana;
    return null;
  };

  function safeIcon(icon) {
    if (typeof icon === "string" && /^data:image\/(svg\+xml|png|webp);/i.test(icon)) return icon;
    return WALLET_ICON;
  }

  const normWallet = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const isProvider = (x) => (x && typeof x.connect === "function" ? x : null);
  const WALLET_CATALOG = [
    { id: "phantom", name: "Phantom", href: "https://phantom.com/download" },
    { id: "solflare", name: "Solflare", href: "https://solflare.com/download" },
    { id: "backpack", name: "Backpack", href: "https://backpack.app/download" },
    { id: "coin98", name: "Coin98", href: "https://coin98.com/wallet" },
    { id: "glow", name: "Glow", href: "https://glow.app/download" },
    { id: "okx", name: "OKX Wallet", href: "https://www.okx.com/web3/build/wallet" },
    { id: "bitget", name: "Bitget Wallet", href: "https://web3.bitget.com/en/wallet-download" },
    { id: "bybit", name: "Bybit Wallet", href: "https://www.bybit.com/en/web3/wallet/download" },
    { id: "trust", name: "Trust Wallet", href: "https://trustwallet.com/download" },
    { id: "mathwallet", name: "MathWallet", href: "https://mathwallet.org/en-us/" },
    { id: "nightly", name: "Nightly", href: "https://nightly.app/download" },
    { id: "exodus", name: "Exodus", href: "https://www.exodus.com/download/" },
    { id: "xdefi", name: "XDEFI", href: "https://www.xdefi.io/" },
    { id: "magiceden", name: "Magic Eden", href: "https://magiceden.io/download" },
    { id: "jupiter", name: "Jupiter", href: "https://jup.ag/download" },
    { id: "clover", name: "Clover", href: "https://clover.finance/" },
    { id: "brave", name: "Brave Wallet", href: "https://brave.com/wallet/" },
    { id: "zeal", name: "Zeal", href: "https://www.zeal.app/" },
    { id: "safepal", name: "SafePal", href: "https://www.safepal.com/download" },
    { id: "onekey", name: "OneKey", href: "https://onekey.so/download" },
    { id: "coinbase", name: "Coinbase Wallet", href: "https://www.coinbase.com/wallet/downloads" },
    { id: "ledger", name: "Ledger", href: "https://www.ledger.com/ledger-live/download" }
  ];
  function directProviderFor(id) {
    const w = window;
    switch (id) {
      case "phantom": return providerAvailable();
      case "solflare": return isProvider(w.solflare);
      case "backpack": return isProvider(w.backpack) || isProvider(w.xnft && w.xnft.solana);
      case "coin98": return isProvider(w.coin98 && w.coin98.solana) || isProvider(w.coin98);
      case "glow": return isProvider(w.glow) || isProvider(w.glowSolana);
      case "okx": return isProvider(w.okxwallet && w.okxwallet.solana) || isProvider(w.okxwallet);
      case "bitget": return isProvider(w.bitgetWallet && w.bitgetWallet.solana) || isProvider(w.bitkeep && w.bitkeep.solana) || isProvider(w.bitgetWallet) || isProvider(w.bitkeep);
      case "bybit": return isProvider(w.bybitWallet && w.bybitWallet.solana) || isProvider(w.bybitWallet);
      case "trust": return isProvider(w.trustwallet && w.trustwallet.solana) || isProvider(w.trustWallet && w.trustWallet.solana) || isProvider(w.trustwallet) || isProvider(w.trustWallet);
      case "mathwallet": return isProvider(w.mathwallet && w.mathwallet.solana) || isProvider(w.mathwallet) || (w.solana && w.solana.isMathWallet ? isProvider(w.solana) : null);
      case "nightly": return isProvider(w.nightly && w.nightly.solana) || isProvider(w.nightly);
      case "exodus": return isProvider(w.exodus && w.exodus.solana) || isProvider(w.exodus);
      case "xdefi": return isProvider(w.xdefi && w.xdefi.solana) || isProvider(w.xdefi);
      case "magiceden": return isProvider(w.magicEden && w.magicEden.solana) || isProvider(w.magicEden);
      case "jupiter": return isProvider(w.jupiter && w.jupiter.solana) || isProvider(w.jupiter);
      case "clover": return isProvider(w.clover && w.clover.solana) || isProvider(w.clover_solana) || isProvider(w.clover);
      case "brave": return isProvider(w.braveSolana) || isProvider(w.brave && w.brave.solana);
      case "zeal": return isProvider(w.zeal && w.zeal.solana) || isProvider(w.zeal);
      case "safepal": return isProvider(w.safepal && w.safepal.solana) || isProvider(w.safepal);
      case "onekey": return isProvider(w.onekey && w.onekey.solana) || isProvider(w.$onekey && w.$onekey.solana) || isProvider(w.onekey);
      case "coinbase": return isProvider(w.coinbaseWalletExtension && w.coinbaseWalletExtension.solana) || isProvider(w.coinbaseWalletExtension);
      case "ledger": return null; // se detecta vía Wallet Standard (Ledger Live / extensiones compatibles)
      default: return null;
    }
  }

  function discoverWallets() {
    const out = [];
    const seenProviders = [];
    const addDirect = (id, name, p, href) => {
      if (!p || typeof p.connect !== "function" || seenProviders.includes(p)) return;
      seenProviders.push(p);
      out.push({ id, name, icon: WALLET_ICON, kind: "direct", provider: p, href: href || "" });
    };
    for (const cat of WALLET_CATALOG) {
      const p = directProviderFor(cat.id);
      if (p) addDirect(cat.id, cat.name, p, cat.href);
    }
    if (window.solana && typeof window.solana.connect === "function" && !seenProviders.includes(window.solana)) {
      const nm = window.solana.isPhantom ? "Phantom" : window.solana.isSolflare ? "Solflare" : window.solana.isBackpack ? "Backpack" : "Injected Solana wallet";
      addDirect("injected", nm, window.solana, "");
    }
    for (const w of refreshStandardWallets()) {
      const nm = String(w.name || "Wallet");
      const n = normWallet(nm);
      const dup = out.some((a) => {
        const an = normWallet(a.name);
        return an === n || (n && an && (n.includes(an) || an.includes(n)));
      });
      if (dup) continue;
      const cat = WALLET_CATALOG.find((c) => {
        const cn = normWallet(c.name);
        return cn === n || (cn && n && (n.includes(cn) || cn.includes(n)));
      });
      out.push({ id: "std:" + nm, name: nm, icon: safeIcon(w.icon), kind: "standard", wallet: w, href: cat ? cat.href : "" });
    }
    return out;
  }

  function missingKnownWallets(detected) {
    const names = detected.map((a) => normWallet(a.name)).filter(Boolean);
    return WALLET_CATALOG.filter((cat) => {
      const cn = normWallet(cat.name);
      return !names.some((n) => n === cn || n.includes(cn) || cn.includes(n));
    });
  }

  let provider = null;
  let standardWallet = null;
  let standardAccount = null;
  let activeAdapter = null;
  let walletKey = null;
  let connecting = false;
  let balanceReq = 0;
  const boundProviders = new WeakSet();
  const boundStandard = new WeakSet();
  let platformReady = false;
  let lastWalletSig = "";
  let lastConnectError = "";

  function isWalletDialogOpen() {
    const d = $("walletDialog");
    return !!(d && (d.open || d.hasAttribute("open")));
  }

  function walletEnvironmentProblem() {
    if (location.protocol === "file:") {
      return tr("Estás abriendo la web desde file://. Phantom y otras wallets solo inyectan su provider en https://, http://localhost o 127.0.0.1; nunca en file://. Abre http://127.0.0.1:8765/ (ejecuta site/serve.sh) o la URL publicada https://aethel369.github.io/solana-yield-farm-lean/.",
        "You are opening the site from file://. Phantom and other wallets only inject their provider on https://, http://localhost or 127.0.0.1 — never on file://. Open http://127.0.0.1:8765/ (run site/serve.sh) or the published URL https://aethel369.github.io/solana-yield-farm-lean/.");
    }
    if (window.self !== window.top) {
      return tr("La web está dentro de un iframe; las wallets no inyectan su provider en iframes. Abre la página directamente en una pestaña.",
        "This site is inside an iframe; wallets do not inject their provider into iframes. Open the page directly in a tab.");
    }
    return tr("No se detectó ninguna wallet compatible en este navegador (Phantom, Solflare, Backpack, Coin98, OKX, Bitget, Trust… o Wallet Standard).",
      "No compatible wallet detected in this browser (Phantom, Solflare, Backpack, Coin98, OKX, Bitget, Trust… or Wallet Standard).");
  }

  function updateWalletUI() {
    const connected = !!walletKey;
    const disc = $("walletDisconnected"), connEl = $("walletConnected");
    if (disc) disc.hidden = connected;
    if (connEl) connEl.hidden = !connected;

    const btn = $("btnConnect");
    if (btn) btn.dataset.state = connecting ? "loading" : connected ? "connected" : "disconnected";
    const label = connecting ? T[lang].connecting : connected ? short(walletKey, 4) : T[lang].connect;
    if ($("btnConnectLabel")) $("btnConnectLabel").textContent = label;
    if ($("btnConnectHeroLabel")) $("btnConnectHeroLabel").textContent = label;
    if ($("btnConnectHero")) {
      $("btnConnectHero").dataset.state = connected ? "connected" : "disconnected";
      $("btnConnectHero").disabled = connecting;
    }
    if ($("walletProviderTag")) $("walletProviderTag").textContent = activeAdapter ? activeAdapter.name.toUpperCase() : "WALLET";
    if ($("walletActiveName")) {
      $("walletActiveName").textContent = connected && activeAdapter
        ? tr("Conectada con ", "Connected with ") + activeAdapter.name + tr(" · firma solo en tu wallet", " · signing only in your wallet")
        : "";
    }
    if (connected) {
      if ($("walletAddress")) $("walletAddress").textContent = walletKey;
      if ($("walletExplorer")) $("walletExplorer").href = "https://explorer.solana.com/address/" + walletKey;
    }
  }

  function fmtNum(n, maxDigits) {
    return Number(n).toLocaleString(lang === "en" ? "en-US" : "es-ES", { maximumFractionDigits: maxDigits });
  }

  async function loadBalances(pubkey) {
    const req = ++balanceReq;
    const solEl = $("walletSol"), ylEl = $("walletYl");
    if (solEl) solEl.textContent = "…";
    if (ylEl) ylEl.textContent = "…";
    const [bal, tok] = await Promise.allSettled([
      rpcCall("getBalance", [pubkey, { commitment: "confirmed" }]),
      rpcCall("getTokenAccountsByOwner", [pubkey, { mint: C.mint }, { encoding: "jsonParsed", commitment: "confirmed" }])
    ]);
    if (req !== balanceReq || walletKey !== pubkey) return;
    if (bal.status === "fulfilled" && bal.value && typeof bal.value.value === "number") {
      if (solEl) solEl.textContent = fmtNum(bal.value.value / 1e9, 4);
    } else if (solEl) solEl.textContent = "—";

    if (tok.status === "fulfilled" && tok.value && Array.isArray(tok.value.value)) {
      let sum = 0;
      for (const acc of tok.value.value) {
        const t = acc && acc.account && acc.account.data && acc.account.data.parsed && acc.account.data.parsed.info
          ? acc.account.data.parsed.info.tokenAmount : null;
        if (t) sum += Number(t.uiAmountString || t.uiAmount || 0);
      }
      if (ylEl) ylEl.textContent = fmtNum(sum, 2);
    } else if (ylEl) ylEl.textContent = "—";
  }

  function setWallet(publicKey, opts) {
    if (!publicKey) return;
    const key = typeof publicKey === "string" ? publicKey : publicKey.toString();
    const changed = key !== walletKey;
    walletKey = key;
    updateWalletUI();
    if (changed || (opts && opts.refresh)) loadBalances(key);
    if (platformReady) onWalletChanged(changed);
  }

  function clearWalletState() {
    walletKey = null;
    balanceReq++;
    activeAdapter = null;
    standardWallet = null;
    standardAccount = null;
    provider = null;
    if ($("walletSol")) $("walletSol").textContent = "—";
    if ($("walletYl")) $("walletYl").textContent = "—";
    if ($("walletAddress")) $("walletAddress").textContent = "…";
    updateWalletUI();
    if (platformReady) onWalletChanged(true);
  }

  function bindProvider(p) {
    if (!p || boundProviders.has(p)) return;
    boundProviders.add(p);
    const getKey = (arg) => {
      if (!arg) return null;
      if (arg.publicKey) return arg.publicKey;
      if (typeof arg === "string") return arg;
      if (typeof arg === "object" && typeof arg.toString === "function") return arg;
      return null;
    };
    try { if (typeof p.on === "function") p.on("connect", (arg) => { const k = getKey(arg) || p.publicKey; if (k) setWallet(k); }); } catch (_) {}
    try { if (typeof p.on === "function") p.on("disconnect", () => { clearWalletState(); }); } catch (_) {}
    try {
      if (typeof p.on === "function") p.on("accountChanged", (arg) => {
        const k = getKey(arg);
        if (k) setWallet(k); else clearWalletState();
      });
    } catch (_) {}
  }

  function bindStandardWallet(w) {
    if (!w || boundStandard.has(w)) return;
    boundStandard.add(w);
    const ev = w.features && w.features["standard:events"];
    if (ev && typeof ev.on === "function") {
      try {
        ev.on("change", (changes) => {
          if (!activeAdapter || activeAdapter.wallet !== w) return;
          const accounts = (changes && changes.accounts) || w.accounts || [];
          const acc = accounts.find((x) => x.address && (x.chains || []).includes("solana:mainnet")) || accounts[0];
          if (acc) { standardAccount = acc; setWallet(acc.address, { refresh: true }); }
          else clearWalletState();
        });
      } catch (_) {}
    }
  }

  function walletKindLabel(a) {
    return a.kind === "standard"
      ? tr("Wallet Standard · firma en tu wallet", "Wallet Standard · signs in your wallet")
      : tr("Extensión detectada en este navegador", "Extension detected in this browser");
  }

  async function connectStandard(a) {
    const w = a.wallet;
    const feat = w.features && w.features["standard:connect"];
    if (!feat || typeof feat.connect !== "function") throw new Error(tr("Esta wallet no expone standard:connect", "This wallet does not expose standard:connect"));
    const res = await feat.connect();
    const accounts = (res && Array.isArray(res.accounts) && res.accounts.length) ? res.accounts : (w.accounts || []);
    const account = accounts.find((acc) => acc.address && (!acc.chains || acc.chains.includes("solana:mainnet"))) || accounts[0];
    if (!account || !account.address) throw new Error("no-key");
    standardWallet = w;
    standardAccount = account;
    provider = null;
    activeAdapter = a;
    bindStandardWallet(w);
    setWallet(account.address, { refresh: true });
  }

  async function connectAdapter(a) {
    if (!a || connecting) return;
    connecting = true;
    lastConnectError = "";
    renderWalletList(true);
    updateWalletUI();
    try {
      if (a.kind === "standard") {
        await connectStandard(a);
      } else {
        const p = a.provider;
        provider = p;
        standardWallet = null;
        standardAccount = null;
        activeAdapter = a;
        bindProvider(p);
        const resp = await p.connect();
        const pk = (resp && resp.publicKey) || p.publicKey;
        if (!pk) throw new Error("no-key");
        setWallet(pk, { refresh: true });
      }
      connecting = false;
      updateWalletUI();
      closeDialogs();
      showToast(T[lang].connectedToast);
    } catch (err) {
      connecting = false;
      updateWalletUI();
      const msg = err && err.code === 4001 ? T[lang].cancelled
        : err && err.message === "no-key" ? T[lang].noKey
        : (err && err.message) || T[lang].connectFail;
      lastConnectError = msg;
      activeAdapter = null;
      standardWallet = null;
      standardAccount = null;
      provider = null;
      showToast(msg);
      renderWalletList(true);
    }
  }

  function renderWalletList(force) {
    const list = discoverWallets();
    const sig = list.map((a) => a.id).join("|") + "|" + (connecting ? "c" : "") + "|" + (lastConnectError || "") + "|" + lang;
    if (!force && sig === lastWalletSig) return;
    lastWalletSig = sig;
    const wrap = $("walletList");
    if (!wrap) return;
    wrap.innerHTML = "";
    const none = $("walletNone");
    if (!list.length) {
      if (none) none.hidden = false;
      if ($("walletNoneReason")) $("walletNoneReason").textContent = walletEnvironmentProblem();
    } else {
      if (none) none.hidden = true;
      for (const a of list) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "wallet-option";
        b.disabled = connecting;
        const icon = safeIcon(a.icon);
        const active = activeAdapter && activeAdapter.id === a.id ? ` <span class="provider-pill">${esc(tr("activa", "active"))}</span>` : "";
        b.innerHTML = `<img class="w-ico" src="${esc(icon)}" alt=""><span class="w-txt"><span class="w-name">${esc(a.name)}${active}</span><span class="w-kind">${esc(walletKindLabel(a))}</span></span><span class="w-go">${esc(connecting ? tr("Conectando…", "Connecting…") : tr("Conectar", "Connect"))}</span>`;
        b.addEventListener("click", () => connectAdapter(a));
        wrap.appendChild(b);
      }
    }
    if (lastConnectError && none) {
      none.hidden = false;
      if ($("walletNoneReason")) $("walletNoneReason").textContent = lastConnectError;
    }
    const moreWrap = $("walletMore"), moreList = $("walletMoreList");
    if (moreWrap && moreList) {
      moreList.innerHTML = "";
      const missing = missingKnownWallets(list);
      if (missing.length) {
        moreWrap.hidden = false;
        for (const cat of missing) {
          const a = document.createElement("a");
          a.className = "wallet-option wallet-missing";
          a.href = cat.href;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.innerHTML = `<img class="w-ico" src="${esc(WALLET_ICON)}" alt=""><span class="w-txt"><span class="w-name">${esc(cat.name)}</span></span><span class="w-go">${esc(tr("Instalar ↗", "Install ↗"))}</span>`;
          moreList.appendChild(a);
        }
      } else {
        moreWrap.hidden = true;
      }
    }
    const lh = $("walletLocalHelp");
    if (lh) {
      if (location.protocol === "file:") {
        lh.hidden = false;
        lh.innerHTML = esc(tr("Abre la plataforma por HTTP local: ", "Open the platform over local HTTP: ")) +
          '<a href="http://127.0.0.1:8765/" target="_blank" rel="noopener">http://127.0.0.1:8765/</a> ' +
          esc(tr("(ejecuta site/serve.sh o el acceso directo «Abrir Yield Lean Farm» del Escritorio).", "(run site/serve.sh or the “Abrir Yield Lean Farm” desktop shortcut)."));
      } else {
        lh.hidden = true;
      }
    }
  }

  function openWalletModal() {
    const d = $("walletDialog");
    lastConnectError = "";
    lastWalletSig = "";
    refreshStandardWallets();
    renderWalletList(true);
    watchForWallets(4000);
    if (!d) return;
    if (typeof d.showModal === "function") {
      try { if (!d.open) d.showModal(); return; } catch (_) {}
    }
    d.setAttribute("open", "");
  }
  const showInstallDialog = openWalletModal;
  const connectWallet = openWalletModal;

  async function disconnectWallet() {
    try {
      if (activeAdapter && activeAdapter.kind === "standard" && standardWallet) {
        const f = standardWallet.features && standardWallet.features["standard:disconnect"];
        if (f && typeof f.disconnect === "function") await f.disconnect();
      } else if (provider && typeof provider.disconnect === "function") {
        await provider.disconnect();
      }
    } catch (_) {}
    clearWalletState();
    showToast(T[lang].disconnectedToast);
  }

  async function autoConnect() {
    const p = providerAvailable();
    if (!p) return;
    provider = p;
    bindProvider(p);
    try {
      const resp = await p.connect({ onlyIfTrusted: true });
      const pk = (resp && resp.publicKey) || p.publicKey;
      if (!pk) return;
      activeAdapter = discoverWallets().find((a) => a.kind === "direct" && a.provider === p) ||
        { id: "phantom", name: "Phantom", icon: WALLET_ICON, kind: "direct", provider: p };
      setWallet(pk, { refresh: true });
    } catch (_) { /* not trusted yet */ }
  }

  let walletWatchTimer = null;
  function watchForWallets(ms) {
    refreshStandardWallets();
    const start = Date.now();
    clearTimeout(walletWatchTimer);
    const tick = () => {
      refreshStandardWallets();
      if (isWalletDialogOpen()) renderWalletList();
      if (Date.now() - start < (ms || 9000)) walletWatchTimer = setTimeout(tick, 400);
    };
    tick();
  }

  /* =================================================================
     YieldFarm on-chain platform
     ================================================================= */
  const PROGRAM_ID = new PublicKey(C.program);
  const FARM_SIZE = 152;
  const POS_SIZE = 104;
  const FARM_MAGIC = 0x3130304d52414659n;
  const POS_MAGIC = 0x313030534f504659n;
  const S = (1n << 64n) - 1n;
  const FARM_MAGIC_B58 = bs58.encode(Buffer.from("YFARM001"));
  const POS_MAGIC_B58 = bs58.encode(Buffer.from("YFPOS001"));
  const TOKEN_PROGRAMS = new Set([TOKEN_PROGRAM_ID.toBase58(), TOKEN_2022_PROGRAM_ID.toBase58()]);
  const KNOWN_TOKENS = {
    EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC",
    Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT",
    So11111111111111111111111111111111111111112: "wSOL",
    HiSNDd11PM6qh2zPsAaSATzWCyFqhGrRBt96V3pYEV5o: "$YL"
  };
  const tokenLabel = (mint) => KNOWN_TOKENS[mint] || short(mint, 4);

  let farms = [];
  let positions = [];
  let selectedFarmKey = null;
  let currentSlot = null;
  let refreshing = false;
  let syncError = false;
  let txBusy = false;
  let positionSeq = 0;
  let previewSeq = 0;
  const mintMetaCache = new Map();
  let walletMintBalances = {};
  const balanceFetchPending = new Set();

  const fmtInt = (n) => Number(n).toLocaleString(lang === "en" ? "en-US" : "es-ES");
  function groupDigits(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, lang === "en" ? "," : "."); }
  function fmtUnits(raw, decimals, maxFrac = 4) {
    let v = BigInt(raw);
    const neg = v < 0n;
    if (neg) v = -v;
    const base = 10n ** BigInt(decimals);
    const whole = v / base;
    const rem = v % base;
    let frac = decimals > 0 ? rem.toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "") : "";
    return (neg ? "-" : "") + groupDigits(whole.toString()) + (frac ? (lang === "en" ? "." : ",") + frac : "");
  }
  function rawToInput(raw, decimals) {
    const s = BigInt(raw).toString().padStart(decimals + 1, "0");
    if (decimals === 0) return s;
    const whole = s.slice(0, -decimals).replace(/^0+(?=\d)/, "");
    const frac = s.slice(-decimals).replace(/0+$/, "");
    return frac ? whole + "." + frac : whole;
  }
  function parseUnitsStrict(str, decimals) {
    let s = String(str ?? "").trim().replace(",", ".");
    if (!s || !/^\d*(\.\d*)?$/.test(s)) return null;
    let [w = "", f = ""] = s.split(".");
    if (!w && !f) return null;
    if (f.length > decimals) return null;
    const frac = (f + "0".repeat(decimals)).slice(0, decimals);
    try {
      return BigInt(w || "0") * (10n ** BigInt(decimals)) + BigInt(frac || "0");
    } catch (_) { return null; }
  }
  function parseSlotStrict(str) {
    const s = String(str ?? "").trim();
    if (!/^\d+$/.test(s)) return null;
    try { return BigInt(s); } catch (_) { return null; }
  }
  function parsePubkey(str) {
    try { return new PublicKey(String(str || "").trim()); } catch (_) { return null; }
  }

  function parseFarm(key, data) {
    const d = Buffer.from(data);
    if (d.length !== FARM_SIZE) throw new Error("farm size " + d.length);
    if (d.readBigUInt64LE(0) !== FARM_MAGIC) throw new Error("not a YieldFarm farm");
    return {
      key,
      bump: d[8],
      stakeVault: new PublicKey(d.subarray(16, 48)).toBase58(),
      rewardVault: new PublicKey(d.subarray(48, 80)).toBase58(),
      rate: d.readBigUInt64LE(80),
      start: d.readBigUInt64LE(88),
      stop: d.readBigUInt64LE(96),
      last: d.readBigUInt64LE(112),
      accF: d.readBigUInt64LE(120),
      accW: d.readBigUInt64LE(128),
      total: d.readBigUInt64LE(136),
      paid: d.readBigUInt64LE(144)
    };
  }
  function parsePos(key, data) {
    const d = Buffer.from(data);
    if (d.length !== POS_SIZE) throw new Error("position size " + d.length);
    if (d.readBigUInt64LE(0) !== POS_MAGIC) throw new Error("not a YieldFarm position");
    return {
      key,
      farm: new PublicKey(d.subarray(8, 40)).toBase58(),
      owner: new PublicKey(d.subarray(40, 72)).toBase58(),
      amount: d.readBigUInt64LE(72),
      markF: d.readBigUInt64LE(80),
      markW: d.readBigUInt64LE(88),
      rewards: d.readBigUInt64LE(96)
    };
  }

  async function getMintMeta(mintStr) {
    if (mintMetaCache.has(mintStr)) return mintMetaCache.get(mintStr);
    const mintPk = new PublicKey(mintStr);
    const info = await withRpc((c) => c.getParsedAccountInfo(mintPk, "confirmed"));
    const val = info.value;
    if (!val) throw new Error(tr("Mint no encontrado", "Mint not found"));
    const programId = val.owner;
    if (!TOKEN_PROGRAMS.has(programId.toBase58())) throw new Error(tr("Programa de token no soportado", "Unsupported token program"));
    const parsed = val.data && val.data.parsed && val.data.parsed.info;
    if (!parsed || typeof parsed.decimals !== "number") throw new Error(tr("Mint inválido", "Invalid mint"));
    const meta = { mintPk, programId, decimals: parsed.decimals };
    mintMetaCache.set(mintStr, meta);
    return meta;
  }

  function accrueAt(farm, now) {
    const t = now < farm.stop ? now : farm.stop;
    if (t <= farm.last) return { accW: farm.accW, accF: farm.accF };
    if (farm.total === 0n) return { accW: farm.accW, accF: farm.accF };
    const r = farm.rate * (t - farm.last);
    const frac = ((r % farm.total) * S) / farm.total;
    const w = farm.accW + r / farm.total;
    if (frac >= S - farm.accF) return { accW: w + 1n, accF: frac - (S - farm.accF) };
    return { accW: w, accF: farm.accF + frac };
  }
  function owedAt(p, accW, accF) {
    let d = accW - p.markW;
    let df;
    if (accF >= p.markF) df = accF - p.markF;
    else { d -= 1n; df = S - (p.markF - accF); }
    if (d < 0n) return -1n;
    return p.rewards + p.amount * d + (p.amount * df) / S;
  }

  async function enrichFarm(f) {
    const svKey = new PublicKey(f.stakeVault), rvKey = new PublicKey(f.rewardVault);
    const [sv, rv] = await Promise.all([
      withRpc((c) => c.getParsedAccountInfo(svKey, "confirmed")),
      withRpc((c) => c.getParsedAccountInfo(rvKey, "confirmed"))
    ]);
    const si = sv.value && sv.value.data && sv.value.data.parsed && sv.value.data.parsed.info;
    const ri = rv.value && rv.value.data && rv.value.data.parsed && rv.value.data.parsed.info;
    if (!si || !ri || !si.mint || !ri.mint) throw new Error(tr("Vaults ilegibles", "Unreadable vaults"));
    const [sm, rm] = await Promise.all([getMintMeta(si.mint), getMintMeta(ri.mint)]);
    const stakeBalRaw = BigInt(si.tokenAmount && si.tokenAmount.amount ? si.tokenAmount.amount : "0");
    const rewardBalRaw = BigInt(ri.tokenAmount && ri.tokenAmount.amount ? ri.tokenAmount.amount : "0");
    return {
      ...f,
      stakeMint: si.mint,
      rewardMint: ri.mint,
      stakeDecimals: sm.decimals,
      rewardDecimals: rm.decimals,
      stakeTokenProgram: sm.programId,
      rewardTokenProgram: rm.programId,
      stakeVaultRaw: stakeBalRaw,
      rewardVaultRaw: rewardBalRaw,
      budget: f.rate * (f.stop - f.start),
      error: null
    };
  }

  function farmStatus(f) {
    if (!f || f.error) return { code: "error", cls: "", label: tr("Error", "Error") };
    if (currentSlot === null) return { code: "unknown", cls: "warn", label: tr("…", "…") };
    if (currentSlot < f.start) return { code: "upcoming", cls: "warn", label: tr("Próxima", "Upcoming") };
    if (currentSlot >= f.stop) return { code: "ended", cls: "", label: tr("Finalizada", "Ended") };
    return { code: "live", cls: "ok", label: tr("Activa", "Live") };
  }

  function setSync(text, isErr) {
    const el = $("farmSyncStatus");
    if (!el) return;
    el.textContent = text;
    el.style.color = isErr ? "#ffb4ad" : "";
  }

  async function fetchWalletTokenRaw(mint) {
    if (!walletKey) return null;
    const r = await rpcCall("getTokenAccountsByOwner", [walletKey, { mint }, { encoding: "jsonParsed", commitment: "confirmed" }]);
    let sum = 0n;
    for (const acc of (r && r.value) || []) {
      const t = acc && acc.account && acc.account.data && acc.account.data.parsed && acc.account.data.parsed.info
        ? acc.account.data.parsed.info.tokenAmount : null;
      if (t && t.amount) sum += BigInt(t.amount);
    }
    return sum;
  }

  async function loadPositions() {
    if (!walletKey) { positions = []; return; }
    const owner = walletKey;
    const seq = ++positionSeq;
    const raw = await withRpc((c) => c.getProgramAccounts(PROGRAM_ID, {
      commitment: "confirmed",
      filters: [
        { memcmp: { offset: 0, bytes: POS_MAGIC_B58 } },
        { memcmp: { offset: 40, bytes: owner } }
      ]
    }));
    if (seq !== positionSeq || walletKey !== owner) return;
    const parsed = [];
    for (const item of raw) {
      try {
        const p = parsePos(item.pubkey.toBase58(), item.account.data);
        if (p.owner === owner) parsed.push(p);
      } catch (_) {}
    }
    positions = parsed;
  }

  async function refreshPlatform(opts) {
    if (refreshing) return;
    refreshing = true;
    setSync(tr("SINCRONIZANDO…", "SYNCING…"), false);
    updateActionButtons();
    try {
      const [slot, rawFarms] = await Promise.all([
        withRpc((c) => c.getSlot("confirmed")),
        withRpc((c) => c.getProgramAccounts(PROGRAM_ID, {
          commitment: "confirmed",
          filters: [{ memcmp: { offset: 0, bytes: FARM_MAGIC_B58 } }]
        }))
      ]);
      currentSlot = BigInt(slot);
      const base = [];
      for (const item of rawFarms) {
        try { base.push(parseFarm(item.pubkey.toBase58(), item.account.data)); } catch (_) {}
      }
      const enriched = await Promise.all(base.map(async (f) => {
        try { return await enrichFarm(f); }
        catch (e) { return { ...f, error: (e && e.message) || "error", stakeMint: "", rewardMint: "", stakeDecimals: 0, rewardDecimals: 0, stakeTokenProgram: TOKEN_PROGRAM_ID, rewardTokenProgram: TOKEN_PROGRAM_ID, stakeVaultRaw: 0n, rewardVaultRaw: 0n, budget: f.rate * (f.stop - f.start) }; }
      }));
      farms = enriched;
      if (opts && opts.clearBalances) walletMintBalances = {};
      if (walletKey) {
        try { await loadPositions(); } catch (_) { positions = []; }
        loadBalances(walletKey);
      } else positions = [];
      if (!selectedFarmKey || !farms.some((f) => f.key === selectedFarmKey)) {
        selectedFarmKey = farms.length ? farms[0].key : null;
      }
      prefillOpenFarmForm();
      renderPlatform();
      syncError = false;
      setSync(currentSlot !== null ? tr("SINCRONIZADO", "SYNCED") : "—", false);
    } catch (e) {
      console.error(e);
      syncError = true;
      setSync(tr("ERROR RPC", "RPC ERROR"), true);
      const el = $("farmList");
      if (el) el.innerHTML = `<div class="farm-empty err"><b>${esc(tr("No se pudieron cargar las granjas", "Could not load farms"))}</b><span>${esc((e && e.message) || "RPC error")}</span></div>`;
    } finally {
      refreshing = false;
      updateActionButtons();
    }
  }

  const getSelectedFarm = () => farms.find((f) => f.key === selectedFarmKey) || null;
  const positionsFor = (farmKey) => positions.filter((p) => p.farm === farmKey);
  function getSelectedPosition() {
    if (!selectedFarmKey) return null;
    const list = positionsFor(selectedFarmKey);
    if (!list.length) return null;
    const sel = $("positionSelect");
    const val = sel && !$("positionSelectWrap").hidden ? sel.value : list[0].key;
    if (val === "__new__") return null;
    return list.find((p) => p.key === val) || list[0];
  }

  function balanceText(mint, decimals) {
    if (!walletKey) return tr("Conecta Phantom para ver saldos", "Connect Phantom to see balances");
    if (walletMintBalances[mint] === undefined) return "…";
    if (walletMintBalances[mint] === null) return "—";
    return `${fmtUnits(walletMintBalances[mint], decimals, 4)} ${tokenLabel(mint)}`;
  }
  function ensureMintBalances(f) {
    if (!walletKey || !f || f.error) return;
    const items = [[f.stakeMint, f.stakeDecimals], [f.rewardMint, f.rewardDecimals]];
    for (const [mint] of items) {
      if (walletMintBalances[mint] === undefined && !balanceFetchPending.has(mint)) {
        balanceFetchPending.add(mint);
        fetchWalletTokenRaw(mint)
          .then((raw) => { walletMintBalances[mint] = raw ?? 0n; })
          .catch(() => { walletMintBalances[mint] = null; })
          .finally(() => {
            balanceFetchPending.delete(mint);
            if (getSelectedFarm() && getSelectedFarm().key === f.key) renderSelectedFarm();
          });
      }
    }
  }

  function renderFarmList() {
    const el = $("farmList");
    if (!el) return;
    el.innerHTML = "";
    if (!farms.length) {
      const d = document.createElement("div");
      d.className = "farm-empty";
      d.innerHTML = `<b>${esc(tr("No hay granjas abiertas en mainnet todavía", "No farms open on mainnet yet"))}</b><span>${esc(tr("Cualquiera puede abrir una granja permissionless con el presupuesto de recompensas totalmente fondeado (abajo).", "Anyone can open a permissionless farm with a fully funded reward budget (below)."))}</span>`;
      el.appendChild(d);
      return;
    }
    for (const f of farms) {
      const st = farmStatus(f);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "farm-item" + (f.key === selectedFarmKey ? " active" : "");
      btn.dataset.farm = f.key;
      const title = f.error ? short(f.key, 8) : `${tokenLabel(f.stakeMint)} → ${tokenLabel(f.rewardMint)}`;
      const meta = f.error
        ? esc(f.error)
        : `${esc(tr("En stake", "Staked"))}: <b>${esc(fmtUnits(f.total, f.stakeDecimals, 2))} ${esc(tokenLabel(f.stakeMint))}</b> · ${esc(tr("Reward vault", "Reward vault"))}: <b>${esc(fmtUnits(f.rewardVaultRaw, f.rewardDecimals, 2))} ${esc(tokenLabel(f.rewardMint))}</b>`;
      btn.innerHTML = `<div class="farm-item-top"><span class="farm-item-title">${esc(title)}</span><span class="pill ${st.cls}">${esc(st.label)}</span></div>
        <code>${esc(short(f.key, 8))}</code>
        <div class="farm-item-meta">${meta}</div>`;
      btn.addEventListener("click", () => { selectedFarmKey = f.key; renderPlatform(); });
      el.appendChild(btn);
    }
  }

  function renderPositionArea(f) {
    const list = positionsFor(f.key);
    const selWrap = $("positionSelectWrap"), sel = $("positionSelect");
    const hasWallet = !!walletKey;
    let prev = sel && sel.value;
    if (sel) sel.innerHTML = "";
    if (hasWallet && list.length) {
      if (selWrap) selWrap.hidden = false;
      if (sel) {
        for (const p of list) {
          const opt = document.createElement("option");
          opt.value = p.key;
          opt.textContent = `${short(p.key, 6)} · ${fmtUnits(p.amount, f.stakeDecimals, 4)} ${tokenLabel(f.stakeMint)}`;
          sel.appendChild(opt);
        }
        const newOpt = document.createElement("option");
        newOpt.value = "__new__";
        newOpt.textContent = tr("＋ Nueva posición", "＋ New position");
        sel.appendChild(newOpt);
        if (prev === "__new__") sel.value = "__new__";
        else if (list.some((p) => p.key === prev)) sel.value = prev;
        else sel.value = list[0].key;
      }
    } else if (selWrap) selWrap.hidden = true;

    const pos = getSelectedPosition();
    const pill = $("positionCountPill");
    if (pill) pill.textContent = hasWallet ? String(list.length) : "—";
    const noPos = $("noPositionNote");
    if (!hasWallet) {
      if (noPos) { noPos.hidden = false; noPos.textContent = tr("Conecta Phantom para ver y gestionar tu posición.", "Connect Phantom to view and manage your position."); }
      if ($("posAmount")) $("posAmount").textContent = "—";
      if ($("posPending")) $("posPending").textContent = "—";
      if ($("posSettled")) $("posSettled").textContent = "—";
    } else if (!pos) {
      const isNew = list.length > 0;
      if (noPos) {
        noPos.hidden = false;
        noPos.textContent = isNew
          ? tr("Nueva posición: al depositar se crea y firma una cuenta de posición nueva con Phantom.", "New position: depositing creates and signs a new position account with Phantom.")
          : tr("Aún no tienes posición en esta granja. Tu primer depósito crea una y Phantom firma su creación.", "You have no position in this farm yet. Your first deposit creates one and Phantom signs its creation.");
      }
      if ($("posAmount")) $("posAmount").textContent = "0";
      if ($("posPending")) $("posPending").textContent = "0";
      if ($("posSettled")) $("posSettled").textContent = "0";
    } else {
      if (noPos) noPos.hidden = true;
      const acc = currentSlot !== null ? accrueAt(f, currentSlot) : { accW: f.accW, accF: f.accF };
      const owed = owedAt(pos, acc.accW, acc.accF);
      if ($("posAmount")) $("posAmount").textContent = `${fmtUnits(pos.amount, f.stakeDecimals, 6)} ${tokenLabel(f.stakeMint)}`;
      if ($("posPending")) $("posPending").textContent = owed >= 0n ? `${fmtUnits(owed, f.rewardDecimals, 6)} ${tokenLabel(f.rewardMint)}` : "—";
      if ($("posSettled")) $("posSettled").textContent = `${fmtUnits(pos.rewards, f.rewardDecimals, 6)} ${tokenLabel(f.rewardMint)}`;
    }
  }

  function renderActionButtons() {
    const f = getSelectedFarm();
    const pos = getSelectedPosition();
    const ended = !f || farmStatus(f).code === "ended" || farmStatus(f).code === "error";
    const acc = f && currentSlot !== null ? accrueAt(f, currentSlot) : null;
    const owed = pos && acc ? owedAt(pos, acc.accW, acc.accF) : 0n;
    const dep = $("btnDeposit"), wd = $("btnWithdraw"), cl = $("btnClaim"), hv = $("btnHarvest"), ex = $("btnExit"), op = $("btnOpenFarm");
    if (dep) dep.disabled = txBusy || !walletKey || !f || ended;
    if (wd) wd.disabled = txBusy || !walletKey || !f || !pos || pos.amount === 0n;
    if (cl) cl.disabled = txBusy || !walletKey || !f || !pos || owed <= 0n;
    if (hv) hv.disabled = txBusy || !walletKey || !f;
    if (ex) ex.disabled = txBusy || !walletKey || !f || !pos || pos.amount === 0n;
    if (op) op.disabled = txBusy || !walletKey;
    const depIn = $("depositAmount"), wdIn = $("withdrawAmount");
    if (depIn) depIn.disabled = txBusy || !walletKey || !f || ended;
    if (wdIn) wdIn.disabled = txBusy || !walletKey || !f || !pos || pos.amount === 0n;
    if ($("btnDepositMax")) $("btnDepositMax").disabled = !walletKey || !f || ended || txBusy;
    if ($("btnWithdrawMax")) $("btnWithdrawMax").disabled = !walletKey || !f || !pos || pos.amount === 0n || txBusy;
  }

  function renderSelectedFarm() {
    const f = getSelectedFarm();
    const detail = $("farmDetail");
    if (!detail) return;
    if (!f) { detail.hidden = true; return; }
    detail.hidden = false;
    const st = farmStatus(f);
    const pill = $("selectedFarmPill");
    if (pill) { pill.textContent = st.label; pill.className = "pill " + st.cls; }
    if ($("selectedFarmTitle")) $("selectedFarmTitle").textContent = f.error ? short(f.key, 8) : `${tokenLabel(f.stakeMint)} → ${tokenLabel(f.rewardMint)}`;
    if ($("selectedFarmKey")) $("selectedFarmKey").textContent = f.key;
    if ($("selectedFarmTvl")) $("selectedFarmTvl").textContent = f.error ? "—" : `${fmtUnits(f.total, f.stakeDecimals, 4)} ${tokenLabel(f.stakeMint)}`;
    if ($("selectedFarmTvlRaw")) $("selectedFarmTvlRaw").textContent = f.error ? "" : `raw ${f.total.toString()}`;
    if ($("selectedFarmReward")) $("selectedFarmReward").textContent = f.error ? "—" : `${fmtUnits(f.rewardVaultRaw, f.rewardDecimals, 4)} ${tokenLabel(f.rewardMint)}`;
    if ($("selectedFarmBudget")) $("selectedFarmBudget").textContent = f.error ? "" : `${tr("Presupuesto", "Budget")} ${fmtUnits(f.budget, f.rewardDecimals, 4)} ${tokenLabel(f.rewardMint)}`;
    if ($("selectedFarmRate")) $("selectedFarmRate").textContent = f.error ? "—" : `${fmtUnits(f.rate, f.rewardDecimals, 6)} ${tokenLabel(f.rewardMint)}`;
    if ($("selectedFarmSchedule")) $("selectedFarmSchedule").textContent = `${fmtInt(f.start)} → ${fmtInt(f.stop)}`;
    if ($("selectedFarmSlots")) {
      let s = "";
      if (currentSlot !== null) {
        if (currentSlot < f.start) s = tr(`Empieza en ${fmtInt(f.start - currentSlot)} slots`, `Starts in ${fmtInt(f.start - currentSlot)} slots`);
        else if (currentSlot < f.stop) s = tr(`Termina en ${fmtInt(f.stop - currentSlot)} slots`, `Ends in ${fmtInt(f.stop - currentSlot)} slots`);
        else s = tr(`Terminó hace ${fmtInt(currentSlot - f.stop)} slots`, `Ended ${fmtInt(currentSlot - f.stop)} slots ago`);
      }
      $("selectedFarmSlots").textContent = s;
    }
    const mints = $("selectedFarmMints");
    if (mints) {
      if (f.error) {
        mints.innerHTML = `<div class="mint-chip"><span class="label">${esc(tr("Error", "Error"))}</span><span class="bal">${esc(f.error)}</span></div>`;
      } else {
        mints.innerHTML = `
          <div class="mint-chip"><span class="label">${esc(tr("Stake mint", "Stake mint"))}</span><code>${esc(f.stakeMint)}</code><span class="bal">${esc(tr("Tu saldo", "Your balance"))}: ${esc(balanceText(f.stakeMint, f.stakeDecimals))}</span></div>
          <div class="mint-chip"><span class="label">${esc(tr("Reward mint", "Reward mint"))}</span><code>${esc(f.rewardMint)}</code><span class="bal">${esc(tr("Tu saldo", "Your balance"))}: ${esc(balanceText(f.rewardMint, f.rewardDecimals))}</span></div>`;
      }
    }
    const note = $("farmNote");
    if (note) {
      let msg = "";
      if (f.error) msg = tr("No se pudo leer los vaults/mints de esta granja: ", "Could not read this farm's vaults/mints: ") + f.error;
      else if (st.code === "ended") msg = tr("Esta granja ya terminó: puedes retirar, reclamar y salir, pero no depositar.", "This farm has ended: you can withdraw, claim and exit, but not deposit.");
      else if (st.code === "upcoming") msg = tr("Esta granja aún no empieza; puedes depositar antes de que arranque el calendario.", "This farm has not started yet; you can deposit before the schedule starts.");
      note.hidden = !msg;
      note.textContent = msg;
    }
    if (!f.error) ensureMintBalances(f);
    renderPositionArea(f);
    if ($("depositHint")) $("depositHint").textContent = f.error || st.code === "ended" ? "" : `${tr("Tu saldo", "Your balance")}: ${balanceText(f.stakeMint, f.stakeDecimals)}`;
    const pos = getSelectedPosition();
    if ($("withdrawHint")) $("withdrawHint").textContent = pos && !f.error ? `${tr("En stake", "Staked")}: ${fmtUnits(pos.amount, f.stakeDecimals, 6)} ${tokenLabel(f.stakeMint)}` : "";
    renderActionButtons();
  }

  function renderPlatform() {
    renderFarmList();
    renderSelectedFarm();
    updateActionButtons();
  }

  function updateActionButtons() {
    // same as renderActionButtons; kept as alias for clarity in async paths
    renderActionButtons();
  }

  /* ---------------- transaction helpers ---------------- */
  const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
  function authorityOf(farmPk) {
    return PublicKey.findProgramAddressSync([Buffer.from("farm"), farmPk.toBuffer()], PROGRAM_ID);
  }
  function initIx(farm, funder, funderTok, rewardVault, rewardMint, authority, rewardTokenProgram, stakeVault, bump, rate, start, stop) {
    return new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        { pubkey: farm, isSigner: true, isWritable: true },
        { pubkey: funder, isSigner: true, isWritable: false },
        { pubkey: funderTok, isSigner: false, isWritable: true },
        { pubkey: rewardVault, isSigner: false, isWritable: true },
        { pubkey: rewardMint, isSigner: false, isWritable: false },
        { pubkey: authority, isSigner: false, isWritable: false },
        { pubkey: rewardTokenProgram, isSigner: false, isWritable: false },
        { pubkey: stakeVault, isSigner: false, isWritable: false }
      ],
      data: Buffer.concat([Buffer.from([0, bump]), u64(rate), u64(start), u64(stop)])
    });
  }
  function posIx(op, farm, pos, user, userTok, vault, mint, authority, tokenProgram, amount, posSigner = false) {
    if (op === 3) {
      return new TransactionInstruction({
        programId: PROGRAM_ID,
        keys: [{ pubkey: farm, isSigner: false, isWritable: true }],
        data: Buffer.from([3])
      });
    }
    const data = op === 4 || op === 5
      ? Buffer.from([op])
      : Buffer.concat([Buffer.from([op]), u64(amount ?? 0n)]);
    return new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        { pubkey: farm, isSigner: false, isWritable: true },
        { pubkey: pos, isSigner: posSigner, isWritable: true },
        { pubkey: user, isSigner: true, isWritable: false },
        { pubkey: userTok, isSigner: false, isWritable: true },
        { pubkey: vault, isSigner: false, isWritable: true },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: authority, isSigner: false, isWritable: false },
        { pubkey: tokenProgram, isSigner: false, isWritable: false }
      ],
      data
    });
  }

  function setTxStatus(msg, type, sig) {
    const el = $("txStatus");
    if (!el) return;
    el.className = "tx-status" + (type ? " " + type : "");
    el.textContent = msg;
    if (sig) {
      el.appendChild(document.createTextNode(" "));
      const a = document.createElement("a");
      a.href = "https://explorer.solana.com/tx/" + sig;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = tr("Ver en Explorer ↗", "View on Explorer ↗");
      el.appendChild(a);
    }
  }
  function setBusy(b) { txBusy = b; renderActionButtons(); }

  const ERROR_MAP = {
    1: ["Vault equivocado para esta granja", "Wrong vault for this farm"],
    2: ["La posición pertenece a otra granja", "Position belongs to another farm"],
    3: ["La posición pertenece a otro owner", "Position belongs to another owner"],
    4: ["Calendario inválido: start debe ser futuro y stop > start", "Bad schedule: start must be in the future and stop > start"],
    5: ["Vault inválido (cuenta de token de la autoridad no limpia)", "Bad vault (authority token account is not clean)"],
    6: ["La autoridad firmó la transacción (inválido)", "The authority signed the transaction (invalid)"],
    7: ["El mint tiene una extensión Token-2022 no permitida", "Mint has a disallowed Token-2022 extension"],
    8: ["La cuenta de token no pertenece al firmante", "Token account is not owned by the signer"],
    9: ["El retiro supera el stake de la posición", "Withdraw exceeds the position's stake"]
  };
  async function describeTxError(err) {
    if (err && err.code === 4001) return tr("Transacción cancelada en Phantom", "Transaction cancelled in Phantom");
    let logs = err && (err.logs || err.transactionLogs);
    if (!logs && err && typeof err.getLogs === "function") {
      try { logs = await err.getLogs(conn()); } catch (_) {}
    }
    for (const line of logs || []) {
      const m = /custom program error: 0x([0-9a-f]+)/i.exec(String(line));
      if (m) {
        const code = parseInt(m[1], 16);
        if (ERROR_MAP[code]) return tr(ERROR_MAP[code][0], ERROR_MAP[code][1]);
        return "Custom error " + code;
      }
      if (/insufficient lamports|insufficient funds/i.test(String(line))) return tr("SOL insuficiente para fees/rent", "Not enough SOL for fees/rent");
    }
    let msg = (err && err.message) ? err.message : String(err);
    if (/user rejected|rejected the request|declined/i.test(msg)) return tr("Transacción cancelada en Phantom", "Transaction cancelled in Phantom");
    if (/blockhash/i.test(msg)) return tr("Blockhash caducado; vuelve a intentar", "Blockhash expired; please retry");
    return msg.length > 240 ? msg.slice(0, 240) + "…" : msg;
  }

  async function waitForSignature(sig) {
    for (let i = 0; i < 45; i++) {
      try {
        const res = await rpcCall("getSignatureStatuses", [[sig], { searchTransactionHistory: true }]);
        const st = res && res.value && res.value[0];
        if (st) {
          if (st.err) {
            const txt = JSON.stringify(st.err);
            const m = /"Custom":\s*(\d+)/.exec(txt);
            if (m && ERROR_MAP[Number(m[1])]) throw new Error(tr(ERROR_MAP[Number(m[1])][0], ERROR_MAP[Number(m[1])][1]));
            throw new Error(tr("La transacción falló on-chain: ", "Transaction failed on-chain: ") + txt);
          }
          if (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized") return st;
        }
      } catch (e) {
        if (e && /falló on-chain|failed on-chain/.test(e.message)) throw e;
      }
      await new Promise((r) => setTimeout(r, 900));
    }
    throw new Error(tr("Transacción enviada pero aún sin confirmar; revisa el Explorer.", "Transaction sent but not confirmed yet; check the Explorer."));
  }

  function errorFromLogs(logs) {
    for (const line of logs || []) {
      const m = /custom program error: 0x([0-9a-f]+)/i.exec(String(line));
      if (m) {
        const code = parseInt(m[1], 16);
        if (ERROR_MAP[code]) return tr(ERROR_MAP[code][0], ERROR_MAP[code][1]);
        return "Custom error " + code;
      }
      if (/insufficient lamports|insufficient funds/i.test(String(line))) return tr("SOL insuficiente para fees/rent", "Not enough SOL for fees/rent");
    }
    return null;
  }
  function decodeSimError(errObj, logs) {
    const fromLogs = errorFromLogs(logs);
    if (fromLogs) return fromLogs;
    const txt = JSON.stringify(errObj);
    const m = /"Custom":\s*(\d+)/.exec(txt);
    if (m && ERROR_MAP[Number(m[1])]) return tr(ERROR_MAP[Number(m[1])][0], ERROR_MAP[Number(m[1])][1]);
    return txt;
  }

  async function signTransactionWithWallet(tx) {
    if (activeAdapter && activeAdapter.kind === "standard" && standardWallet) {
      const feat = standardWallet.features && standardWallet.features["solana:signTransaction"];
      if (!feat || typeof feat.signTransaction !== "function") throw new Error(tr("Esta wallet no soporta firma de transacciones Solana", "This wallet does not support Solana transaction signing"));
      let account = standardAccount || (standardWallet.accounts || []).find((a) => (a.chains || []).includes("solana:mainnet")) || (standardWallet.accounts || [])[0];
      if (!account) throw new Error(tr("La wallet no tiene una cuenta Solana activa", "Wallet has no active Solana account"));
      const bytes = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const res = await feat.signTransaction({ transaction: bytes, account, chain: "solana:mainnet" });
      const item = Array.isArray(res) ? res[0] : res;
      const signedBytes = item && (item.signedTransaction || item.transaction);
      if (!signedBytes) throw new Error(tr("La wallet no devolvió la transacción firmada", "Wallet did not return the signed transaction"));
      return { serialize: () => signedBytes };
    }
    if (!provider || typeof provider.signTransaction !== "function") {
      const p = providerAvailable();
      if (p) { provider = p; bindProvider(p); }
    }
    if (!provider || typeof provider.signTransaction !== "function") throw new Error(tr("La wallet no está disponible para firmar", "Wallet is not available to sign"));
    return await provider.signTransaction(tx);
  }

  let txPreviewResolver = null;
  function askTxPreview(meta, sim) {
    return new Promise((resolve) => {
      txPreviewResolver = resolve;
      const d = $("txPreviewDialog");
      if (!d) { resolve(false); return; }
      if ($("txPreviewTitle")) $("txPreviewTitle").textContent = meta.title;
      const dl = $("txPreviewLines");
      if (dl) {
        dl.innerHTML = "";
        const rows = (meta.lines || []).slice();
        rows.push([tr("Programa", "Program"), C.program, "mono"]);
        rows.push([tr("Red", "Network"), (C.cluster || "mainnet-beta") + (activeAdapter ? " · " + activeAdapter.name : ""), ""]);
        for (const row of rows) {
          const dt = document.createElement("dt");
          dt.textContent = row[0];
          const dd = document.createElement("dd");
          dd.textContent = row[1];
          if (row[2]) dd.className = row[2];
          dl.appendChild(dt);
          dl.appendChild(dd);
        }
      }
      const warn = $("txPreviewWarning");
      if (warn) {
        warn.hidden = !meta.warning;
        warn.textContent = meta.warning || "";
        warn.className = meta.danger ? "note warn-note" : "note";
      }
      const pill = $("txPreviewSim");
      if (pill) {
        if (sim.ok) { pill.textContent = tr("SIMULACIÓN OK", "SIMULATION OK"); pill.className = "pill ok"; }
        else { pill.textContent = tr("SIMULACIÓN NO DISPONIBLE", "SIMULATION UNAVAILABLE"); pill.className = "pill warn"; }
      }
      const simText = $("txPreviewSimText");
      if (simText) {
        simText.textContent = sim.ok
          ? tr(`Simulación correcta: ~${fmtInt(sim.units || 0)} compute units; la transacción no falla con el estado on-chain actual.`, `Simulation succeeded: ~${fmtInt(sim.units || 0)} compute units; the transaction does not fail against current on-chain state.`)
          : tr("No se pudo simular ahora (RPC ocupado); tu wallet hará su propia simulación y aviso al firmar.", "Simulation unavailable right now (RPC busy); your wallet will run its own simulation and warning when signing.");
      }
      const signBtn = $("txPreviewSign");
      if (signBtn) {
        signBtn.textContent = tr("Firmar en ", "Sign in ") + (activeAdapter ? activeAdapter.name : tr("wallet", "wallet"));
        signBtn.className = meta.danger ? "btn danger" : "btn primary";
      }
      if (typeof d.showModal === "function") { try { if (!d.open) d.showModal(); return; } catch (_) {} }
      d.setAttribute("open", "");
    });
  }
  function resolveTxPreview(value) {
    const r = txPreviewResolver;
    txPreviewResolver = null;
    const d = $("txPreviewDialog");
    if (d) { try { if (d.open) d.close(); else d.removeAttribute("open"); } catch (_) { d.removeAttribute("open"); } }
    if (r) r(value);
  }
  on("txPreviewCancel", "click", () => resolveTxPreview(false));
  on("txPreviewSign", "click", () => resolveTxPreview(true));
  if ($("txPreviewDialog")) $("txPreviewDialog").addEventListener("close", () => {
    if (txPreviewResolver) { const r = txPreviewResolver; txPreviewResolver = null; r(false); }
  });

  async function sendTx(ixs, extraSigners = [], meta = {}) {
    if (!walletKey) throw new Error("wallet");
    const c = conn();
    const ownerPk = new PublicKey(walletKey);
    const { blockhash } = await c.getLatestBlockhash("confirmed");
    const tx = new Transaction({ feePayer: ownerPk, recentBlockhash: blockhash });
    for (const ix of ixs) tx.add(ix);
    if (extraSigners.length) tx.sign(...extraSigners);

    // Simulación previa por JSON-RPC (web3.simulateTransaction es rechazado por algunos RPC):
    // si la transacción fallaría, no se pide firma.
    let sim = { ok: false, units: 0, unavailable: true };
    let simErrText = null;
    try {
      const rawSim = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const simRes = await rpcCall("simulateTransaction", [
        Buffer.from(rawSim).toString("base64"),
        { encoding: "base64", sigVerify: false, replaceRecentBlockhash: true, commitment: "confirmed" }
      ]);
      const val = simRes && simRes.value;
      if (val && val.err) simErrText = decodeSimError(val.err, val.logs || []);
      else sim = { ok: true, units: (val && val.unitsConsumed) || 0 };
    } catch (e) {
      // Error de red al simular: seguimos mostrando vista previa con aviso; la wallet simula igualmente.
      console.warn("simulation unavailable", e);
    }
    if (simErrText) throw new Error(simErrText);

    const approved = await askTxPreview(meta, sim);
    if (!approved) {
      const err = new Error(tr("Transacción cancelada por el usuario.", "Transaction cancelled by the user."));
      err.cancelled = true;
      throw err;
    }

    setTxStatus(tr("Esperando firma en tu wallet…", "Waiting for wallet signature…"));
    const signed = await signTransactionWithWallet(tx);
    const raw = signed.serialize();
    const sig = await c.sendRawTransaction(raw, { skipPreflight: false, maxRetries: 3 });
    try {
      await waitForSignature(sig);
    } catch (e) {
      const ee = new Error((e && e.message) || String(e));
      ee.signature = sig;
      throw ee;
    }
    return sig;
  }

  async function runAction(btnEl, fn) {
    if (txBusy) return;
    setBusy(true);
    setTxStatus(tr("Preparando y simulando transacción…", "Preparing and simulating transaction…"));
    try {
      const sig = await fn();
      setTxStatus(tr("Transacción confirmada.", "Transaction confirmed."), "ok", sig);
      setBusy(false);
      await refreshPlatform({ clearBalances: true });
      return sig;
    } catch (e) {
      if (e && e.cancelled) {
        setTxStatus(tr("Cancelado. No se firmó ninguna transacción.", "Cancelled. No transaction was signed."));
        setBusy(false);
        return null;
      }
      console.error(e);
      setTxStatus(await describeTxError(e), "err", e && e.signature);
      setBusy(false);
      return null;
    }
  }

  function requireWallet() {
    if (!walletKey) { openWalletModal(); return false; }
    const canSign = (activeAdapter && activeAdapter.kind === "standard" && standardWallet && standardWallet.features && standardWallet.features["solana:signTransaction"]) ||
      (provider && typeof provider.signTransaction === "function") || providerAvailable();
    if (!canSign) { openWalletModal(); return false; }
    return true;
  }

  /* ---------------- forms ---------------- */
  on("btnDepositMax", "click", () => {
    const f = getSelectedFarm();
    if (!f || !walletKey || f.error) return;
    const raw = walletMintBalances[f.stakeMint];
    if (raw === undefined || raw === null) return;
    if ($("depositAmount")) $("depositAmount").value = rawToInput(raw, f.stakeDecimals);
  });
  on("btnWithdrawMax", "click", () => {
    const f = getSelectedFarm();
    const pos = getSelectedPosition();
    if (!f || f.error || !pos) return;
    if ($("withdrawAmount")) $("withdrawAmount").value = rawToInput(pos.amount, f.stakeDecimals);
  });
  on("positionSelect", "change", () => { const f = getSelectedFarm(); if (f) renderSelectedFarm(); });

  on("depositForm", "submit", async (e) => {
    e.preventDefault();
    if (!requireWallet()) return;
    const f = getSelectedFarm();
    if (!f || f.error) return;
    if (farmStatus(f).code === "ended") { setTxStatus(tr("La granja ya terminó; no se puede depositar.", "Farm has ended; deposits are closed."), "err"); return; }
    const raw = parseUnitsStrict($("depositAmount") ? $("depositAmount").value : "", f.stakeDecimals);
    if (raw === null || raw <= 0n) { setTxStatus(tr("Cantidad inválida (respeta los decimales del token).", "Invalid amount (respect token decimals)."), "err"); return; }
    const bal = walletMintBalances[f.stakeMint];
    if (bal !== undefined && bal !== null && bal < raw) { setTxStatus(tr("Saldo insuficiente del token de stake.", "Not enough stake token balance."), "err"); return; }

    const list = positionsFor(f.key);
    const selVal = $("positionSelect") && !$("positionSelectWrap").hidden ? $("positionSelect").value : null;
    let posPk, posSigner = false, posKeypair = null;
    if (!list.length || selVal === "__new__") {
      posKeypair = Keypair.generate();
      posPk = posKeypair.publicKey;
      posSigner = true;
    } else {
      const existing = getSelectedPosition();
      if (!existing) { setTxStatus(tr("Selecciona una posición válida.", "Select a valid position."), "err"); return; }
      posPk = new PublicKey(existing.key);
    }

    await runAction($("btnDeposit"), async () => {
      const owner = new PublicKey(walletKey);
      const c = conn();
      const ixs = [];
      const stakeMintPk = new PublicKey(f.stakeMint);
      const userStake = getAssociatedTokenAddressSync(stakeMintPk, owner, false, f.stakeTokenProgram);
      ixs.push(createAssociatedTokenAccountIdempotentInstruction(owner, userStake, owner, stakeMintPk, f.stakeTokenProgram));
      const signers = [];
      if (posSigner) {
        const rent = await c.getMinimumBalanceForRentExemption(POS_SIZE);
        ixs.push(SystemProgram.createAccount({
          fromPubkey: owner,
          newAccountPubkey: posPk,
          lamports: rent,
          space: POS_SIZE,
          programId: PROGRAM_ID
        }));
        signers.push(posKeypair);
      }
      const [authority] = authorityOf(new PublicKey(f.key));
      ixs.push(posIx(1, new PublicKey(f.key), posPk, owner, userStake, new PublicKey(f.stakeVault), stakeMintPk, authority, f.stakeTokenProgram, raw, posSigner));
      const sig = await sendTx(ixs, signers, {
        title: tr("Depositar stake en la granja", "Deposit stake into the farm"),
        lines: [
          [tr("Cantidad", "Amount"), `${fmtUnits(raw, f.stakeDecimals, 6)} ${tokenLabel(f.stakeMint)}`],
          [tr("Granja", "Farm"), f.key, "mono"],
          [tr("Posición", "Position"), posSigner ? tr("Nueva posición (se crea y firma)", "New position (created and signed)") : posPk.toBase58(), posSigner ? "" : "mono"]
        ]
      });
      if ($("depositAmount")) $("depositAmount").value = "";
      return sig;
    });
  });

  on("withdrawForm", "submit", async (e) => {
    e.preventDefault();
    if (!requireWallet()) return;
    const f = getSelectedFarm();
    const pos = getSelectedPosition();
    if (!f || f.error || !pos) { setTxStatus(tr("No hay posición seleccionada.", "No position selected."), "err"); return; }
    const raw = parseUnitsStrict($("withdrawAmount") ? $("withdrawAmount").value : "", f.stakeDecimals);
    if (raw === null || raw <= 0n) { setTxStatus(tr("Cantidad inválida.", "Invalid amount."), "err"); return; }
    if (raw > pos.amount) { setTxStatus(tr("El retiro supera tu stake.", "Withdraw exceeds your stake."), "err"); return; }
    await runAction($("btnWithdraw"), async () => {
      const owner = new PublicKey(walletKey);
      const stakeMintPk = new PublicKey(f.stakeMint);
      const userStake = getAssociatedTokenAddressSync(stakeMintPk, owner, false, f.stakeTokenProgram);
      const [authority] = authorityOf(new PublicKey(f.key));
      const ixs = [
        createAssociatedTokenAccountIdempotentInstruction(owner, userStake, owner, stakeMintPk, f.stakeTokenProgram),
        posIx(2, new PublicKey(f.key), new PublicKey(pos.key), owner, userStake, new PublicKey(f.stakeVault), stakeMintPk, authority, f.stakeTokenProgram, raw, false)
      ];
      const sig = await sendTx(ixs, [], {
        title: tr("Retirar stake de la granja", "Withdraw stake from the farm"),
        lines: [
          [tr("Cantidad", "Amount"), `${fmtUnits(raw, f.stakeDecimals, 6)} ${tokenLabel(f.stakeMint)}`],
          [tr("Granja", "Farm"), f.key, "mono"],
          [tr("Posición", "Position"), pos.key, "mono"]
        ],
        warning: tr("Las recompensas pendientes se conservan en tu posición para reclamarlas después.", "Pending rewards stay in your position so you can claim them later.")
      });
      if ($("withdrawAmount")) $("withdrawAmount").value = "";
      return sig;
    });
  });

  on("btnClaim", "click", async () => {
    if (!requireWallet()) return;
    const f = getSelectedFarm();
    const pos = getSelectedPosition();
    if (!f || f.error || !pos) return;
    await runAction($("btnClaim"), async () => {
      const owner = new PublicKey(walletKey);
      const rewardMintPk = new PublicKey(f.rewardMint);
      const userReward = getAssociatedTokenAddressSync(rewardMintPk, owner, false, f.rewardTokenProgram);
      const [authority] = authorityOf(new PublicKey(f.key));
      const ixs = [
        createAssociatedTokenAccountIdempotentInstruction(owner, userReward, owner, rewardMintPk, f.rewardTokenProgram),
        posIx(4, new PublicKey(f.key), new PublicKey(pos.key), owner, userReward, new PublicKey(f.rewardVault), rewardMintPk, authority, f.rewardTokenProgram, undefined, false)
      ];
      const acc = currentSlot !== null ? accrueAt(f, currentSlot) : { accW: f.accW, accF: f.accF };
      const owed = owedAt(pos, acc.accW, acc.accF);
      return await sendTx(ixs, [], {
        title: tr("Reclamar recompensas", "Claim rewards"),
        lines: [
          [tr("Recompensas reclamables", "Claimable rewards"), owed >= 0n ? `${fmtUnits(owed, f.rewardDecimals, 6)} ${tokenLabel(f.rewardMint)}` : "—"],
          [tr("Granja", "Farm"), f.key, "mono"],
          [tr("Posición", "Position"), pos.key, "mono"]
        ]
      });
    });
  });

  on("btnHarvest", "click", async () => {
    if (!requireWallet()) return;
    const f = getSelectedFarm();
    if (!f || f.error) return;
    await runAction($("btnHarvest"), async () => {
      const owner = new PublicKey(walletKey);
      const ix = posIx(3, new PublicKey(f.key), owner, owner, owner, owner, owner, owner, TOKEN_PROGRAM_ID);
      return await sendTx([ix], [], {
        title: tr("Actualizar calendario de la granja (harvest)", "Update the farm calendar (harvest)"),
        lines: [
          [tr("Granja", "Farm"), f.key, "mono"],
          [tr("Cuenta que firma", "Signing account"), walletKey, "mono"]
        ],
        warning: tr("No mueve tus fondos ni tus recompensas: solo actualiza el acumulador de la granja y paga la fee de red.", "It does not move your funds or rewards: it only updates the farm accumulator and pays the network fee.")
      });
    });
  });

  on("btnExit", "click", async () => {
    if (!requireWallet()) return;
    const f = getSelectedFarm();
    const pos = getSelectedPosition();
    if (!f || f.error || !pos || pos.amount === 0n) return;
    const accExit = currentSlot !== null ? accrueAt(f, currentSlot) : { accW: f.accW, accF: f.accF };
    const forfeited = owedAt(pos, accExit.accW, accExit.accF);
    await runAction($("btnExit"), async () => {
      const owner = new PublicKey(walletKey);
      const stakeMintPk = new PublicKey(f.stakeMint);
      const userStake = getAssociatedTokenAddressSync(stakeMintPk, owner, false, f.stakeTokenProgram);
      const [authority] = authorityOf(new PublicKey(f.key));
      const ixs = [
        createAssociatedTokenAccountIdempotentInstruction(owner, userStake, owner, stakeMintPk, f.stakeTokenProgram),
        posIx(5, new PublicKey(f.key), new PublicKey(pos.key), owner, userStake, new PublicKey(f.stakeVault), stakeMintPk, authority, f.stakeTokenProgram, undefined, false)
      ];
      return await sendTx(ixs, [], {
        title: tr("Salida de emergencia", "Emergency exit"),
        danger: true,
        lines: [
          [tr("Stake devuelto", "Stake returned"), `${fmtUnits(pos.amount, f.stakeDecimals, 6)} ${tokenLabel(f.stakeMint)}`],
          [tr("Recompensas renunciadas", "Rewards forfeited"), forfeited >= 0n ? `${fmtUnits(forfeited, f.rewardDecimals, 6)} ${tokenLabel(f.rewardMint)}` : "—", "bad"],
          [tr("Granja", "Farm"), f.key, "mono"],
          [tr("Posición", "Position"), pos.key, "mono"]
        ],
        warning: tr("Esta acción devuelve tu stake completo y RENUNCIA a las recompensas no reclamadas; no se calcula ningún reward en esta salida.", "This returns your full stake and FORFEITS unclaimed rewards; no reward math is done in this exit.")
      });
    });
  });

  on("btnRefreshFarms", "click", () => { if (!refreshing) refreshPlatform({ clearBalances: true }); });

  /* ---------------- open farm ---------------- */
  function prefillOpenFarmForm() {
    if (currentSlot === null) return;
    const s = $("openStart"), e = $("openStop");
    if (s && !s.value.trim()) s.value = (currentSlot + 150n).toString();
    if (e && !e.value.trim()) {
      const start = parseSlotStrict(s ? s.value : "") ?? (currentSlot + 150n);
      e.value = (start + 648000n).toString();
    }
    updateOpenFarmPreview();
  }

  let previewTimer = null;
  function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(updateOpenFarmPreview, 180); }

  async function updateOpenFarmPreview() {
    const el = $("openFarmPreview"), hint = $("openFarmHint");
    if (!el) return;
    const seq = ++previewSeq;
    const rewardMintStr = $("openRewardMint") ? $("openRewardMint").value.trim() : "";
    const rateStr = $("openRate") ? $("openRate").value.trim() : "";
    const startStr = $("openStart") ? $("openStart").value.trim() : "";
    const stopStr = $("openStop") ? $("openStop").value.trim() : "";
    if (hint && !walletKey) hint.textContent = tr("Conecta una wallet para abrir una granja.", "Connect a wallet to open a farm.");
    if (!rateStr || !startStr || !stopStr || !rewardMintStr) {
      el.textContent = "—";
      if (hint && walletKey) hint.textContent = tr("Completa mint de recompensa, rate, start y stop.", "Fill in reward mint, rate, start and stop.");
      return;
    }
    const start = parseSlotStrict(startStr), stop = parseSlotStrict(stopStr);
    if (start === null || stop === null) { el.textContent = tr("Slots inválidos", "Invalid slots"); return; }
    if (stop <= start) { el.textContent = tr("El stop debe ser mayor que el start", "Stop must be greater than start"); return; }
    let meta;
    try { meta = await getMintMeta(rewardMintStr); } catch (_) { if (seq === previewSeq) el.textContent = tr("Reward mint inválido", "Invalid reward mint"); return; }
    if (seq !== previewSeq) return;
    const rateRaw = parseUnitsStrict(rateStr, meta.decimals);
    if (rateRaw === null || rateRaw <= 0n) { el.textContent = tr("Rate inválido", "Invalid rate"); return; }
    const slots = stop - start;
    const budget = rateRaw * slots;
    el.textContent = `${tr("Presupuesto", "Budget")}: ${fmtUnits(budget, meta.decimals, 6)} ${tokenLabel(rewardMintStr)} · ${fmtUnits(rateRaw, meta.decimals, 6)}/slot × ${fmtInt(slots)} slots`;
    if (hint) {
      if (currentSlot !== null && start <= currentSlot) hint.textContent = tr(`El start debe ser futuro (slot actual ${currentSlot.toString()}); usa ≥ ${(currentSlot + 30n).toString()}.`, `Start must be in the future (current slot ${currentSlot.toString()}); use ≥ ${(currentSlot + 30n).toString()}.`);
      else hint.textContent = tr("El presupuesto completo se transfiere al reward vault al abrir.", "The full budget is transferred to the reward vault on open.");
    }
  }

  ["openRewardMint", "openRate", "openStart", "openStop", "openStakeMint"].forEach((id) => {
    on(id, "input", schedulePreview);
  });

  on("openFarmForm", "submit", async (e) => {
    e.preventDefault();
    if (!requireWallet()) return;
    const stakeMintStr = $("openStakeMint") ? $("openStakeMint").value.trim() : "";
    const rewardMintStr = $("openRewardMint") ? $("openRewardMint").value.trim() : "";
    const rateStr = $("openRate") ? $("openRate").value.trim() : "";
    const start = parseSlotStrict($("openStart") ? $("openStart").value : "");
    const stop = parseSlotStrict($("openStop") ? $("openStop").value : "");
    if (!parsePubkey(stakeMintStr) || !parsePubkey(rewardMintStr)) { setTxStatus(tr("Mints inválidos.", "Invalid mints."), "err"); return; }
    if (stakeMintStr === rewardMintStr) { setTxStatus(tr("Stake y reward mint deben ser distintos.", "Stake and reward mints must differ."), "err"); return; }
    if (start === null || stop === null || stop <= start) { setTxStatus(tr("Calendario inválido.", "Invalid schedule."), "err"); return; }
    let stakeMeta, rewardMeta, slotNow;
    try {
      [stakeMeta, rewardMeta] = await Promise.all([getMintMeta(stakeMintStr), getMintMeta(rewardMintStr)]);
      slotNow = BigInt(await withRpc((c) => c.getSlot("confirmed")));
    } catch (err) { setTxStatus(await describeTxError(err), "err"); return; }
    if (start < slotNow + 20n) { setTxStatus(tr("El start debe ser al menos ~20 slots en el futuro.", "Start must be at least ~20 slots in the future."), "err"); return; }
    const rateRaw = parseUnitsStrict(rateStr, rewardMeta.decimals);
    if (rateRaw === null || rateRaw <= 0n) { setTxStatus(tr("Rate inválido (respeta decimales del reward).", "Invalid rate (respect reward decimals)."), "err"); return; }
    const budget = rateRaw * (stop - start);
    if (budget <= 0n) { setTxStatus(tr("Presupuesto cero.", "Zero budget."), "err"); return; }
    let balance;
    try { balance = await fetchWalletTokenRaw(rewardMintStr); } catch (_) { balance = null; }
    if (balance !== null && balance < budget) {
      setTxStatus(tr(`Saldo insuficiente de ${tokenLabel(rewardMintStr)}: tienes ${fmtUnits(balance, rewardMeta.decimals, 6)} y necesitas ${fmtUnits(budget, rewardMeta.decimals, 6)}.`, `Not enough ${tokenLabel(rewardMintStr)}: you have ${fmtUnits(balance, rewardMeta.decimals, 6)} and need ${fmtUnits(budget, rewardMeta.decimals, 6)}.`), "err");
      return;
    }
    await runAction($("btnOpenFarm"), async () => {
      const owner = new PublicKey(walletKey);
      const c = conn();
      const farmKeypair = Keypair.generate();
      const [authority, bump] = authorityOf(farmKeypair.publicKey);
      const stakeMintPk = new PublicKey(stakeMintStr), rewardMintPk = new PublicKey(rewardMintStr);
      const stakeVault = getAssociatedTokenAddressSync(stakeMintPk, authority, true, stakeMeta.programId);
      const rewardVault = getAssociatedTokenAddressSync(rewardMintPk, authority, true, rewardMeta.programId);
      const funderReward = getAssociatedTokenAddressSync(rewardMintPk, owner, false, rewardMeta.programId);
      const rent = await c.getMinimumBalanceForRentExemption(FARM_SIZE);
      const ixs = [
        createAssociatedTokenAccountIdempotentInstruction(owner, funderReward, owner, rewardMintPk, rewardMeta.programId),
        createAssociatedTokenAccountIdempotentInstruction(owner, stakeVault, authority, stakeMintPk, stakeMeta.programId),
        createAssociatedTokenAccountIdempotentInstruction(owner, rewardVault, authority, rewardMintPk, rewardMeta.programId),
        SystemProgram.createAccount({
          fromPubkey: owner,
          newAccountPubkey: farmKeypair.publicKey,
          lamports: rent,
          space: FARM_SIZE,
          programId: PROGRAM_ID
        }),
        initIx(farmKeypair.publicKey, owner, funderReward, rewardVault, rewardMintPk, authority, rewardMeta.programId, stakeVault, bump, rateRaw, start, stop)
      ];
      const sig = await sendTx(ixs, [farmKeypair], {
        title: tr("Abrir una granja permissionless", "Open a permissionless farm"),
        danger: true,
        lines: [
          [tr("Stake mint", "Stake mint"), stakeMintStr, "mono"],
          [tr("Reward mint", "Reward mint"), rewardMintStr, "mono"],
          [tr("Rate", "Rate"), `${fmtUnits(rateRaw, rewardMeta.decimals, 6)} ${tokenLabel(rewardMintStr)} / slot`],
          [tr("Calendario", "Schedule"), `${fmtInt(start)} → ${fmtInt(stop)} (${fmtInt(stop - start)} slots)`],
          [tr("Presupuesto transferido", "Budget transferred"), `${fmtUnits(budget, rewardMeta.decimals, 6)} ${tokenLabel(rewardMintStr)}`, "bad"],
          [tr("Nueva granja", "New farm"), farmKeypair.publicKey.toBase58(), "mono"]
        ],
        warning: tr("Al abrir se transfiere el presupuesto completo de recompensas al reward vault de la granja. Es permissionless e irreversible: no hay admin, pausa ni forma de recuperar el presupuesto.", "Opening transfers the full reward budget into the farm's reward vault. It is permissionless and irreversible: there is no admin, pause or way to recover the budget.")
      });
      selectedFarmKey = farmKeypair.publicKey.toBase58();
      return sig;
    });
  });

  /* =================================================================
     wallet change handlers
     ================================================================= */
  function onWalletChanged() {
    walletMintBalances = {};
    balanceFetchPending.clear();
    if (walletKey) {
      if ($("btnOpenFarm")) $("btnOpenFarm").disabled = false;
      loadPositions()
        .catch(() => { positions = []; })
        .finally(() => { renderPlatform(); });
    } else {
      positionSeq++;
      positions = [];
      renderPlatform();
    }
    updateOpenFarmPreview();
  }

  /* =================================================================
     security verification
     ================================================================= */
  async function sha256Hex(bytes) {
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function verifyProgramOnChain() {
    const btn = $("btnVerifyProgram"), pill = $("securityPill"), out = $("securityResult");
    if (btn) btn.disabled = true;
    if (pill) { pill.textContent = tr("VERIFICANDO…", "VERIFYING…"); pill.className = "pill warn"; }
    if (out) { out.hidden = false; out.className = "security-result"; out.textContent = tr("Consultando programa y ProgramData en mainnet…", "Fetching program and ProgramData from mainnet…"); }
    try {
      const [progRes, pdRes] = await Promise.all([
        withRpc((c) => c.getAccountInfo(PROGRAM_ID, "confirmed")),
        withRpc((c) => c.getAccountInfo(new PublicKey(C.programData), "confirmed"))
      ]);
      if (!progRes) throw new Error(tr("Cuenta del programa no encontrada", "Program account not found"));
      if (!pdRes) throw new Error(tr("Cuenta ProgramData no encontrada", "ProgramData account not found"));
      const progData = Buffer.from(progRes.data);
      const variant = progData.readUInt32LE(0);
      const pdAddr = new PublicKey(progData.subarray(4, 36)).toBase58();
      const loaderId = "BPFLoaderUpgradeab1e11111111111111111111111";
      const pdData = Buffer.from(pdRes.data);
      const pdVariant = pdData.readUInt32LE(0);
      const deploySlot = pdData.readBigUInt64LE(4);
      const hasAuth = pdData[12] === 1;
      const auth = hasAuth ? new PublicKey(pdData.subarray(13, 45)).toBase58() : null;
      const bytecode = pdData.subarray(45);
      const hash = await sha256Hex(bytecode);
      const checks = [
        [progRes.executable === true, tr("Programa ejecutable en mainnet", "Program executable on mainnet")],
        [progRes.owner.toBase58() === loaderId, tr("Loader upgradeable oficial", "Official upgradeable loader")],
        [variant === 2 && pdAddr === C.programData, tr("ProgramData coincide con config.js", "ProgramData matches config.js")],
        [pdVariant === 3, tr("Cuenta ProgramData válida", "Valid ProgramData account")],
        [!hasAuth, tr("Upgrade authority: NINGUNA (inmutable)", "Upgrade authority: NONE (immutable)")],
        [hash === C.buildHash, tr("SHA-256 del bytecode coincide con buildHash", "Bytecode SHA-256 matches buildHash")]
      ];
      const ok = checks.every((c) => c[0]);
      if (out) {
        out.className = "security-result " + (ok ? "ok" : "err");
        out.textContent = checks.map((c) => (c[0] ? "✓ " : "✗ ") + c[1]).join("\n") +
          `\n\nprogram: ${C.program}\nprogramData: ${pdAddr}\ndeploySlot: ${deploySlot.toString()}\nbytecode: ${bytecode.length} bytes\nsha256: ${hash}` +
          (auth ? `\nauthority: ${auth}` : "");
      }
      if (pill) { pill.textContent = ok ? tr("VERIFICADO", "VERIFIED") : tr("NO COINCIDE", "MISMATCH"); pill.className = "pill " + (ok ? "ok" : "warn"); }
      showToast(ok ? tr("Programa verificado on-chain ✓", "Program verified on-chain ✓") : tr("La verificación no coincide", "Verification mismatch"));
    } catch (e) {
      console.error(e);
      if (out) { out.hidden = false; out.className = "security-result err"; out.textContent = tr("No se pudo verificar: ", "Could not verify: ") + ((e && e.message) || e); }
      if (pill) { pill.textContent = tr("ERROR", "ERROR"); pill.className = "pill warn"; }
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* =================================================================
     language, nav, boot
     ================================================================= */
  function applyLang(next) {
    lang = next;
    localStorage.setItem("yl-lang", lang);
    document.documentElement.lang = lang;
    document.title = T[lang].title;
    if ($("langEs")) $("langEs").classList.toggle("active", lang === "es");
    if ($("langEn")) $("langEn").classList.toggle("active", lang === "en");
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (el.dataset.es === undefined) el.dataset.es = el.innerHTML;
      el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.es;
    });
    document.querySelectorAll(".copy-btn[data-copy-target]").forEach((b) => { if (!b.dataset.busy) b.textContent = T[lang].copy; });
    renderPhase();
    updateWalletUI();
    renderPlatform();
    if (!refreshing) setSync(syncError ? tr("ERROR RPC", "RPC ERROR") : currentSlot !== null ? tr("SINCRONIZADO", "SYNCED") : "SYNCING…", syncError);
    if (isWalletDialogOpen()) renderWalletList(true);
    updateOpenFarmPreview();
  }

  const navToggle = $("navToggle"), primaryNav = $("primaryNav");
  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", () => {
      const open = primaryNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    primaryNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
      primaryNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }));
  }

  on("btnConnect", "click", () => {
    if (walletKey) { const el = $("farm"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else connectWallet();
  });
  on("btnConnectHero", "click", () => {
    if (walletKey) { const el = $("farm"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else connectWallet();
  });
  on("btnConnectPanel", "click", connectWallet);
  on("btnDisconnect", "click", disconnectWallet);
  on("langEs", "click", () => applyLang("es"));
  on("langEn", "click", () => applyLang("en"));
  on("btnRetryWallets", "click", () => {
    refreshStandardWallets();
    lastWalletSig = "";
    lastConnectError = "";
    renderWalletList(true);
    watchForWallets(5000);
    showToast(tr("Detección reintentada", "Detection retried"));
  });
  on("btnVerifyProgram", "click", verifyProgramOnChain);

  if ($("securityPill")) { $("securityPill").textContent = tr("SIN VERIFICAR", "NOT VERIFIED"); $("securityPill").className = "pill"; }
  window.addEventListener("phantom#initialized", () => { refreshStandardWallets(); if (isWalletDialogOpen()) renderWalletList(true); });
  window.addEventListener("focus", () => { refreshStandardWallets(); if (isWalletDialogOpen()) renderWalletList(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { refreshStandardWallets(); if (isWalletDialogOpen()) renderWalletList(); } });

  applyLang(lang);
  renderPhase();
  setInterval(renderPhase, 1000);
  platformReady = true;
  watchForWallets(9000);

  // Primera carga de la plataforma (independiente de la wallet)
  refreshPlatform();

  window.addEventListener("load", () => { autoConnect(); watchForWallets(9000); });
})();
