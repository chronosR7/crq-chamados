# Auditoria automática — Etapa 1

## Escopo

Cadastro patrimonial, categorias, filtros e integração aditiva com a aplicação de chamados existente. A auditoria de código foi executada em branch local baseada no commit de produção Cloudflare `d685da02bf6008c6b8ae377632abdf9c12f71ad3`. A migração aditiva foi aplicada ao Supabase ativo pelo SQL Editor; a `main` do Cloudflare não foi publicada nem alterada.

## Evidência executada

- Baseline antes das alterações: `npm run check` — TypeScript passou; 4 arquivos de teste passaram, 15 testes passaram.
- Após as alterações: `npm run check` — TypeScript passou; 5 arquivos de teste passaram, 22 testes passaram.
- `npm run build` — build Vite passou, com 1.610 módulos transformados.
- `npm audit fix` aplicou atualizações compatíveis no lockfile; depois, `npm audit` passou sem vulnerabilidades.
- Cobertura nova de domínio: autorização TIC, filtros combinados, busca por patrimônio/nome/série/local/tipo e validação de categoria e tipo.
- `git diff --check` — passou, sem erros de whitespace.
- Observação de ambiente: os comandos passaram em Node 26.13.1; o projeto declara Node 22 (`>=22 <23`).
- Pré-verificação no banco: tabelas `assets` e `asset_audit_events` não existiam; `departments.id` é `text`, `profiles.id` é `uuid`, e `current_user_role()` retorna `text` com `SECURITY DEFINER`. A migração foi corrigida para usar a chave departamental `text`.
- Teste transacional no Supabase: perfil TIC inseriu ativo e leu seu evento de auditoria; perfil não TIC não leu o ativo e recebeu bloqueio de RLS ao tentar inserir. A transação foi revertida.
- Teste transacional no Supabase: uma edição TIC gerou um evento `updated`; exclusão direta foi recusada. O teste foi revertido.
- Verificação pós-teste: ambas as tabelas permanecem vazias; RLS ativa nas duas, com três políticas em `assets` e uma em `asset_audit_events`.

## Alterações auditadas

- A navegação Patrimônio só é mostrada ao perfil TIC. A restauração de rota, navegação direta e renderização também bloqueiam os demais perfis.
- O banco também restringe leitura, inclusão e alteração de ativos ao perfil TIC via RLS.
- Ativos não são apagados pela aplicação; a situação `baixado` mantém o cadastro.
- Um trigger registra inclusão, alteração e exclusão no log de auditoria; o cliente autenticado tem somente leitura do log.
- A migração é aditiva e não renomeia nem remove campos existentes de chamados.
- `supabase-assets-rollback.sql` remove somente os objetos novos e interrompe se ativos ou eventos já tiverem sido registrados.
- As categorias iniciais são fixas no código e validadas também por constraint no banco.

## Limitações que impedem o aceite final

- O Supabase Free não oferece backup agendado; não foi feito dump integral do banco. O rollback disponível é de código e da estrutura nova, não um snapshot completo dos dados atuais.
- O SQL Editor mostrou alerta destrutivo ao testar o rollback; a execução foi cancelada. A reversão está revisada e protegida por checagem de linhas, mas ainda não foi executada nem validada no banco.
- A CLI Supabase está instalada, mas não autenticada; o ambiente não dispõe de Docker nem `pg_dump`.
- A migração foi aplicada pelo SQL Editor e ainda não foi registrada no histórico oficial de migrations da CLI.
- A `main` do Cloudflare ainda não recebeu o frontend da Etapa 1. Portanto, o teste de interface com login real TIC e não TIC ainda não foi executado.
- O projeto declara Node 22; checks e build passaram em Node 26.13.1, mas devem ser repetidos sob a versão declarada.

## Decisão

**Etapa 1 continua em andamento.** Os checks de código e a autorização no banco passaram. O aceite final ainda depende de testar a interface com usuários TIC/não TIC, validar persistência e edição pelo frontend e decidir a estratégia de publicação no Cloudflare. A tela não está em produção.
