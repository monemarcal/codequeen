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
`Divergent or protected references`, busque as duas versões, integre os históricos em uma branch de trabalho,
revise o resultado e publique o merge. Para tags divergentes, confira os commits
e combine com os demais colaboradores qual referência preservar.

Para remover uma branch ou tag já sincronizada, exclua em um lado e aguarde
o evento `delete` terminar antes de reutilizar o nome. O hash do outro lado precisa
coincidir com o último confirmado em ambos. A main fica protegida. O registro
`refs/notes/codequeen-sync-v1` em tgoliveira11/codequeen é reservado ao workflow.
Se o evento falhar, confira a divergência e reexecute o job original de exclusão.
A varredura não deduz uma exclusão apenas porque uma referência conhecida sumiu.
Evite excluir mais de três tags em um único push.

Apague comentários e issues onde foram escritos. O robô apaga o comentário
vinculado após verificar a ausência do original na lista e na consulta direta.
Para issues excluídas, fecha a cópia e substitui título e corpo. O histórico
de edições e as respostas humanas podem continuar visíveis. Excluir somente
uma cópia do robô pode fazer com que seja recriada.

## Avisos entre repositórios

Notify CodeQueen peer reage a ações humanas em issues, PRs e comentários.
O aviso cria e remove uma tag temporária no outro repositório apontando para
a main dele. Reserve o prefixo de tags `codequeen-notify/` para esse uso.
A criação dispara CodeQueen sync. Eventos próximos podem compartilhar uma
reconciliação. A latência depende da fila do GitHub Actions.
Comentários de linha em forks externos dependem da varredura periódica.
A varredura periódica continua como recuperação para metadados.
