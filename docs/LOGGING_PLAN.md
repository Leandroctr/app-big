# LOGGING_PLAN.md

# Plano de Logs e Auditoria

**Projeto:** app-big-pwa  
**Objetivo:** criar rastreabilidade sem colocar produção em risco.

---

## 1. Princípios

- Logs devem ajudar a diagnosticar problemas reais.
- Não devem vazar secrets.
- Não devem registrar senhas.
- Não devem registrar chaves completas.
- Não devem quebrar o fluxo se falharem.
- Logs críticos devem ir para tabela no banco.
- Logs simples podem começar com `console.warn/error`.

---

## 2. Logs Prioritários

## 2.1 Settings

Locais:

- `lib/app-settings.server.ts`
- `app/api/settings/route.ts`
- `app/api/admin/settings/route.ts`

Registrar:

- source: database ou env somente quando houver fallback/erro;
- tenant quando necessario para identificar o deployment;
- nome e codigo sanitizado do erro;
- tempo de resposta;
- fallback usado ou não.

Não registrar em produção: `publicUrl`, URL do Supabase, App ID, payload de
settings ou mensagem/stack bruta do provider.

Objetivo:

- detectar quando o app está usando fallback sem perceber.

---

## 2.2 Admin Settings

Toda alteração no painel deve gerar auditoria.

Tabela sugerida:

```sql
admin_audit_logs
```

Campos:

- `id`
- `admin_email`
- `action`
- `entity`
- `entity_id`
- `before_json`
- `after_json`
- `ip_address`
- `user_agent`
- `created_at`

Eventos:

- settings_updated;
- logo_updated;
- favicon_updated;
- icon192_updated;
- icon512_updated;
- splash_updated;
- splash_html_updated;
- push_settings_updated.

---

## 2.3 Uploads

Local:

- `app/api/admin/upload/route.ts`

O log operacional atual registra somente o evento `admin_upload_error`, a etapa
(`storage_upload` ou `process_file`) e nome/código sanitizado do erro. Nome
original, path, URL pública, payload, IP e user agent não vão para o console.
Uma auditoria persistente mais ampla pertence ao lote futuro M-7 e deve definir
retenção e governança antes de registrar metadados adicionais.

Tabela sugerida:

```sql
asset_upload_logs
```

---

## 2.4 Push

Locais:

- `app/api/push/subscribe/route.ts`
- `app/api/push/send/route.ts`
- `components/onesignal-initializer.tsx`

Registrar subscribe:

- permission_status;
- device_type;
- erro de upsert.

`onesignal_id`, user agent e payload de inscrição não devem aparecer no console.

O histórico operacional mantém título, mensagem e destino da campanha nas colunas existentes. O log de envio e o campo de erro recebem apenas indicadores técnicos sanitizados, conforme 6.3 e 8.2.

---

## 2.5 Service Worker

Local:

- `components/service-worker-register.tsx`

Hoje há `.catch(() => {})`.

Trocar por:

- `console.warn`;
- futuramente salvar em `error_logs`.

Registrar:

- sucesso no registro;
- falha no registro;
- escopo;
- ambiente;
- suporte a service worker.

---

## 2.6 Modal de Instalação PWA

Quando for criado, registrar eventos:

- modal_shown;
- modal_dismissed;
- install_clicked;
- install_prompt_available;
- install_prompt_unavailable;
- app_installed;
- ios_instructions_shown;
- standalone_detected.

Tabela futura:

```sql
pwa_install_events
```

Campos:

- `id`
- `event_type`
- `device_type`
- `os`
- `browser`
- `display_mode`
- `user_agent`
- `created_at`

---

## 2.7 Erros Técnicos

Tabela sugerida:

```sql
error_logs
```

Campos:

- `id`
- `source`
- `route`
- `error_name`
- `error_code`
- `metadata_json`
- `created_at`

Usos:

- falha Supabase;
- falha OneSignal;
- falha upload;
- falha settings;
- falha SW;
- falha parse response.

---

## 3. O Que Não Logar

Não registrar:

- senha admin;
- `SUPABASE_SERVICE_ROLE_KEY`;
- `ONESIGNAL_REST_API_KEY`;
- cookies completos;
- tokens;
- payloads sensíveis;
- dados pessoais desnecessários.

