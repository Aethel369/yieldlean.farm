// Polyfills mínimos para @solana/web3.js y @solana/spl-token en el navegador.
import { Buffer } from "buffer";
if (!globalThis.Buffer) globalThis.Buffer = Buffer;
if (!globalThis.global) globalThis.global = globalThis;
if (!globalThis.process) globalThis.process = { env: {}, browser: true, version: "", nextTick: (fn) => setTimeout(fn, 0) };
