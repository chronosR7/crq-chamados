# Etapa 2 — Inventário Automático via OCS

## Decisão inicial

- OCS REST é a origem do inventário técnico; patrimônio continua sendo o cadastro oficial do Conselho.
- O sincronizador roda dentro da rede institucional, perto do OCS. O frontend nunca recebe usuário/senha do Apache nem credencial administrativa do Supabase.
- O sincronizador lê computadores em páginas (`/ocsapi/v1/computers?start=...&limit=...`) e pode consultar IDs atualizados desde um timestamp (`/ocsapi/v1/computers/lastupdate/:timestamp`).
- O primeiro sincronismo importa computadores encontrados como **não vinculados**. A associação ao patrimônio é manual pela TIC; ligação automática só poderá usar identificadores exatos e únicos, principalmente número de série. Nome do computador isolado não identifica patrimônio com segurança.
- A entrega usa conexão de saída HTTPS para um endpoint limitado de sincronização. O endpoint valida esquema, tamanho de lote, token de serviço e idempotência antes de gravar dados. Os segredos ficam no host local e nos secrets do backend, fora do Git e do browser.
- Dados automáticos ficam em estrutura separada do cadastro patrimonial; atualizações de RAM, discos, sistema e software não sobrescrevem número de patrimônio, departamento ou responsável.

## Aceite proposto

1. Consultar um OCS real com conta REST de somente leitura e sem expor credenciais.
2. Sincronizar em lotes, com repetição segura e checkpoint só após gravação confirmada.
3. Exibir computadores encontrados, horário da última coleta e estado de sincronização.
4. Vincular/desvincular manualmente um computador OCS a um ativo existente, com trilha de auditoria.
5. Não criar patrimônio automaticamente, não enviar comando remoto nesta etapa e não alterar chamados.
6. Demonstrar bloqueio para perfis não TIC e testar indisponibilidade, resposta inválida e repetição do mesmo lote.

## Informações do ambiente ainda necessárias

- Versão do OCS e sistema operacional do servidor.
- Confirmação de que `/ocsapi/v1` está habilitado e acessível somente dentro da rede/VPN.
- Onde o sincronizador poderá rodar (no servidor OCS ou em outro host on-premise) e se esse host tem saída HTTPS para o Supabase.
- Tamanho aproximado do inventário e intervalo desejado de atualização.

Não enviar usuário, senha, token nem chave pelo chat. A documentação oficial descreve o endpoint paginado e o endpoint de atualização incremental em [GET Routes](https://wiki.ocsinventory-ng.org/11.Rest-API/GET-Routes/) e a autenticação Apache/IP em [Authentification](https://wiki.ocsinventory-ng.org/11.Rest-API/Authentification/).