---

## 4. Manutenção da Documentação de Logs

Sempre que um novo ponto de log for criado ou alterado, este documento deve ser atualizado com as seguintes informações:

| Campo                         | Descrição                                                         |
|-------------------------------|-------------------------------------------------------------------|
| **Arquivo alterado**          | Caminho completo do arquivo onde o log foi inserido               |
| **Evento logado**             | Nome ou descrição do evento (`settings_fallback`, `sw_error`, etc.) |
| **Nível do log**              | `info`, `warn` ou `error`                                         |
| **Dados registrados**         | Campos e valores que aparecem no log                              |
| **Dados que NÃO devem ser registrados** | Keys, tokens, senhas, dados pessoais desnecessários  |
| **Motivo do log**             | Por que esse ponto precisa de rastreabilidade                     |

Essa atualização faz parte da entrega — nenhum log novo deve ir para produção sem estar registrado aqui.

---

## 5. Estratégia de Implementação

Fase 1:

- logs via console;
- sem alterar banco;
- sem alterar fluxo.

Fase 2:

- criar tabela `error_logs`;
- persistir erros de servidor no banco.

Fase 3:

- criar `admin_audit_logs`;
- auditar alterações de settings.

Fase 4:

- criar dashboard de diagnóstico no admin.

---

## 6. Logs Implementados — Fase 1

**Data:** 2026-06-29  
**Módulo:** `lib/logger/` (types.ts, server.ts, client.ts, index.ts)  
**Prefixos:** `[server-log]` para servidor · `[client-log]` para cliente  

### 6.1 lib/app-settings.server.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `settings_fetch_not_found` | warn | `tenantDomain`, `source: "env"`, `durationMs` | — | Alertar quando tenant_domain não tem registro |
| `settings_fetch_error` | error | `tenantDomain`, `source: "env"`, `durationMs`, `errorName`, `errorCode` quando seguro | mensagem/stack completa, URLs, chaves Supabase | Diagnosticar falhas na query ao banco |
| `settings_fetch_skip` | warn | `tenantDomain`, `reason: "supabase_not_configured"`, `source: "env"` | service role key | Alertar quando Supabase não está configurado |

### 6.2 app/api/settings/route.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `api_settings_error` | error | `tenantDomain`, `source: "env"`, `durationMs`, `errorName`, `errorCode` quando seguro | mensagem/stack completa, URLs, chaves Supabase | Diagnosticar falhas na rota pública de settings |
| `api_settings_fallback` | warn | `tenantDomain`, `reason: "supabase_not_configured"`, `source: "env"` | — | Alertar quando rota cai em fallback sem Supabase |

### 6.3 app/api/push/send/route.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `push_send_started` | info | contexto e quantidade selecionada | IDs, conteúdo e destino | Reserva concluída |
| `push_send_onesignal_response` | info ou warn | contexto, `recipientCount`, `httpStatus`, `durationMs`, `timedOut`, `reason`, `providerErrorCategory`, `hasNotificationId` quando aplicáveis | IDs, payload, headers, resposta bruta | Distinguir aceite, ressalvas, recusa e incerteza |
| `push_send_error` | warn | contexto e motivo fixo | mensagens de exceção, credenciais, IDs | Bloqueio local ou falha de persistência |

O contexto contém `targetType`, `appIdMatches`, `tenantMatches` e, quando há chave, `keyFingerprint` com os oito primeiros dígitos hexadecimais de SHA-256, como no leitor. Para erros HTTP, o classificador considera o status e até 2048 bytes da resposta. As categorias `credential`, `authorization`, `permission`, `ip_restriction`, `rate_limit`, `provider_unavailable` e `request_rejected` são indicações, sem registro do texto analisado. A ausência de elegíveis gera `no_recipients`. JSON inválido, resposta incompatível, ID inválido, timeout e transporte têm motivos separados. Não inferir entrega de um HTTP 200.

### 6.4 components/service-worker-register.tsx

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `sw_register_error` | error | `swPath: "/sw.js"`, `errorName`, `errorMessage` | stack completa | Substituir `.catch(() => {})` silencioso por log rastreável |

### Módulo lib/logger/

