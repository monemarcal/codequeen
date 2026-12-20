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
