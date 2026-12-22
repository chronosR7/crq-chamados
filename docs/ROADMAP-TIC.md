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

## Estado atual

- Etapa atual: **2 — Inventário Automático via OCS**. A Etapa 1 passou na validação funcional do perfil TIC; evidências e pendências operacionais: `AUDITORIA-ETAPA-1.md`.
- `main` publicada no Cloudflare Pages: commit `8b447e2` (corrige visibilidade das barras e rolagem por teclado; a funcionalidade de patrimônio entrou no commit `73eacef`).
- Branch local de trabalho: `feature/etapa-1-patrimonio-tic`.
- Node `v22.24.0`: TypeScript/check passou com 5 arquivos e 22 testes; build passou.
- Migração de ativos aplicada ao Supabase ativo pelo SQL Editor; RLS bloqueia não TIC. A validação transacional e a validação pela UI (create/update/reload) passaram; o registro fictício `TESTE-ETAPA1-20261222` permanece temporariamente para demonstração, com eventos `created` e `updated` na trilha.
- Backup restaurável não foi comprovado, rollback não foi executado e migration history da CLI não está sincronizado. Estas pendências são bloqueios para novas migrações no Supabase de produção, não para desenvolvimento isolado da Etapa 2.
- O usuário informou que OCS já está rodando. A integração não deve ser chamada diretamente pelo frontend: a API REST OCS é GET-only e sua autenticação é configurada no Apache; o sincronizador deve ficar on-premise e enviar somente um escopo validado ao backend. Confirmar versão, sistema operacional e habilitação da API antes de conectar.
