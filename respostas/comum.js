// Comum às duas páginas das «Respostas em direto»: ligação ao Firebase, texto com fórmulas e modo escuro.
import CFG from "./firebase-config.js";
const EMU = ["127.0.0.1", "localhost"].includes(location.hostname) && new URLSearchParams(location.search).has("emulador");   // testes locais
export const configurado = !!CFG || EMU;

// «papel» dá um nome à app do Firebase: a sessão do professor e a de um aluno no mesmo navegador não se misturam
export async function ligar(papel) {
  const m = await import("./lib/firebase-libs.js");
  const cfg = EMU ? { apiKey: "demo", projectId: "demo-respostas", databaseURL: "https://demo-respostas-default-rtdb.firebaseio.com" } : CFG;
  const app = m.initializeApp(cfg, papel), auth = m.getAuth(app), db = m.getDatabase(app);
  if (EMU) { m.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); m.connectDatabaseEmulator(db, "127.0.0.1", 9000); }
  const utilizador = await new Promise(res => { const parar = m.onAuthStateChanged(auth, u => { setTimeout(() => parar()); res(u); }); });
  return { m, auth, utilizador, r: c => c ? m.ref(db, c) : m.ref(db) };
}

export const $ = id => document.getElementById(id);
export function el(tag, props = {}, ...filhos) { const e = document.createElement(tag); Object.assign(e, props); e.append(...filhos.filter(x => x != null)); return e; }
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// texto com $…$ (KaTeX) e **negrito**; o resto é escapado
export function tex(s) {
  return String(s ?? "").split(/(\$[^$]+\$)/).map(t => {
    if (/^\$[^$]+\$$/.test(t) && window.katex) return katex.renderToString(t.slice(1, -1), { throwOnError: false });
    return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
  }).join("");
}
export const paragrafos = s => String(s ?? "").split(/\n\n+/).map(p => `<p>${tex(p)}</p>`).join("");
// a figura entra como imagem (um SVG numa <img> não corre código)
export const figura = svg => svg ? el("img", { className: "fig", alt: "Figura da questão", src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) }) : null;

export function tema(botao) {
  const por = e => { document.documentElement.classList.toggle("escuro", e); botao.textContent = e ? "☀" : "☾"; };
  let v = null; try { v = localStorage.getItem("quarto-color-scheme"); } catch (e) {}
  por(v === "alternate");
  botao.onclick = () => { const e = !document.documentElement.classList.contains("escuro"); por(e); try { localStorage.setItem("quarto-color-scheme", e ? "alternate" : "default"); } catch (x) {} };
}
