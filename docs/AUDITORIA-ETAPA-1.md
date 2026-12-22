# Auditoria automática — Etapa 1

## Escopo

Cadastro patrimonial, categorias, filtros e integração aditiva com a aplicação de chamados existente. A funcionalidade está publicada na `main` do Cloudflare pelo commit `73eacef` e a correção de rolagem/acessibilidade está publicada pelo commit `8b447e2`. A migração aditiva foi aplicada ao Supabase ativo pelo SQL Editor.

## Evidência executada

- Baseline antes das alterações: `npm run check` — TypeScript passou; 4 arquivos de teste passaram, 15 testes passaram.
- Após as alterações: `npm run check` — TypeScript passou; 5 arquivos de teste passaram, 22 testes passaram.
- `npm run build` — build Vite passou, com 1.610 módulos transformados.
- `npm audit fix` aplicou atualizações compatíveis no lockfile; depois, `npm audit` passou sem vulnerabilidades.
- Cobertura nova de domínio: autorização TIC, filtros combinados, busca por patrimônio/nome/série/local/tipo e validação de categoria e tipo.
- `git diff --check` — passou, sem erros de whitespace.
- Validação repetida sob Node `v22.24.0`, conforme `.node-version` e `engines`: `npm run check` — 5 arquivos e 22 testes passaram; `npm run build` — passou.
- `npm audit --omit=dev` — nenhuma vulnerabilidade nas dependências de produção.
- Pré-verificação no banco: tabelas `assets` e `asset_audit_events` não existiam; `departments.id` é `text`, `profiles.id` é `uuid`, e `current_user_role()` retorna `text` com `SECURITY DEFINER`. A migração foi corrigida para usar a chave departamental `text`.
- Teste transacional no Supabase: perfil TIC inseriu ativo e leu seu evento de auditoria; perfil não TIC não leu o ativo e recebeu bloqueio de RLS ao tentar inserir. A transação foi revertida.
- Teste transacional no Supabase: uma edição TIC gerou um evento `updated`; exclusão direta foi recusada. O teste foi revertido.
- Verificação pós-teste: ambas as tabelas permanecem vazias; RLS ativa nas duas, com três políticas em `assets` e uma em `asset_audit_events`.
- Verificação de publicação: a `main` remota aponta para `8b447e2`; o check Cloudflare Pages desse commit concluiu com sucesso. O bundle CSS servido no domínio de produção contém a regra que reexibe as barras de rolagem.
- Verificação da tela autenticada: cadastro e edição foram executados pela UI TIC contra o Supabase de produção; o registro permaneceu após recarregar a página.
- O SQL Editor confirmou dois eventos reais de auditoria para o registro fictício temporário `TESTE-ETAPA1-20261222`: `created` e `updated`. O registro foi criado a pedido para demonstração e permanece no inventário até o usuário concluir a visualização e solicitar a remoção.

## Alterações auditadas

- A navegação Patrimônio só é mostrada ao perfil TIC. A restauração de rota, navegação direta e renderização também bloqueiam os demais perfis.
- O banco também restringe leitura, inclusão e alteração de ativos ao perfil TIC via RLS.
- Ativos não são apagados pela aplicação; a situação `baixado` mantém o cadastro.
- Um trigger registra inclusão, alteração e exclusão no log de auditoria; o cliente autenticado tem somente leitura do log.
- A migração é aditiva e não renomeia nem remove campos existentes de chamados.
- `supabase-assets-rollback.sql` remove somente os objetos novos e interrompe se ativos ou eventos já tiverem sido registrados.
- As categorias iniciais são fixas no código e validadas também por constraint no banco.

## Limitações que impedem o aceite integral

- O Supabase Free não oferece backup agendado; não foi feito dump integral do banco. O rollback disponível é de código e da estrutura nova, não um snapshot completo dos dados atuais.
- O SQL Editor mostrou alerta destrutivo ao testar o rollback; a execução foi cancelada. A reversão está revisada e protegida por checagem de linhas, mas ainda não foi executada nem validada no banco.
- A CLI Supabase está instalada, mas não autenticada; o ambiente não dispõe de Docker nem `pg_dump`.
- A migração foi aplicada pelo SQL Editor e ainda não foi registrada no histórico oficial de migrations da CLI.
- A restrição de perfil não TIC foi validada por teste automatizado de rota e por teste de RLS transacional; não foi usada uma sessão visual de usuário não TIC.
- O rollback SQL não foi executado no banco ativo, pois a operação remove tabelas e funções. Seu comportamento está revisado, mas a execução real permanece sem evidência.
- Não foi criado um dump restaurável do banco de produção; portanto, não há backup de restauração comprovado.

## Decisão

**Etapa 1 passou na validação funcional do fluxo TIC.** Checks, build, inclusão, edição, persistência após reload, eventos de auditoria e testes de autorização passaram. O registro de demonstração permanece visível a pedido do usuário. A ausência de sessão visual não TIC, backup restaurável e histórico de migration sincronizado ficam registrados como pendências operacionais; qualquer nova alteração de schema em produção permanece bloqueada até revisão de backup e migração.
