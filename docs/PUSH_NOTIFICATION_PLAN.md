# PUSH_NOTIFICATION_PLAN.md

A5 encerrada. O BigPix homologou o envio coletivo real na A5.9.3. Somente o painel canônico do BigPix em Production, com MFA e autorização específica de Leandro para cada disparo, pode ser usado para teste individual ou coletivo. Preview segue bloqueado e as outras 11 marcas aguardam a replicação. Consulte o [checkpoint e o procedimento operacional](../HANDOFF_V24.md).

# Plano e histórico de diagnóstico — Push Notification (OneSignal)

**Projeto:** app-big-pwa
**Escopo:** app-big / BigPix (`pwa.app-bigpix.com`), origem das correções. Replicação concluída nos outros 5 tenants em 2026-07-07 (ver seção "Replicação" abaixo).

---

## 1. Resumo do incidente (2026-07-06/07)

Um push de teste disparado pelo painel admin (`/admin`, botão "Enviar teste") era aceito e confirmado como entregue pela OneSignal (`Sent`/`Delivered`), mas a notificação **não aparecia** no dispositivo Android de teste. A investigação passou por três causas reais, na ordem em que foram encontradas e corrigidas:

1. `ONESIGNAL_REST_API_KEY` inválida em produção (corrigida manualmente pelo usuário no painel da Vercel — fora do código, não documentada aqui como código).
2. Corrida entre a inicialização/sincronização do OneSignal e o redirect automático do launcher (`app/page.tsx`) — **corrigida no código**, commit `928f117`.
3. Ausência de `target_channel: "push"` no payload da API unificada da OneSignal (`api.onesignal.com`) — **corrigida no código**, commit `1825f43`.

Depois das três correções, a OneSignal seguia confirmando `Sent: 1` / `Delivered: 1` para os testes, mas a notificação continuava não aparecendo no Android. A causa final não estava em nenhum dos sistemas nossos ou da OneSignal.

---

## 2. Sintomas observados

- `push_campaigns.status = "sent"`, sem `error_message`, com `onesignal_notification_id` real preenchido.
- Painel da OneSignal (mensagem individual): `Sent: 1`, `Delivered: 1`, `Failed: 0`.
- A **Welcome Notification** automática da própria OneSignal (disparada ao detectar um novo opt-in) **chegava normalmente** no mesmo aparelho Android — descartando bloqueio geral de permissão, canal ou Service Worker quebrado.
- Os pushes disparados pelo nosso endpoint (`/api/push/send`), especificamente, não apareciam — mesmo com `Delivered` confirmado.

---

## 3. Causa raiz final

**Otimização/restrição de bateria do Android para o Chrome.** O aparelho estava em modo de economia de energia com restrição de bateria ativa para o navegador, o que impede o Chrome de processar o evento `push` em segundo plano e exibir a notificação — mesmo que o FCM (serviço de push do Google) já tenha entregue o payload com sucesso ao aparelho (o que a OneSignal reporta como `Delivered`).

**Confirmação:** ao colocar o Chrome em modo normal / sem restrição de bateria (Configurações do Android → Bateria → Chrome → "Sem restrições"), o mesmo tipo de envio passou a aparecer normalmente no aparelho.

**Importante:** `Delivered` na OneSignal significa que o FCM confirmou o recebimento pelo aparelho — não significa que o Android efetivamente exibiu a notificação. A exibição depende inteiramente do sistema operacional e do navegador depois desse ponto, fora do alcance de qualquer diagnóstico via API/backend.

---

## 4. Achados técnicos corrigidos no caminho

Ainda que não fossem a causa final, os dois problemas abaixo eram reais, foram corrigidos, e permanecem válidos independente do incidente de bateria:

### 4.1. Corrida entre sync do OneSignal e redirect do launcher — commit `928f117`

**Problema:** `app/page.tsx` redirecionava para `platformUrl` (`window.location.assign()`, ou `window.top.location.assign()` embutido na splash HTML customizada) após um timer fixo (`redirectDelayMs`), sem nenhuma coordenação com `components/onesignal-initializer.tsx`, que tentava sincronizar a inscrição push via `fetch("/api/push/subscribe")` **sem `keepalive`** — sujeito a ser abortado pelo navegador quando o documento navegava para outra origem.

**Correção:**
- `components/onesignal-initializer.tsx`: `keepalive: true` no fetch; `await` em vez de fire-and-forget; dispara `window.dispatchEvent(new CustomEvent("push-sync-settled", { detail: { ok } }))` ao final de toda tentativa de sync (sucesso, falha, ou nada para sincronizar).
- `app/page.tsx`: redirect centralizado em um único ponto React, que ouve `push-sync-settled` (`{ once: true }`) **ou** o timer de segurança (mesmo `redirectDelayMs` já configurado, sem aumentar o tempo de espera do usuário) — o que vier primeiro. Guard contra disparo duplo. O redirect embutido no HTML da splash customizada foi removido; a splash customizada ficou somente visual.

### 4.2. Ausência de `target_channel: "push"` — commit `1825f43`

