# Respostas em direto

Votação anónima na aula: `professor.html` projeta as questões e abre/fecha as votações; `index.html` é a página dos alunos (código de 5 algarismos ou QR `#12345`).

- **Questões e chave:** não ficam neste repositório (é público). São um ficheiro `.json` local que o professor abre uma vez e que fica em `conjuntos/{uid}` no Firebase, só legível pela conta dele. Formato `respostas-em-direto/1`: `titulo`, `perguntas` = [{`id`, `nome`, `texto` (`$…$` KaTeX, `**negrito**`, parágrafos por linha em branco), `fig` (SVG, opcional), `grupos` = [{`rot`, `opcoes` {A: …}}], `certa` (uma letra por grupo), `notas` (erro por trás de cada opção, por grupo)}].
- **Firebase:** projeto próprio (`firebase-config.js`), login anónimo para os alunos e email/palavra-passe para o professor, autorizado à mão na consola em `professores/{uid}` = true. Regras em `database.rules.json` (colar na consola).
- **Dados:** `sessoes/{cod}` {prof, i, estado {fase, ronda, ch, ng, certa só ao revelar}, pergunta sem chave, hist}; `presentes/{cod}/{uid}`; `respostas/{cod}/{questão}_{ronda}/{uid}` = "B" (uma letra por grupo). Sem nomes: só o identificador anónimo do aparelho. «Terminar e apagar» apaga as três; as páginas dos alunos ainda abertas apagam também a sua conta anónima (as outras ficam em Authentication).
- **Fases:** espera → aberta → fechada (→ aberta, 2.ª votação → fechada) → revelada. Com a votação aberta só se vê o número de respostas. «Contar à mão» soma braços no ar (só no ecrã, não se grava).
- **Bibliotecas em `lib/`:** Firebase JS SDK 13.5.1 (Apache-2.0, o mesmo módulo do xadrez) e qrcode-generator 2.0.4 (MIT). KaTeX 0.16.9 pelo cdnjs.

## Testar (sem tocar no projeto verdadeiro)
Numa pasta temporária: `npm i firebase-tools playwright-core` (precisa de Java). Depois, nesta pasta, `firebase emulators:start --project demo-respostas --only auth,database`, e em `apps-matematica/` `python3 -m http.server 8767`. `testes/regras.sh` testa as regras; `testes/turma.mjs <conjunto.json> <pasta-das-fotos> 30` simula uma turma. `?emulador` só funciona em localhost.
