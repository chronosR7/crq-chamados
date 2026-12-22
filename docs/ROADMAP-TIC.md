# Roadmap da Central Integrada de Gestão de TIC

## Regras do projeto

- Preservar integralmente os fluxos existentes de chamados.
- Desenvolver em branch isolada. O Supabase de produção só recebe a etapa após backup restaurável, revisão da migração e autorização validada por teste.
- Usar ferramentas gratuitas e preferir componentes open source.
- Entregar uma etapa de cada vez. A etapa seguinte só começa após os critérios de aceite e a auditoria da etapa atual passarem.
- Manter implementações pequenas, modulares, sem lógica duplicada e sem introduzir serviços antes de serem necessários.
- Registrar toda ação administrativa futura com solicitante, aprovador, ativo-alvo, pacote/configuração, resultado e horário.

## Etapas fixadas

1. **Cadastro Patrimonial, Categorias e Filtros** — cadastro e busca de ativos com identidade patrimonial própria, sem remover os identificadores legados dos chamados.
2. **Inventário Automático via OCS** — sincronização de dados técnicos e associação auditável entre equipamento descoberto e ativo patrimonial.
3. **Instalação de Software em Massa via OCS** — catálogo controlado, implantação em grupos e estado individual por computador.
4. **Suporte Remoto via MeshCentral** — acesso a partir do ativo/chamado com permissões e registro da sessão.
5. **Entrega Quase Imediata de Tarefas com Agente Próprio** — somente se o intervalo do OCS não atender; agente leve, autenticado e com escopo limitado.

## Critérios gerais para fechar cada etapa

- Fluxos existentes de chamados continuam preservados.
- Critérios funcionais da etapa passam na homologação isolada.
- Migração, rollback e permissões são revisados; qualquer execução em produção exige backup restaurável e validação prévia.
- Auditoria automática registra os checks executados, os resultados e as limitações restantes.
- Falhas conhecidas ficam corrigidas ou impedem formalmente o aceite da etapa; não declarar etapa "sem bugs" sem evidência suficiente.

## Estado inicial

- Etapa atual: **1 — Cadastro Patrimonial, Categorias e Filtros** (código em branch local e schema/RLS aplicado; teste de interface e publicação ainda pendentes; não aprovada para fechamento).
- Base usada: commit de produção Cloudflare `d685da02bf6008c6b8ae377632abdf9c12f71ad3`, confirmado na branch pública `main`.
- Branch local de trabalho: `feature/etapa-1-patrimonio-tic`.
- O projeto declara Node 22; o ambiente disponível neste momento é Node 26.13.1.
- Supabase CLI está instalada, mas não autenticada; Docker e `pg_dump` não estão disponíveis.
- Migração da Etapa 1 aplicada ao Supabase ativo pelo SQL Editor depois de confirmar que as tabelas ainda não existiam. A checagem pós-aplicação encontrou as duas tabelas, RLS ativa, quatro políticas e zero linhas de ativos/eventos.
- O plano Free não oferece backups agendados. O rollback de código está salvo no commit original do Cloudflare e `supabase-assets-rollback.sql` impede remoção se já existirem ativos ou eventos.
- A migração foi aplicada no SQL Editor; o histórico de migrations da CLI ainda não foi sincronizado. O rollback foi revisado, mas não executado porque a interface apresentou o aviso de operação destrutiva.
- A aplicação frontend permanece somente na branch local; a `main` do Cloudflare não foi alterada.
- Implementados no frontend: tipos e categorias de ativos, filtros, formulário de cadastro/edição TIC e adaptador de persistência Supabase.
- Adicionada migração aditiva `supabase-assets.sql` com RLS TIC e trilha de auditoria de alterações por trigger.
- A tela só aparece no menu TIC; navegação direta e estado restaurado de outros perfis são redirecionados ao painel. RLS permanece como controle final de dados.
- O teste transacional no banco confirmou inserção e auditoria para TIC e bloqueio de leitura/inclusão para perfil não TIC; todas as linhas do teste foram revertidas.
- Auditoria de TypeScript, testes unitários e build: ver `AUDITORIA-ETAPA-1.md`.