| Arquivo | Responsabilidade |
|---|---|
| `types.ts` | Tipos: `LogLevel`, `LogMetadata`, `LogEntry` |
| `server.ts` | `logServerInfo`, `logServerWarn`, `logServerError` — com `import "server-only"` |
| `client.ts` | `logClientInfo`, `logClientWarn`, `logClientError` — para uso em componentes client |
| `index.ts` | Re-exporta tipos + helpers server (barreira server-only preservada) |

**Invariantes do módulo:**
- Nenhum helper lança exceção — todos envolvidos em `try/catch`
- Erros logam apenas `errorName` e um `errorCode` allowlisted quando disponível;
  mensagem, objeto e stack brutos são descartados
- `oneSignalAppId` é mascarado: `appId.slice(0, 8) + "..."`
- `ONESIGNAL_REST_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` nunca aparecem nos logs

---

## 7. Logs de segurança CETEC P1 — 2026-08-31

Os eventos abaixo foram adicionados para diagnosticar bloqueios distribuídos sem
persistir ou registrar identificadores em texto claro.

### 7.1 lib/rate-limit.server.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `rate_limit_consume_error` | error | `scope`, `errorName`, `errorMessage` | IP, e-mail, hash HMAC, senha, service role key | Detectar indisponibilidade/erro da RPC de consumo |
| `rate_limit_reset_error` | error | `scope`, `errorName`, `errorMessage` | IP, e-mail, hash HMAC, senha, service role key | Detectar falha ao limpar o bucket de uma conta autenticada |

### 7.2 app/admin/login/page.tsx

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `admin_login_rate_limit_unavailable` | warn | `tenantDomain` | e-mail, IP, senha, hash HMAC | Sinalizar login bloqueado por falha da proteção |
| `admin_login_rate_limited` | warn | `tenantDomain`, `scope`, `retryAfterSeconds` | e-mail, IP, senha, hash HMAC | Diagnosticar excesso sem expor o identificador |
| `admin_login_supabase_auth_ok` | info | `tenantDomain` | e-mail, senha, tokens | Registrar sucesso no fluxo Supabase sem PII |
| `admin_login_authorization_denied` | warn | `tenantDomain` | e-mail, senha, tokens, role, identificador | Registrar identidade Auth valida sem role/acesso ao tenant, sem revelar qual regra falhou |
| `admin_login_supabase_auth_error` | warn | `errorName` | mensagem/stack bruta, e-mail, senha, tokens | Diagnosticar indisponibilidade do Auth sem registrar credenciais |

### 7.3 app/api/admin/logout/route.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `admin_logout_remote_error` | warn | `errorName` | mensagem/stack bruta, cookies, access token, refresh token, e-mail | Registrar falha de revogação remota antes da limpeza local de fallback |

### 7.4 app/api/push/subscribe/route.ts

| Evento | Nível | Dados registrados | Dados NÃO registrados | Motivo |
|---|---|---|---|---|
| `push_subscribe_rate_limit_unavailable` | warn | `tenantDomain` | IP, `onesignal_id`, hash HMAC, service role key | Sinalizar bloqueio seguro por indisponibilidade |
| `push_subscribe_rate_limited` | warn | `tenantDomain`, `scope`, `retryAfterSeconds` | IP, `onesignal_id`, hash HMAC, service role key | Diagnosticar flood por tenant sem expor visitante |

Os buckets no banco guardam apenas `scope`, HMAC-SHA256, contagem e timestamps de
janela/expiração. Nenhum log novo contém token, connection string, senha, e-mail,
IP ou `onesignal_id`.

---

## 8. Hardening CETEC B-2/B-3/B-4 — 2026-09-01

### 8.1 Produção

- `components/onesignal-initializer.tsx`: os diagnósticos do SDK existem somente
  quando `NODE_ENV !== "production"`. Mesmo em development, registram apenas
  booleans/estado agregado; Subscription ID, evento bruto, App ID, mensagem e
  stack não são emitidos.
- `app/page.tsx`: removidos logs de render, redirect, URL da splash, tamanho do
  HTML e erro bruto no console do visitante.
