# Sincronização do CodeQueen

Os repositórios `tgoliveira11/codequeen` e `monemarcal/codequeen` compartilham o histórico Git.
Trabalhe em qualquer um deles. Antes de editar, atualize sua branch e confira se o último
push chegou ao outro repositório em **Actions → CodeQueen sync**.

O workflow compara branches e tags a cada push em uma referência com o workflow.
A verificação agendada a cada 15 minutos também cobre branches antigas e pode atrasar.
Para antecipar a verificação, use **Run workflow** na main.
Alterações em issues e comentários são buscadas pelo repositório que recebe a cópia.
Edite o registro original. PRs são representados por issues vinculadas e devem ser
revisados e integrados no repositório de origem.

## Conflitos e exclusões

A sincronização avança branches sem sobrescrever commits divergentes. Se o job indicar
`Conflict`, busque as duas versões, integre os históricos em uma branch de trabalho,
revise o resultado e publique o merge. Para tags divergentes, confira os commits
e combine com os demais colaboradores qual referência preservar.

A ausência de uma referência em um dos lados é tratada como criação no outro.
Para remover uma branch ou tag definitivamente, pause a sincronização nos dois lados,
aguarde os jobs ativos terminarem, remova a referência em ambos e reative o workflow.
