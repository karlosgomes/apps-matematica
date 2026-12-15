#!/bin/bash
# testa database.rules.json pela REST dos emuladores (ver ../LEIA-ME.md): [esperado]: obtido
NS=demo-respostas-default-rtdb; DB=http://127.0.0.1:9000; A="http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo"
tok() { curl -s -X POST -H 'Content-Type: application/json' -d '{"returnSecureToken":true}' "$A" | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['idToken'],d['localId'])"; }
read P UP < <(tok); read Q UQ < <(tok); read T1 U1 < <(tok); read T2 U2 < <(tok)
req() { curl -s -o /dev/null -w "%{http_code}" -X "$1" ${3:+-d "$3"} "$DB/$2.json?ns=$NS&auth=$4"; }
t() { local o; o=$(req "$3" "$4" "$5" "$6"); [ "$o" = "$2" ] && ok=$((ok+1)) || mau=$((mau+1)); echo "$([ "$o" = "$2" ] && echo ok || echo MAU) $1 [$2]: $o"; }
ok=0; mau=0; C=$((10000 + RANDOM)); 
for u in $UP $UQ; do curl -s -o /dev/null -X PUT -H "Authorization: Bearer owner" -d true "$DB/professores/$u.json?ns=$NS"; done
S="{\"prof\":\"$UP\",\"estado\":{\"fase\":\"aberta\",\"ch\":\"Q1_1\",\"ng\":1}}"
t "aluno autoriza-se como professor" 401 PUT professores/$U1 true $T1
t "aluno cria sessão" 401 PUT sessoes/$C "{\"prof\":\"$U1\"}" $T1
t "professor cria sessão" 200 PUT sessoes/$C "$S" $P
t "outro professor muda a sessão" 401 PUT sessoes/$C/estado/fase '"fechada"' $Q
t "aluno muda a sessão" 401 PUT sessoes/$C/estado/fase '"fechada"' $T1
t "aluno lê a sessão" 200 GET sessoes/$C "" $T1
t "aluno lista as sessões" 401 GET sessoes "" $T1
t "sem login lê a sessão" 401 GET sessoes/$C "" ""
t "aluno responde" 200 PUT respostas/$C/Q1_1/$U1 '"B"' $T1
t "aluno muda a resposta" 200 PUT respostas/$C/Q1_1/$U1 '"C"' $T1
t "aluno responde por outro" 401 PUT respostas/$C/Q1_1/$U2 '"B"' $T1
t "resposta inválida" 401 PUT respostas/$C/Q1_1/$U1 '"Z"' $T1
t "resposta comprida" 401 PUT respostas/$C/Q1_1/$U1 '"BB"' $T1
t "responde a questão não aberta" 401 PUT respostas/$C/Q5_1/$U1 '"D"' $T1
t "aluno lê a sua" 200 GET respostas/$C/Q1_1/$U1 "" $T1
t "aluno lê a de outro" 401 GET respostas/$C/Q1_1/$U1 "" $T2
t "aluno lê todas" 401 GET respostas/$C "" $T1
t "outro professor lê todas" 401 GET respostas/$C "" $Q
t "professor lê todas" 200 GET respostas/$C "" $P
t "presença própria" 200 PUT presentes/$C/$U1 true $T1
t "presença de outro" 401 PUT presentes/$C/$U2 true $T1
t "presença em sessão que não existe" 401 PUT presentes/99999/$U1 true $T1
t "professor guarda as questões" 200 PUT conjuntos/$UP/atual '{"a":1}' $P
t "aluno lê a chave" 401 GET conjuntos/$UP "" $T1
t "outro professor lê a chave" 401 GET conjuntos/$UP "" $Q
t "fecha" 200 PUT sessoes/$C/estado/fase '"fechada"' $P
t "responder depois de fechar" 401 PUT respostas/$C/Q1_1/$U2 '"B"' $T2
t "aluno apaga as respostas" 401 DELETE respostas/$C "" $T1
R=$(curl -s -o /dev/null -w "%{http_code}" -X PATCH -d "{\"sessoes/$C\":null,\"respostas/$C\":null,\"presentes/$C\":null}" "$DB/.json?ns=$NS&auth=$P"); echo "professor apaga tudo [200]: $R"; [ "$R" = 200 ] && ok=$((ok+1)) || mau=$((mau+1))
echo "$ok como esperado, $mau diferentes"