- `lib/app-settings.server.ts` e `app/api/settings/route.ts`: removidos eventos
  informativos por request que incluíam app name/public URL. Permanecem apenas
  fallback/not-found/erro mínimos.
- `app/api/admin/upload/route.ts`: erro bruto do Storage/Sharp foi substituído
  por `admin_upload_error`, com `step`, `errorName` e `errorCode` sanitizado.
- `lib/logger/server.ts` e `lib/logger/client.ts`: objetos, mensagens e stacks
  recebidos não são serializados; somente identificadores curtos no conjunto
  `[a-zA-Z0-9._:-]` são aceitos.

### 8.2 Persistência de falha OneSignal

Na A4.9, `push_campaigns.error_message` contém somente um objeto JSON curto com provedor constante, status HTTP quando disponível, motivo fixo e categoria opcional. O aceite sem ressalvas limpa o campo. Exemplo sintético:

```json
{"provider":"onesignal","status":403,"reason":"http_error","category":"authorization"}
```

Não copiar mensagens, códigos livres, IDs, URL, dados de inscritos ou conteúdo do provedor. O histórico anterior permanece sem regravação. Resultados indeterminados ficam em `created`, com auditoria parcial e sem afirmar recusa ou entrega.

M-7/`admin_audit_log` continua fora deste lote e não é declarado resolvido.

---

## 9. M-7 implementado no BigPix — 2026-09-15

O contrato anterior de seção 2 era uma proposta histórica. O contrato canônico
agora é `public.admin_audit_logs`, detalhado em
`docs/ADMIN_AUDIT_TRAIL.md`: todo `attempt` é persistido antes da mutação e
o resultado é outro insert com o mesmo `correlation_id`.

Settings, upload, push, criação/vínculo/alteração de admin e grants de tenant
estão instrumentados. O evento operacional `admin_audit_write_error` registra
somente fase, action, outcome quando aplicável, correlation id e identificadores
sanitizados do erro. Nunca registra payload, mensagem bruta, stack, senha, token,
cookie, TOTP, key, arquivo, recipient ou resposta integral de provedor.

IP e user-agent não fazem parte do M-7 inicial. Login, logout, MFA e password
reset continuam fora da auditoria de mutações administrativas. A implementação
permanece restrita ao BigPix até autorização explícita de propagação.


## Diagnóstico server-side dos agregados OneSignal

No projeto BigPix, filtre os Runtime Logs do deployment Production por `admin_onesignal_metrics_scope` e `admin_onesignal_metrics_read` após abrir a rota administrativa autenticada. O primeiro evento registra a recusa antes da consulta, com estado efetivo da flag, presença da chave e resultados das verificações de origem, tenant e App ID. O segundo registra o tipo de endpoint, status HTTP quando disponível, duração em milissegundos, timeout e motivo fixo. Para o estoque, procure `endpoint: "app"`. A categoria `response_active_count_missing_or_invalid` indica que o estoque está indisponível e a resposta do app ainda pode servir à validação de campanhas.

Os eventos de leitura são emitidos por consulta ao provedor, respeitando os caches existentes. Um acesso servido pelo cache pode não gerar evento novo. As categorias distinguem falha de transporte, timeout, HTTP, JSON e incompatibilidades de identidade, origem, canais, plataformas ou contagem. Os logs excluem valores de credenciais, cabeçalhos, URLs, IDs de aplicativos, mensagens e inscritos, corpos, métricas de audiência e dados pessoais.

Somente em `admin_onesignal_metrics_read` com `endpoint: "app"` e motivo `response_push_platforms_missing_or_invalid` ou `response_push_platform_element_invalid`, o leitor registra a composição de `channels.push.platforms`.

| Campo | Interpretação |
| --- | --- |
| `platformsIsArray` | Distingue um array vazio de um campo ausente ou de outro tipo. Fora de um array, as contagens são zero. |
| `platformCount`, `platformStringCount`, `incompatiblePlatformCount` | Total de elementos, strings e elementos de outros tipos, respectivamente. |
| `platformIdentifiers` | Nomes técnicos distintos, ordenados e limitados à lista fixa `diagnosticPlatforms` do leitor. A comparação é literal. |
| `hasLiteralWeb`, `hasMobilePlatform` | Presença de `web` e de algum nome da lista `mobilePlatforms`, respectivamente. |
| `unknownPlatformCount` | Ocorrências de strings fora da lista, incluindo repetições. O conteúdo dessas strings e dos elementos incompatíveis não é registrado. |

