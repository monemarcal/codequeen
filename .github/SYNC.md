# Sincronização do CodeQueen

Os repositórios `tgoliveira11/codequeen` e `monemarcal/codequeen` compartilham o histórico Git.
Trabalhe em qualquer um deles. Antes de editar, atualize sua branch e confira se o último
push chegou ao outro repositório em **Actions → CodeQueen sync**.

O workflow compara branches e tags a cada push em uma referência com o workflow.
A verificação agendada a cada 15 minutos também cobre branches antigas e pode atrasar.
Para antecipar a verificação, use **Run workflow** na main.
Alterações em issues e comentários são buscadas pelo repositório que recebe a cópia.
Edite o registro original. Um PR humano aberto entre branches do mesmo repositório
gera um PR nativo na próxima execução do outro lado, quando as duas branches coincidem.
A origem controla título, descrição, base e fechamento. Integre uma única vez, na origem.
Aprovações e verificações são locais. O robô não aprova nem executa merges.
PRs de forks externos usam issues vinculadas. PRs encerrados antes da primeira
sincronização não são recriados. Registros históricos permanecem como estavam.

## Conflitos e exclusões

A sincronização avança branches sem sobrescrever commits divergentes. Se o job indicar
`Conflict`, busque as duas versões, integre os históricos em uma branch de trabalho,
revise o resultado e publique o merge. Para tags divergentes, confira os commits
e combine com os demais colaboradores qual referência preservar.

A ausência de uma referência em um dos lados é tratada como criação no outro.
Para remover uma branch ou tag definitivamente, pause a sincronização nos dois lados,
aguarde os jobs ativos terminarem, remova a referência em ambos e reative o workflow.

## Avisos entre repositórios

Notify CodeQueen peer reage a ações humanas em issues, PRs e comentários.
O aviso cria e remove uma tag temporária no outro repositório apontando para
a main dele. Reserve o prefixo de tags `codequeen-notify/` para esse uso.
A criação dispara CodeQueen sync. Eventos próximos podem compartilhar uma
reconciliação. A latência depende da fila do GitHub Actions.
Comentários de linha em forks externos dependem da varredura periódica.
Exclusões não são propagadas. O timer continua como recuperação.
