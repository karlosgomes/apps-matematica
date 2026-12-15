// uma turma simulada contra os emuladores: node turma.mjs <conjunto.json> <pasta-das-fotos> [n.º de alunos]
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
const [, , CONJ, OUT = "/tmp/respostas-testes", N = "30"] = process.argv, n = +N;
const B = "http://127.0.0.1:8767/respostas/", DB = "http://127.0.0.1:9000", NS = "demo-respostas-default-rtdb", DONO = { Authorization: "Bearer owner" };
mkdirSync(OUT, { recursive: true });
const rest = async (c, method = "GET", body) => (await fetch(`${DB}/${c}.json?ns=${NS}`, { method, headers: DONO, body })).json();
const perguntas = JSON.parse(readFileSync(CONJ)).perguntas;
let falhas = 0; const ver = (nome, cond, extra = "") => { if (!cond) falhas++; console.log(cond ? "ok " : "MAU", nome, extra); };
const email = `prof${Date.now()}@exemplo.pt`;
const conta = await (await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "segredo1", returnSecureToken: true }) })).json();
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", headless: true }), erros = [];
const pag = async (quem, w, h, ctx) => { ctx ||= await nav.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); p.on("pageerror", e => erros.push(quem + ": " + e.message)); p.on("console", m => { if (m.type() === "error") erros.push(quem + " consola: " + m.text()); }); return p; };
const txt = (p, s) => p.$eval(s, e => e.textContent.trim()), esp = ms => new Promise(r => setTimeout(r, ms));
const P = await pag("prof", 1366, 768);
const login = async () => { await P.goto(B + "professor.html?emulador"); await P.waitForSelector("#login:not([hidden])"); await P.fill("#email", email); await P.fill("#senha", "segredo1"); await P.click("#login button"); };
await login(); await P.waitForFunction(() => document.querySelector("#msg").textContent.includes("autorizada"));
ver("conta por autorizar é travada", (await txt(P, "#msg")).includes(conta.localId));
await rest("professores/" + conta.localId, "PUT", "true"); await P.reload(); await P.waitForSelector("#preparar:not([hidden])");
await P.setInputFiles("#ficheiro", CONJ); await P.waitForSelector("#b-criar:not([disabled])"); await P.click("#b-criar");
await P.waitForSelector("#sala:not([hidden])"); const cod = await txt(P, "#cod");
const alunos = await Promise.all(Array.from({ length: n }, async (_, i) => { const p = await pag("aluno" + i, 390, 780); await p.goto(`${B}?emulador#${cod}`); await p.waitForSelector("#espera:not([hidden])", { timeout: 60000 }); return p; }));
await P.waitForFunction(x => document.querySelector("#lig").textContent === String(x), n, { timeout: 20000 });
ver("todos na sessão", true, n); await P.screenshot({ path: OUT + "/0-sala.png" });
await P.click("#b-1");
const responder = async (p, r) => { await p.waitForSelector(".op:not([disabled])"); for (let i = 0; i < r.length; i++) await p.click(`[data-op="${i}${r[i]}"]`); await p.waitForFunction(() => document.querySelector("#estado").textContent.includes("enviada")); };
for (const [k, q] of perguntas.entries()) {
  const letras = q.grupos.map(g => Object.keys(g.opcoes)), dar = (i, d) => [...q.certa].map((c, j) => i % d ? c : letras[j][(i / d + j) % letras[j].length | 0]).join("");
  await P.click("#b-1"); await Promise.all(alunos.map((p, i) => responder(p, dar(i, 2))));
  await P.waitForFunction(x => document.querySelector("#cont span").textContent === String(x), n);
  ver(`${q.id}: ${n} respostas; nada à vista com a votação aberta`, !(await P.$(".barras")) && !(await P.$(".op.certa")));
  if (k === 0) { await alunos[1].screenshot({ path: OUT + "/aluno-aberta.png" }); await alunos[2].reload(); await alunos[2].waitForSelector('[aria-pressed="true"]'); ver("aluno recarrega e a resposta mantém-se", true); await alunos[3].click('[data-op="0A"]'); await alunos[3].click('[data-op="0B"]'); await esp(400); }
  const pub = JSON.stringify(await rest("sessoes/" + cod)); ver(`${q.id}: a chave não está na sessão`, !/certa|notas/.test(pub));
  await P.click("#b-1"); await P.waitForSelector(".barras"); ver(`${q.id}: fechada sem a certa`, !(await P.$(".op.certa")));
  await alunos[0].waitForFunction(() => document.querySelector("#estado").textContent.includes("fechada")); ver(`${q.id}: alunos bloqueados`, !(await alunos[0].$(".op:not([disabled])")));
  const contas = async d => { const r = Array.from({ length: n }, (_, i) => dar(i, d)), esperado = letras.flatMap((L, j) => L.map(l => `(${r.filter(x => x[j] === l).length})`)); const visto = await P.$$eval(".op .v small", e => e.map(x => x.textContent)); return JSON.stringify(visto) === JSON.stringify(esperado); };
  ver(`${q.id}: contagens certas`, await contas(2));
  if (k < 2) { await P.click("#b-2"); await Promise.all(alunos.map((p, i) => responder(p, dar(i, 5)))); await P.waitForFunction(x => document.querySelector("#cont span").textContent === String(x), n); await P.click("#b-1"); await P.waitForSelector(".antes"); ver(`${q.id}: 2.ª votação`, await contas(5)); }
  await P.click("#b-1"); await P.waitForSelector(".op.certa"); await esp(700);
  ver(`${q.id}: certas`, (await P.$$eval(".op.certa .l", e => e.map(x => x.textContent).join(""))) === q.certa);
  const sobra = await P.evaluate(() => document.documentElement.scrollHeight - innerHeight); ver(`${q.id}: cabe no ecrã (1366 × 768)`, sobra <= 0, sobra > 0 ? sobra + " px a mais" : "");
  await alunos[1].waitForSelector(".op.certa"); await P.screenshot({ path: `${OUT}/${q.id}.png` }); await alunos[0].screenshot({ path: `${OUT}/${q.id}-aluno.png`, fullPage: true });
  if (k === 2) { await P.reload(); await P.waitForSelector(".op.certa"); ver("professor recarrega e retoma", (await txt(P, "#nome")) === q.nome); }
  if (k < perguntas.length - 1) { await P.click("#b-1"); await alunos[0].waitForSelector("#espera:not([hidden])"); }
}
await P.click("#b-ant"); await P.waitForSelector(".op.certa"); ver("voltar a uma questão mostra os resultados", true);
await P.click("#b-mao"); await P.fill('input[data-mao]', "7"); await P.keyboard.press("Enter"); await esp(200); ver("contagem à mão soma", (await txt(P, "#cont span")) === String(n + 7)); await P.screenshot({ path: OUT + "/mao.png" });
await P.click("#b-fim"); await P.click("#b-fim"); await P.waitForSelector("#preparar:not([hidden])");
await alunos[0].waitForFunction(() => document.querySelector("#espera").textContent.includes("terminou")); await esp(800);
ver("tudo apagado", !(await rest("sessoes/" + cod)) && !(await rest("respostas/" + cod)) && !(await rest("presentes/" + cod)));
ver("sem erros nas páginas", !erros.length, erros.slice(0, 8).join("\n")); console.log(falhas ? falhas + " falhas" : "TUDO OK");
await nav.close();