A lista de nomes serve apenas ao diagnóstico. Um array ausente, inválido ou vazio gera `response_push_platforms_missing_or_invalid`. Um elemento de outro tipo ou uma string vazia após remover espaços gera `response_push_platform_element_invalid`. Strings novas e combinações de plataformas Web e móveis são aceitas para o total de Push da marca. O endpoint `message`, as leituras aceitas e as demais recusas não recebem estes campos.

O campo `keyFingerprint` usa os primeiros oito caracteres hexadecimais do SHA-256 da chave. Em `http_error`, a leitura de até 2 KB do corpo produz apenas `providerErrorCategory` com um dos valores `invalid_key`, `app_permission` ou `other`. O motivo `response_contract_error` indica uma exceção durante a interpretação dos campos após decodificar o JSON.

## Diagnóstico server-side dos relatórios GA4

`admin_ga4_report_scope` é emitido em nível info quando o leitor recusa a configuração. Os campos `configPresent`, `tenantMatches`, `hostValid`, `propertyValid`, `streamValid` e `credentialValid` são booleanos. `configPresent` indica que todas as variáveis obrigatórias estão preenchidas. `hostValid` cobre a origem HTTPS do PWA e o formato do hostname da landing. `credentialValid` indica que os campos da conta de serviço passaram pela validação local e fica falso se a assinatura falhar. Os motivos fixos são `config_missing`, `tenant_mismatch`, `host_invalid`, `property_invalid`, `stream_invalid`, `credential_invalid`, `attribution_invalid`, `time_zone_invalid` e `credential_signing_error`.

`admin_ga4_report_read` é emitido uma vez por chamada a `token`, `batchRunReports` ou `runReport`. Inclui `endpoint`, `httpStatus` (nulo quando nenhuma resposta HTTP chegou), `durationMs`, `timedOut` e `reason`. Consultas atendidas pelo cache não geram eventos de leitura.

| Motivo | Quando aparece |
| --- | --- |
| `available` | Resposta aceita pelo leitor, incluindo zeros válidos. Nível info. |
| `token_http_error`, `report_http_error` | O endpoint OAuth ou de relatórios devolveu status HTTP sem sucesso. |
| `timeout`, `transport_error` | O prazo compartilhado foi atingido ou houve falha de transporte. |
| `response_json_error` | O corpo de uma resposta HTTP bem-sucedida não pôde ser lido como JSON. |
| `response_contract_mismatch` | O token ou o relatório não atende ao contrato esperado, inclusive quando a taxa opcional tem um total divergente. |
| `sampling_or_empty` | Há amostragem, limiar, perda declarada, sinalização de ausência de dados ou falta de linha no resumo ou na taxa opcional. |

Os motivos de leitura diferentes de `available` usam nível warn. Em um lote parcialmente aproveitável, `response_contract_mismatch` tem precedência sobre `sampling_or_empty`. Os recortes válidos continuam disponíveis. Os eventos registram apenas os campos listados. JSON da conta de serviço, chave privada, token, IDs, URLs, corpos, contagens e dados pessoais ficam fora dos logs.

### A4.9.1 — Recusas antes do despacho

`push_send_error` usa `origin_denied` para origem ou ambiente recusado, `collective_blocked` para bloqueio preventivo e `dispatch_deadline` para orçamento esgotado antes da chamada. Os dois primeiros incluem somente destino e motivo. Não registrar o Origin recebido. O último pode ocorrer após `push_send_started`, que indica preparação e não comprova contato com o provedor.

### A5.4.2 — Reserva por aplicativo

A preparação da confirmação não envia mensagem. Na tentativa coletiva, conflito confirmado registra falha, reserva sem confirmação registra auditoria parcial e impede despacho. A liberação sem confirmação registra `push_send_error` com motivo fixo `release_unconfirmed`. A auditoria terminal anterior documenta o resultado da campanha e não garante a liberação. Nunca registrar prova HMAC, chave de assinatura, audiência, entrada das RPCs ou corpo do provedor.