**Problema:** o payload enviado para `POST https://api.onesignal.com/notifications` (API unificada, modelo de Subscription) não incluía o campo `target_channel`. Essa API suporta múltiplos canais (push/e-mail/SMS) sob o mesmo `subscription_id`, e a ausência desse campo era um candidato plausível para explicar aceitação sem exibição.

**Correção:** adicionado `target_channel: "push"` ao corpo da requisição em `app/api/push/send/route.ts`, mantendo os demais campos (`app_id`, `include_subscription_ids`, `headings`, `contents`, `url`) inalterados.

**Nota:** essa correção sozinha **não resolveu** o sintoma relatado (a causa real era bateria) — mas é uma correção de payload legítima e correta para a API unificada, mantida.

---

## 5. Checklist operacional para suporte (push "aceito mas não aparece")

Quando a OneSignal confirmar `Sent`/`Delivered` mas o usuário reportar que a notificação não apareceu, verificar nesta ordem:

1. **Puxar a bandeja de notificações do Android** (não só esperar um alerta/popup) — a notificação pode ter chegado silenciosa, sem heads-up.
2. **Chrome → permissões do site** (`pwa.<tenant>.com`) → Notificações → confirmar "Permitir".
3. **Configurações do Android → Apps → Chrome → Notificações** → confirmar que o canal do site não está desativado/silenciado.
4. Se o PWA estiver instalado como app separado (ícone próprio, "standalone"), verificar as notificações **desse app especificamente**, não só do Chrome — em alguns Android, o PWA instalado aparece como um app distinto nas configurações de notificação.
5. **Não Perturbar / Foco** — confirmar que o aparelho não está nesse modo no momento do teste.
6. **Otimização/restrição de bateria do Android para o Chrome (ou para o PWA instalado)** — Configurações → Bateria → Chrome (ou o app do PWA) → colocar em **"Sem restrições"**. **Este é o item que resolveu o incidente registrado nesta seção** — deve ser o primeiro item a testar na prática, mesmo estando listado por último no diagnóstico formal.

Ver também `docs/ONBOARDING_CLIENTE.md`, seção "Erros Comuns" → "Push não aparece", para o checklist resumido já integrado ao fluxo de onboarding.

---

## 6. Commits relacionados

- `928f117` — `fix: wait for push sync before launcher redirect` (app-big)
- `1825f43` — `fix: set target_channel on OneSignal push payload` (app-big)

Replicados como um único commit por tenant (`fix: sync push subscription before redirect and set target_channel`) — ver seção 7 para a lista de commits por tenant.

---

## 7. Replicação para os outros 5 tenants — concluída em 2026-07-07

As duas correções de código (seção 4) foram replicadas e implantadas em produção nos 5 tenants:

- [x] `app-pixkeno` — commit `888d317` — `fix: sync push subscription before redirect and set target_channel`
- [x] `app-superkeno` — commit `7e1cd1c` — `fix: sync push subscription before redirect and set target_channel`
- [x] `app-megabingo7` — commit `1a8b8be` — `fix: sync push subscription before redirect and set target_channel`
- [x] `app-obapremios` — commit `b30df79` — `fix: sync push subscription before redirect and set target_channel`
- [x] `app-premiosaovivo` — commit `f3a02e3` — `fix: sync push subscription before redirect and set target_channel`

Arquivos envolvidos em cada replicação: `app/page.tsx`, `components/onesignal-initializer.tsx`, `app/api/push/send/route.ts`. Mesmo processo já usado na replicação da autenticação Supabase Auth (diagnóstico Git → comparação com app-big → implementação → diff → aprovação → commit → push → validação de deploy), um tenant por vez. Deploy em produção (Vercel, alias `pwa.<tenant>.com`) confirmado `Ready` para todos os 5, com as rotas principal e `/admin/login` respondendo HTTP 200.

O item de bateria/otimização (seção 3/5) não depende de código — é orientação operacional válida para todos os tenants, já disponível independente desta replicação.

## V2.4 A4.9 — Envio controlado

### Configuração futura e homologação individual

1. Após autorização específica, confirme a posse do navegador escolhido pelo responsável, opt-in ativo, marca, origem e aplicativo OneSignal. Confirme a inscrição específica no console autorizado. Use o Subscription ID do navegador, nunca o ID de usuário. Uma marcação de usuário de teste pode abranger vários dispositivos. Não copie IDs para tickets, logs, capturas ou repositórios.
2. Configure `ONESIGNAL_TEST_SUBSCRIPTION_ID` exclusivamente no servidor do projeto e ambiente autorizados, sem prefixo público. Não herde o valor de outra marca. Aplique a configuração somente em publicação autorizada. Se o navegador for reinstalado, perder a permissão ou mudar de responsável, desabilite o teste e revalide a inscrição antes de substituir o valor.
3. Na versão publicada e após autorização de envio, entre com MFA, confira a marca e selecione o aparelho autorizado. Exija estimativa de um. Confirme uma única mensagem neutra. Confira o aceite, o relatório individual e a exibição no navegador escolhido. Em caso de erro ou resultado incerto, pare e reconcilie antes de qualquer nova confirmação. A campanha geral requer autorização separada.

