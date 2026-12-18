#!/bin/bash
# quando a fila B terminar, tira da fila A as cenas que ela ainda não começou e as roda numa fila nova
cd "$(dirname "$0")"
until grep -qE "(ok|FALHOU) pergunta" logs_B.txt; do sleep 20; done
pkill -f "fila.sh gancho calma avioes aeroportos minutos apresenta"
rest=""
for c in aeroportos minutos apresenta; do grep -q "inicio $c" logs_A.txt || rest="$rest $c"; done
echo "restantes da fila A:$rest"
[ -n "$rest" ] && ./fila.sh $rest > logs_D.txt 2>&1
# espera todos os renders terminarem
while pgrep -f "render.cjs" > /dev/null; do sleep 15; done
echo "TUDO PRONTO"; cat logs_*.txt
