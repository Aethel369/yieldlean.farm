(function () {
  "use strict";
  const C = window.YL_CONFIG;
  if (!C) return;
  const $ = (id) => document.getElementById(id);
  const on = (id, ev, fn) => { const el = $(id); if (el) el.addEventListener(ev, fn); };
  const short = (s, n = 4) => (s ? s.slice(0, n) + "…" + s.slice(-4) : "");
  const exTx = (sig) => "https://explorer.solana.com/tx/" + sig;

  /* ----------------------------------------------------------------
     i18n
     ---------------------------------------------------------------- */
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
      connect: "Conectar Phantom", connecting: "Conectando…",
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
      connect: "Connect Phantom", connecting: "Connecting…",
      connectedToast: "Wallet connected", disconnectedToast: "Wallet disconnected",
      cancelled: "Connection cancelled", connectFail: "Could not connect Phantom",
      noKey: "Phantom did not return a public key"
    }
  };
  const tr = (es, en) => (lang === "en" ? en : es);

  /* ----------------------------------------------------------------
     static links, addresses, bounties
     ---------------------------------------------------------------- */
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
      el.href = exTx(b.tx);
      el.textContent = short(b.tx, 5);
      el.title = b.tx;
    } else if (field === "verdict") {
      el.href = exTx(b.tx);
      el.textContent = short(b.verdict, 5);
      el.title = "verdict " + b.verdict;
    }
  });

  /* ----------------------------------------------------------------
     copy buttons
     ---------------------------------------------------------------- */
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

  /* ----------------------------------------------------------------
     phase + countdown
     ---------------------------------------------------------------- */
  const opens = new Date(C.opens).getTime();
  const closes = new Date(C.closes).getTime();
  const refunds = new Date(C.refunds).getTime();
  const pad = (n) => String(Math.floor(n)).padStart(2, "0");

  function currentPhase(now) {
    if (now < opens) return "notice";
    if (now < closes) return "open";
    if (now < refunds) return "closed";
    return "refund";
  }

  function renderPhase() {
    const now = Date.now();
    const phase = currentPhase(now);
    const t = T[lang];
    const cap = phase.charAt(0).toUpperCase() + phase.slice(1);
    const pill = $("phasePill");
    if (pill) {
      pill.textContent = t["pill" + cap];
      pill.className = "pill " + (phase === "open" ? "ok" : phase === "notice" ? "warn" : "");
    }
    const pt = $("phaseText"), ps = $("phaseSub"), hk = $("heroKicker");
    if (pt) pt.textContent = t["phase" + cap];
    if (ps) ps.textContent = t["sub" + cap];
    if (hk) hk.textContent = t["hero" + cap];
    const label = $("cdLabel");
    if (label) label.textContent = t.cd[phase];
    const target = phase === "notice" ? opens : phase === "open" ? closes : phase === "closed" ? refunds : 0;
    const diff = Math.max(0, target - now);
    if ($("cdD")) $("cdD").textContent = phase === "refund" ? "00" : pad(diff / 86400000);
    if ($("cdH")) $("cdH").textContent = phase === "refund" ? "00" : pad((diff % 86400000) / 3600000);
    if ($("cdM")) $("cdM").textContent = phase === "refund" ? "00" : pad((diff % 3600000) / 60000);
    if ($("cdS")) $("cdS").textContent = phase === "refund" ? "00" : pad((diff % 60000) / 1000);
  }

  /* ----------------------------------------------------------------
     Phantom wallet (desktop extension / Phantom in-app browser)
     ---------------------------------------------------------------- */
  const providerAvailable = () => {
    if (window.phantom && window.phantom.solana && window.phantom.solana.isPhantom) return window.phantom.solana;
    if (window.solana && window.solana.isPhantom) return window.solana;
    return null;
  };

  let provider = null;
  let walletKey = null;
  let connecting = false;
  let balanceReq = 0;
  const boundProviders = new WeakSet();

  function updateWalletUI() {
    const connected = !!walletKey;
    const disc = $("walletDisconnected"), conn = $("walletConnected");
    if (disc) disc.hidden = connected;
    if (conn) conn.hidden = !connected;

    const btn = $("btnConnect");
    if (btn) btn.dataset.state = connecting ? "loading" : connected ? "connected" : "disconnected";
    const label = connecting ? T[lang].connecting : connected ? short(walletKey, 4) : T[lang].connect;
    if ($("btnConnectLabel")) $("btnConnectLabel").textContent = label;
    if ($("btnConnectHeroLabel")) $("btnConnectHeroLabel").textContent = label;
    if ($("btnConnectHero")) {
      $("btnConnectHero").dataset.state = connected ? "connected" : "disconnected";
      $("btnConnectHero").disabled = connecting;
    }
    if (connected) {
      if ($("walletAddress")) $("walletAddress").textContent = walletKey;
      if ($("walletExplorer")) $("walletExplorer").href = "https://explorer.solana.com/address/" + walletKey;
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 3200);
  }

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
  }

  function clearWalletState() {
    walletKey = null;
    balanceReq++;
    if ($("walletSol")) $("walletSol").textContent = "—";
    if ($("walletYl")) $("walletYl").textContent = "—";
    if ($("walletAddress")) $("walletAddress").textContent = "…";
    updateWalletUI();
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

  function showInstallDialog() {
    const d = $("installDialog");
    if (!d) return;
    if (typeof d.showModal === "function") { try { d.showModal(); return; } catch (_) {} }
    d.setAttribute("open", "");
  }
  function closeDialogs() {
    document.querySelectorAll("dialog[open]").forEach((d) => { try { d.close(); } catch (_) { d.removeAttribute("open"); } });
  }

  async function connectWallet() {
    if (connecting) return;
    const p = providerAvailable();
    if (!p) { showInstallDialog(); return; }
    provider = p;
    bindProvider(p);
    connecting = true;
    updateWalletUI();
    try {
      const resp = await p.connect();
      const pk = (resp && resp.publicKey) || p.publicKey;
      if (!pk) throw new Error("no-key");
      setWallet(pk, { refresh: true });
      showToast(T[lang].connectedToast);
    } catch (err) {
      if (err && err.code === 4001) showToast(T[lang].cancelled);
      else if (err && err.message === "no-key") showToast(T[lang].noKey);
      else showToast(T[lang].connectFail);
    } finally {
      connecting = false;
      updateWalletUI();
    }
  }

  async function disconnectWallet() {
    try { if (provider && typeof provider.disconnect === "function") await provider.disconnect(); } catch (_) {}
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
      if (pk) setWallet(pk, { refresh: true });
    } catch (_) { /* not trusted yet: stay disconnected */ }
  }

  on("btnConnect", "click", () => {
    if (walletKey) { const el = $("farm"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
    else connectWallet();
  });
  on("btnConnectHero", "click", () => { if (walletKey) { const el = $("farm"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } else connectWallet(); });
  on("btnConnectPanel", "click", connectWallet);
  on("btnDisconnect", "click", disconnectWallet);

  document.querySelectorAll("[data-close-dialog]").forEach((btn) => btn.addEventListener("click", closeDialogs));
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) closeDialogs(); });
  });

  /* ----------------------------------------------------------------
     language
     ---------------------------------------------------------------- */
  function applyLang(next) {
    lang = next;
    localStorage.setItem("yl-lang", lang);
    document.documentElement.lang = lang;
    document.title = T[lang].title;
    const bEs = $("langEs"), bEn = $("langEn");
    if (bEs) bEs.classList.toggle("active", lang === "es");
    if (bEn) bEn.classList.toggle("active", lang === "en");
    document.querySelectorAll("[data-en]").forEach((el) => {
      if (el.dataset.es === undefined) el.dataset.es = el.innerHTML;
      el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.es;
    });
    document.querySelectorAll(".copy-btn[data-copy-target]").forEach((b) => { if (!b.dataset.busy) b.textContent = T[lang].copy; });
    renderPhase();
    updateWalletUI();
  }

  /* ----------------------------------------------------------------
     mobile nav & copy delegation
     ---------------------------------------------------------------- */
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

  on("langEs", "click", () => applyLang("es"));
  on("langEn", "click", () => applyLang("en"));

  /* ----------------------------------------------------------------
     boot
     ---------------------------------------------------------------- */
  applyLang(lang);
  renderPhase();
  setInterval(renderPhase, 1000);
  window.addEventListener("load", autoConnect);
})();