### Escopo e limites

O servidor exige que a marca do deployment, o tenant e o App ID persistido em `app_settings` sejam consistentes, mesmo quando a interface puder usar settings de contingência. A seleção de `push_subscriptions` exige simultaneamente `tenant_domain`, `onesignal_app_id` e `permission_status = granted`. O modo teste exige exatamente uma linha correspondente ao UUID autorizado normalizado, sem alternativa. A API rejeita campos extras, inclusive IDs de inscrição fornecidos pelo cliente. O modo geral descarta IDs inválidos e deduplica UUIDs normalizados. A verificação local não garante que uma inscrição antiga continue ativa no provedor.

Estimativa e envio usam a mesma seleção sem paginação automática. O teto permanece em 10.000 linhas para campanha geral. O [Supabase](https://supabase.com/docs/reference/javascript/select) pode impor um limite menor por consulta (padrão de 1.000 linhas). Se o total exato filtrado exceder o teto ou o número retornado divergir do total, a campanha geral é bloqueada. Não aumentar o alcance nem dividir lotes sem decisão específica. Nenhum registro antigo é corrigido automaticamente.

### Confirmação e resultado

O navegador cria um UUID v4 por diálogo. O servidor exige `operationId` e `targetType` literal `test` ou `all`. A tentativa de auditoria precede o INSERT de `push_campaigns.id` com o UUID. A chave primária reserva a confirmação antes da chamada externa. Concorrência, conflito de chave e falhas de reserva impedem outro disparo. O mesmo UUID vai como [idempotency_key](https://documentation.onesignal.com/reference/idempotent-notification-requests), retida pelo provedor por 30 dias. A proteção local permanece enquanto a linha existir. Não há retentativa automática nem reprocessamento de uma reserva. Outra confirmação gera outra chave, inclusive em outra aba.

O prazo de envio é 30 segundos. [Create notification](https://documentation.onesignal.com/reference/push-notification) só é considerada aceita com HTTP 2xx, JSON válido e UUID v4 de mensagem. Alertas ou erros junto a um ID válido geram aceite com ressalvas e auditoria parcial. ID vazio indica ausência de destinatários correspondentes. Recusas HTTP 4xx exceto 408 ficam em `failed`. Timeout, falha de transporte, HTTP 408/5xx ou sucesso HTTP sem resposta confiável ficam em `created` para conferência. Falha de gravação após o despacho também exige reconciliação. Não existe transação distribuída com o provedor. A linha reservada pode permanecer em aberto mesmo se a mensagem tiver sido aceita. Não excluir essa linha para reenviar.

No corte A4.9, o schema bastava para idempotência por UUID. A A5 acrescentou a reserva versionada por App ID. Para futura replicação White Label, aplicar o mesmo código por projeto aprovado, configurar separadamente o aparelho de cada marca e repetir a homologação individual. O envio não depende da flag de leitura de métricas. A publicação do código por si só não configura um aparelho de teste.

## A4.9.1 — Regra histórica para o BigPix

A suficiência do schema da A4.9 limita-se à idempotência por UUID. Na A4.9.1, a API retornava 409 para toda confirmação coletiva válida e autorizada antes da seleção, mesmo sem campanha anterior. O bloqueio independe de processo, relógio ou sessão. A [proposta de reserva por tenant e App ID](PUSH_COLLECTIVE_PROPOSAL.md) requer aprovação separada. A estimativa geral seria O(n) em transferência e memória para validar e deduplicar toda a página, além do custo da contagem exata. Fica suspensa enquanto houver bloqueio. Permanecem os limites de página e teto descritos acima.

Após autenticação, MFA e validação do corpo, exigir `VERCEL_ENV=production` e Origin idêntico à origem HTTPS de `NEXT_PUBLIC_PUBLIC_URL`. O tenant derivado dessa configuração é conferido com settings e banco antes da seleção. Preview, ambiente ausente e Origin ausente ou nulo ficam bloqueados.

O projeto Pro com Fluid Compute tem padrão de 300 s. A [duração da rota](https://vercel.com/docs/functions/configuring-functions/duration) é limitada a 60 s. A preparação inclui autenticação, consultas, auditoria e reserva. Se atingir 15 s, não iniciar chamada externa. O prazo de 30 s do OneSignal deixa margem nominal de 15 s para persistência e auditoria. As operações de banco podem exceder essa margem. Uma interrupção pode deixar a linha em `created`, tanto durante processamento quanto após resultado incerto. Verificar o término da execução e reconciliar com o provedor antes de liberar uma pendência. O tempo decorrido não comprova falha.

## A5.4.2 — Decisão daquele corte

A [trava por App ID](PUSH_COLLECTIVE_PROPOSAL.md) substitui o índice parcial da proposta anterior. A reserva incrementa a versão e insere a campanha na mesma transação. A interface só solicita preparação quando houver liberação futura no servidor. Naquele corte, o coletivo retornava HTTP 409. O teste individual homologado não usa a trava ou a chave de confirmação coletiva.
