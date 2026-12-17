# Handoff White Label V2.4 — 16/12/2026

## Encerramento V2.4 / V2.4.1 (17/12/2026)

Este registro substitui as orientações de retomada anteriores. As seções seguintes preservam o histórico do projeto. Nenhuma marca está em produção comercial.

### Base e publicação

- `white-label-v2.4.0` — `c66f35db8d3b91d842fc4ca0c13982c43589ea75`
- `white-label-v2.4.1` — `7577beee3ef60702375a77da75650d0e6d2455fc` (base congelada)

A V2.4.1 alterou apenas a esteira. Os 53 arquivos do runtime são idênticos aos da V2.4.0. A replicação foi concluída nas 11 marcas, com as identidades visuais preservadas. O envio coletivo está habilitado somente no BigPix e desabilitado nas outras 11 marcas. Leandro é o único operador autorizado a disparar notificações.

O [deployment ativo do BigPix](https://vercel.com/moline/app-big/4DmkdKBw7GzbAQ3Sz9xNeesLtSnD) em 17/12/2026 é `dpl_4DmkdKBw7GzbAQ3Sz9xNeesLtSnD` (READY), vinculado ao alias e ao SHA da primeira linha.

| Marca | SHA publicado | Alias oficial |
|---|---|---|
| BigPix | `5da792047f6ff3ccc6cac1783b6416b5be9ff0da` | `pwa.app-bigpix.com` |
| Bingo Porto | `961e1e362728333865f5ae4efa297f5f4f485f63` | `pwa.app-porto.com` |
| Bolada de Prêmios | `7b50415308cbe9791983ba11d6067605ee863e6d` | `pwa.app-bolada.com` |
| Milhar na Net | `fc9d7bf5df874b4f2ba9684f8c4935f916efa4f0` | `pwa.milhardanet.net` |
| Bingo Imperial | `aafdaf37f36d70a4a73851f1efb439dd8620bc84` | `pwa.app-imperial.com` |
| MegaBingo7 | `0ef744169a621010146cd97fa6269c0958a32433` | `pwa.app-megabingo7.com` |
| Fanáticos por Bolão | `76cf9aeae634d30b807873f38e5a1d1d5fe886c9` | `pwa.app-fanaticos.com` |
| Prêmios ao Vivo | `9e483143b6a231279f0c20f871b43c06636c7cb0` | `pwa.app-premiosaovivo.com` |
| Oba Prêmios | `43668e83fb0f8cc4acda67be63b811c6faf174ac` | `pwa.app-obapremios.com` |
| SuperKeno | `06af8467bf5cbea6fbb8d73a143c81bfb0352c2c` | `pwa.app-superkeno.com` |
| Pix Keno | `40e8bff12a9a0e389011663f657886c25cd7ec77` | `pwa.app-pixkeno.com` |
| Bingo Nacional | `dfd793e4ad2800f20932e8fee6d77ea148aa585a` | `pwa.app-bingonacional.com` |

### Homologação humana e ressalvas

Em 17/12/2026, Leandro aprovou 12/12 painéis administrativos e confirmou 12/12 aceites físicos, incluindo o BigPix.

**R01 — encerrada.** Em 17/12/2026, os registros do Supabase e da Vercel confirmaram sessões com TOTP verificado e nível AAL2. O primeiro acesso autorizado a `/admin` (HTTP 200) ocorreu às 14:40:11 na Bolada de Prêmios e às 14:40:49 no SuperKeno (horário de Brasília).

**R02 — EXCEÇÃO FORMAL**

> Recusa de acesso cruzado por conta administrativa restrita: NÃO DEMONSTRADA OPERACIONALMENTE. Coberta por testes automatizados e por código de autorização por tenant idêntico ao homologado. Teste operacional obrigatório antes do que ocorrer primeiro: (a) liberação comercial; (b) criação de qualquer conta administrativa além da de Leandro.

### Primeira marca no modo `new`

A execução integral do modo `new` ainda não foi registrada na V2.4.1. A CI pula o teste de criação. A primeira marca nova servirá de ensaio. Antes de publicá-la, executar o teste de criação sem pular essa etapa e confirmar que duas preparações com as mesmas entradas geram o mesmo digest. A publicação só poderá ocorrer após a aprovação do teste e a confirmação do digest.

### Pendências antes da liberação comercial

- Executar e registrar o teste operacional da R02, respeitando o prazo mais próximo definido na exceção.
- Remover as variáveis antigas `ADMIN_EMAIL` e `ADMIN_PASSWORD` de SuperKeno, Pix Keno e Prêmios ao Vivo, se existirem.

## Retomada imediata | A6.0.1

**A5 encerrada. BigPix homologado, inclusive em envio coletivo real.** O envio coletivo está habilitado apenas em Production do BigPix. Cada novo envio real exige autorização específica de Leandro. A replicação da V2.4 segue pendente. Ver [resultado da homologação](#a593--encerramento-da-homologação-coletiva-do-bigpix) e [procedimento de ativação e desativação](#a591--preparação-da-liberação-coletiva).

- [Admin](https://pwa.app-bigpix.com/admin) · [Central](https://pwa.app-bigpix.com/instalar) · [Vercel moline/app-big](https://vercel.com/moline/app-big) · Supabase **PWA-WL** compartilhado.
- Checkpoint Git da A6.0.1 em 16/12/2026: `app-big/main` em `df9cbdc5787e4030fba4905eaeb68677116128c6` e `pwa-white-label-base/main` em `7e7ac34b059e68929e2bb669167344015122c661`. A base V2.4 aguarda validação e congelamento autorizados.
- No corte da A5.9.3, main de homologação `623568e7d52430d480e90d2268ba69b74b3bd317`, [deployment ativo `dpl_9cvx2sQc6bqRFd8zUYUuuP4dUG9f`](https://vercel.com/moline/app-big/9cvx2sQc6bqRFd8zUYUuuP4dUG9f) em estado `READY` no alias `pwa.app-bigpix.com`, reconfirmado na A5.9.3. A rota temporária foi retirada na A5.5.4 pelo [PR #31](https://github.com/Leandroctr/app-big/pull/31). Verificar novamente as referências antes de qualquer ação autorizada.
- Em 15/12/2026, Leandro informou HTTP 200 no ensaio com MFA e aprovou a chave HMAC real. A homologação ocorreu na main `a5ed4c8e38c221eb390e26892d4b41dd14c13bb4`, no deployment `dpl_5qxGQQV8eHSCpNwAaELxUcYskgxs`. O deployment anterior ao ensaio era `dpl_445QiLRwwY4qxKnMJuo5P1w2KAQA`. [Registro da homologação e dos acessos históricos](docs/AUDIT_REPORT.md#a553--homologação-humana-e-retirada-do-diagnóstico-hmac)
- Nenhum app está em produção comercial. Production da Vercel e PWA-WL existentes servem para desenvolvimento, preparação e homologação. Usar dados controlados e operações identificáveis. Não criar staging, banco paralelo ou projeto extra. Preservar controles CETEC, tenants, dados e credenciais. Cada envio real exige autorização específica.

## Governança e replicação definitiva

**Até a etapa autorizada de replicação da V2.4, nenhum push será realizado nos repositórios das outras 11 marcas.** Esta restrição temporária prevalece sobre as instruções genéricas de distribuição e sincronização individual.

**Até a replicação da V2.4, não usar o envio de notificações (teste ou coletivo) nos painéis administrativos das outras 11 marcas.** Essas marcas ainda executam a rota antiga de envio: o teste pode atingir o inscrito mais recente da base, não há trava contra duplicidade nem idempotência, e falhas de transporte são registradas como "failed" sem confirmação. O teste individual e o envio coletivo ficam restritos ao painel canônico do BigPix, com MFA e autorização específica para cada disparo real.

| Responsável | Atribuição |
| --- | --- |
| ChatGPT | Arquitetura e decisões técnicas |
| Codex | Execução no escopo autorizado, evidências e documentação |
| Claude | Auditoria independente por etapa sobre o HEAD e escopo exatos |
| Leandro | Aprovação final, homologação humana e autorização operacional |

### Sequência a partir da A6.0

1. Na A6.0.1, reconciliar os documentos com o encerramento da A5 e submeter o diff do checkpoint à auditoria independente de Claude e à aprovação de Leandro. Depois, sob autorização própria, validar a aplicação das mudanças homologadas à base neutra, auditar a candidata e obter aprovação antes de congelar o SHA V2.4 de referência.
2. Inventariar todas as marcas, repositórios, domínios atuais e antigos, projetos, App IDs, integrações, schema compartilhado, escritores e referências de retorno. Confirmar a lista com Leandro antes do lote.
3. A partir da base oficial, replicar em lote as mesmas mudanças funcionais com uma única automação determinística, versionada e repetível. Preservar por configuração domínio, destino, identidade, frase, assets, tenant, segredos e integrações de cada marca. Nunca copiar credenciais, aparelho de teste ou chave HMAC entre marcas. **Proibidas implementações improvisadas por marca.**
4. Executar a mesma matriz de testes em todos os projetos, incluindo CETEC, MFA, isolamento, instalação, métricas, assinatura e bloqueios sem disparos. Comparar automaticamente árvores e hashes funcionais com a referência, admitindo apenas diferenças de configuração aprovadas. Conferir aliases e SHAs efetivos. Relatar divergências e pendências por projeto em relatório único. Interromper diante de desvio, corrigir a automação comum e repetir a validação.
5. Exigir auditoria independente em cada etapa e aprovação humana final de Leandro antes da publicação. O push do piloto não distribui a versão às demais marcas. A conclusão global depende de paridade comprovada.

## Retomada em Windows autorizado

Usar PowerShell, Git para Windows e GitHub CLI autenticada na conta com acesso a Leandroctr. Em máquina nova, instalar Git e GitHub CLI pelos distribuidores oficiais ou `winget install --id Git.Git -e` e `winget install --id GitHub.cli -e`. Reabrir o terminal. Usar `gh auth login --hostname github.com --git-protocol https --web` e `gh auth setup-git` se necessário. Nunca importar perfis, tokens, cookies ou arquivos de ambiente da máquina anterior.

O comando a seguir lê o checkpoint integrado da `main` diretamente do GitHub. Para alterações em revisão, consultar o diff do PR correspondente.

```powershell
gh api -H "Accept: application/vnd.github.raw+json" "repos/Leandroctr/app-big/contents/HANDOFF_V24.md?ref=main"
```

Para montar a área de trabalho, executar em PowerShell. O bloco só clona diretórios ausentes, atualiza referências remotas e compara o estado. Não troca branches ou sobrescreve trabalho local.

```powershell
$ErrorActionPreference = 'Stop'
gh auth status --hostname github.com
if ($LASTEXITCODE) { throw 'Autenticar o GitHub antes de continuar' }
New-Item -ItemType Directory -Force -Path C:\Projetos | Out-Null
Set-Location C:\Projetos
$repos = [ordered]@{
  'app-big' = 'app-big-admin-premium'
  'pwa-install-landings' = 'pwa-install-landings'
  'pwa-white-label-base' = 'pwa-white-label-base'
  'pwa-analytics' = 'pwa-analytics'
}
foreach ($repo in $repos.Keys) {
  $dir = Join-Path 'C:\Projetos' $repos[$repo]
  $url = "https://github.com/Leandroctr/$repo.git"
  if (!(Test-Path -LiteralPath $dir)) {
    git clone $url $dir
    if ($LASTEXITCODE) { throw "Falha no clone de $repo" }
  }
  if (!(Test-Path -LiteralPath "$dir\.git")) { throw "Conferir $dir" }
  $origin = git -C $dir remote get-url origin
  if ($LASTEXITCODE -or $origin -notin @($url, $url.Replace('.git',''), "git@github.com:Leandroctr/$repo.git")) { throw "Conferir origin de $repo" }
  git -C $dir fetch origin
  if ($LASTEXITCODE) { throw "Falha ao consultar $repo" }
  Write-Host $repo
  git -C $dir status --short --branch
  git -C $dir worktree list
  git -C $dir rev-parse HEAD origin/main
  git -C $dir rev-list --left-right --count HEAD...origin/main
}
Set-Location C:\Projetos\app-big-admin-premium
gh pr list --state all --head docs/v24-handoff-20261214
gh pr view 40 -R Leandroctr/pwa-install-landings --json state,isDraft,headRefOid,baseRefName
git show origin/main:AGENTS.md
git show origin/main:lib/push-dispatch-policy.server.ts
gh run list --branch main --limit 3
```

- Contagens à esquerda/direita são commits exclusivos de HEAD e de origin/main. Conferir divergências, arquivos locais, PR e aprovação antes de sincronizar ou trabalhar. Para rever o documento antes do merge, usar `git show origin/docs/v24-handoff-20261214:HANDOFF_V24.md`. Ler os documentos indicados em [AGENTS.md](AGENTS.md) na ordem prescrita.
- Leitura do GitHub dispensa Node, banco e segredos. Para desenvolvimento usar Node **22.22.3** e npm conforme [CI](.github/workflows/ci.yml), `npm.cmd ci --no-audit --no-fund` no projeto correto e os scripts de package.json. Consultar a CI para fixtures sintéticas e ordem de validação. Não executar testes reais, scripts de concorrência ou migrations na retomada.
- Para conferir a infraestrutura, usar navegador autorizado ou Vercel CLI (`npm.cmd install --global vercel@69.1.0` se necessária, `vercel.cmd login`, `vercel.cmd whoami`, `vercel.cmd inspect https://pwa.app-bigpix.com --scope moline`). Verificar conta, equipe, alias, SHA, READY, metadata das variáveis e proteção Preview. Não baixar valores. Reautorizar acesso ao PWA-WL, OneSignal e Admin com MFA pelos canais oficiais apenas conforme necessidade. Se usar Codex, autenticar novamente o cliente e os conectores autorizados. O iPhone de Leandro só é necessário para nova homologação física autorizada.

## Publicações BigPix e retorno

Cada linha registra o resultado da integração. A linha anterior identifica o ponto técnico imediatamente precedente nesta sequência. Conferir alias, compatibilidade do schema, política de envio e variáveis incorporadas ao build antes de qualquer retorno autorizado. Evitar restaurar versões sem bloqueio. Nenhum rollback automático.

| Etapa e PR | HEAD integrado | Main | Deployment | CI main aprovada |
| --- | --- | --- | --- | --- |
| Sprint 08 [#20](https://github.com/Leandroctr/app-big/pull/20) | `cc99e65cb23be239e2ee1d66aa355e3e28bfe8be` | `9d8ff635ef2ed10b20f404f30e36c26d543cec50` | `dpl_8RYZ4SeSCkD5VcbXCgye3P4Yhoju` | [48124043046](https://github.com/Leandroctr/app-big/actions/runs/48124043046) |
| A3.2 [#21](https://github.com/Leandroctr/app-big/pull/21) | `e5f88529eb69a424a6d459769fd95960dbf23d9f` | `6a925f9300602eb420b778d5b094109954f4ffa4` | `dpl_34RSt5qxsp4ncm8M2EkErBa2MJxD` | [49305574755](https://github.com/Leandroctr/app-big/actions/runs/49305574755) |
| A3.4 [#24](https://github.com/Leandroctr/app-big/pull/24) | `3b7ceeec35d19464394ecfafd784dd6f26db98f8` | `68e5c463d00f92945ab9c5ad8225a32077a3174a` | `dpl_5GLVutmZgDx4kRjb1Vctpx3ty7Pk` | [49310732666](https://github.com/Leandroctr/app-big/actions/runs/49310732666) |
| A4.3–4 [#25](https://github.com/Leandroctr/app-big/pull/25) | `94a6b8416fc52276696c2f2f6fca439bd6546cef` | `c8f19fa726e7eba4c77609f361ffdc63033df8c9` | `dpl_9r73pbdciXjcWz4ixk3xMWWVPcoK` | [49316060227](https://github.com/Leandroctr/app-big/actions/runs/49316060227) |
| A4.7 [#26](https://github.com/Leandroctr/app-big/pull/26) | `499161058086ff0df91f5925b609be7aa97061d1` | `4e89ecc2100b9940ff853789489700d074b74e45` | `dpl_9qFXdZQ2hu7iiQUvBAVtt265EDqJ` | [49323986224](https://github.com/Leandroctr/app-big/actions/runs/49323986224) |
| A4.10 [#27](https://github.com/Leandroctr/app-big/pull/27) | `045088375ce12ac544be475d39863a0a1e2cd1ed` | `51067bf4275ab368e6a9f77b919e975b5a05bca7` | `dpl_8mxH4LUTzyT41mpd5NPCvAG1qMAZ` | [49334863061](https://github.com/Leandroctr/app-big/actions/runs/49334863061) |
| A5.2 redeploy | sem novo commit | `51067bf4275ab368e6a9f77b919e975b5a05bca7` | `dpl_xTwdm31RXGxpEw2ViWR7JwdqtwYn` | [49334863061](https://github.com/Leandroctr/app-big/actions/runs/49334863061) |
| A5.4.4 [#28](https://github.com/Leandroctr/app-big/pull/28) | `feabd6258542c84791bf9c9ed4433bc4a52da233` | `571795c7816827e662a703f2febc28115d0dc038` | `dpl_6G6KBhdgzrnCbBza42oTdM44owxw` | [49362667606](https://github.com/Leandroctr/app-big/actions/runs/49362667606) |

O [handoff anterior imutável](https://github.com/Leandroctr/app-big/blob/571795c7816827e662a703f2febc28115d0dc038/HANDOFF_V24.md) conserva o histórico das Sprints 02–08, capturas, CI, staging antigo e referências anteriores ao PR #20. Suas instruções de ambiente e pendências superadas são históricas. Ver [Admin Premium](docs/ADMIN_PREMIUM.md), [auditoria](docs/AUDIT_REPORT.md) e [isolamento](docs/TENANT_DOMAIN_AUDIT.md). A homologação anterior de autenticação passou 33/33 e a de inscrições 13/13 em tenants sintéticos no antigo staging, com baseline `20261208144339_admin_premium_sprint04_isolated_baseline`. Não replicar esse ambiente. A certificação CETEC histórica tem corte de 17/09 e seis PWAs originais. Não extrapolar à V2.4. Confirmar com Leandro a revisão de credenciais históricas e a janela de 16/12 antes de qualquer rotação.

## A3 a A5.3 | Admin, métricas e aparelho

- A3.0–2 conferiram o ambiente e publicaram expiração de sessão MFA e observabilidade sanitizada. A3.3–4 restauraram a frase por marca em /instalar, com contraste responsivo e fallback. BigPix usa “Seu bingo, a qualquer hora, em qualquer lugar.” sem dependência de execução da landing.
- A4.1–5 identificaram HTTP 200 no endpoint app e rejeição local `response_push_platforms_not_web_only`. O PR #25 acrescentou classificação sanitizada. A4.6–7 adotaram **Inscrições Push ativas** via `app.messageable_players` agregado de Push da marca, incluindo Web e móvel. Mantidos App ID, tenant, origens HTTPS, canal habilitado, plataformas válidas, inteiro seguro, vínculos de campanha e falha sem zero artificial. Não inferir usuários, instalações, adesão VIP ou taxa sem denominador. Leandro confirmou 84 no Admin e no OneSignal em 14/12. Quantidade dinâmica.
- A4.8 investigou 403 de 23/11 e 09/12. Causa histórica indeterminada, sem recorrência nos ensaios individuais atuais. A4.9 eliminou o último inscrito como fallback, restringiu destinos explícitos a test/all e separou seleção, aceite do provedor e entregas. Exigir ID válido na resposta, idempotência por operação, logs sanitizados e nenhum retry automático.
- Claude avaliou `a25cadb20416611c19eb326f8e8ca3526cc2a316` com publicação aprovada, teste condicionado e coletivo vetado. A4.9.1 corrigiu risco de duplicidade com bloqueio server-side, Origin HTTPS confiável e duração de 60 s para timeout OneSignal de 30 s e persistência. Auditoria independente aprovou o checkpoint corrigido do #27. A4.10 publicou preservando MFA, autorização e isolamento.
- A5.2 configurou um único aparelho autorizado por projeto em Production e republicou o mesmo SHA. O servidor resolve a inscrição configurada, válida, única, com tenant, App ID e permissão granted. O navegador não escolhe o destinatário. A5.3 e A5.3.2 confirmaram no iPhone/Safari com app fechado o despertar, exibição na tela bloqueada, toque e abertura. Testes 04 e 06 chegaram cada um a 1 entrega, 1 clique e CTR de 100% após atualização posterior. Sem intervenção em worker, CSP ou cliques.
- Configuração Vercel observada por nome e escopo. `NEXT_PUBLIC_ONESIGNAL_APP_ID` identifica o app, `ONESIGNAL_ADMIN_METRICS_ENABLED` controla a leitura. `ONESIGNAL_REST_API_KEY`, `ONESIGNAL_TEST_SUBSCRIPTION_ID` e `PUSH_CONFIRMATION_SECRET` são Sensitive de servidor em Production. Não exportar, imprimir ou copiar. Manter a origem pública PWA separada de https://app-bigpix.com/ e da landing.

## A5.4 | Reserva, auditoria e comprovação

1. **A5.4.1–2.** Após auditoria independente, descartados índice parcial e constraint global em `push_campaigns`. Estrutura preservada. A tabela dedicada `public.push_dispatch_locks` usa PK `onesignal_app_id`, versão bigint, proprietário UUID e atualização timestamptz. Tenants com mesmo App ID disputam uma reserva. A seleção e autorização continuam por tenant. O teste individual segue independente. Cinco pares antigos/novos da mesma marca compartilham App IDs fora do BigPix. Preservar registros.
2. **A5.4.3.** Claude aprovou a arquitetura em `b1fb6962de969172f8615e269014f56bec264943` e exigiu duas correções. Corrigidos dois terminadores SQL no [ensaio](scripts/test-push-dispatch-db.mjs), verificação de reversão por conflito de PK, limpeza por execução e recuperação. Todos os rollbacks saíram de migrations. [Migration incremental](supabase/migrations/20261214180000_push_dispatch_locks.sql) **já aplicada no PWA-WL**. RLS, privilégios restritos, sem acesso anon/authenticated e RPCs SECURITY INVOKER `push_dispatch_state`, `reserve_push_dispatch`, `release_push_dispatch`. Não usar db push, schema.sql ou reaplicar. [Reversão independente](supabase/rollbacks/20261214180000_push_dispatch_locks.rollback.sql) exige avaliação e autorização separadas.
3. **Ensaio real A5.4.3.** No banco existente, escopos sintéticos exclusivos, sem OneSignal. 20 sessões concorrentes, 1 reserva e 19 conflitos. Confirmados isolamento entre apps, disputa entre tenants do mesmo app, versão antiga rejeitada, proprietário incorreto recusado, versão mantida após liberação, reversão integral por colisão de PK e zero resíduo final.
4. **A5.4.4.** Segredo exclusivo gerado com 32 bytes aleatórios em 64 caracteres hexadecimais antes do merge, sem exposição. Esta informação atualiza a previsão inicial de formato e configuração do [plano](docs/PUSH_COLLECTIVE_PROPOSAL.md). Publicação automática do #28, chave presente e bloqueio preservado.
5. **A5.4.5.** GET 200 em /, /instalar, /admin/login, /manifest.webmanifest e /onesignal/OneSignalSDKWorker.js. /admin e /admin/mfa anônimos retornaram 307 ao login. Conferidos cabeçalhos, manifest, worker e frase. No PWA-WL, 17 tenants, um único settings com App ID BigPix, zero campanha desse App ID em outro tenant, 21 campanhas BigPix, zero coletiva em created e zero trava ocupada. Estado retornado 0 pode representar linha inexistente. Revalidar antes de qualquer liberação.
6. **Auditoria de encerramento.** Após o merge do PR #28, Claude aprovou de forma independente o HEAD corrigido `feabd6258542c84791bf9c9ed4433bc4a52da233`.

### Garantias e limites

- No corte da A5.4.5, a [política](lib/push-dispatch-policy.server.ts) retornava `false` e a [rota](app/api/push/send/route.ts) recusava o envio coletivo válido com HTTP 409 antes da assinatura e da reserva. A evidência veio da leitura do código, sem POST. O [formulário](components/admin-push-form.tsx) também bloqueava o botão, e preparar a confirmação pela interface já exigiria POST. Desde a A5.9.1, a política retorna `true` somente com `VERCEL_ENV=production` e `PUSH_COLLECTIVE_ENABLED=true`. A A5.9.2 ativou essa configuração exclusivamente no projeto BigPix, onde permanece habilitada. O envio coletivo mantém a confirmação por HMAC, a reserva por App ID, a idempotência e a reconciliação.
- [checkDispatch](lib/push-dispatch.server.ts) usa HMAC-SHA256 por cinco minutos sobre administrador, tenant, App ID, versão, validade, UUID, título, mensagem, URL resolvida e IDs elegíveis ordenados. Refaz seleção e verifica em tempo constante. Estimativa requer seleção completa, teto 10.000, recusar truncamento. Na A5.4.5 passaram **15/15** em memória com fonte do SHA publicado, relógio, RPC, chave e dados sintéticos. Preparação, verificação, reordenação, mudança de UUID, título, mensagem, URL, tenant, App ID, ator, audiência, adulteração, versão, ocupação e expiração. A prova em runtime ficou pendente nesse corte e foi homologada por Leandro na A5.5.3.
- Reserva compara versão e ausência de proprietário, incrementa e cria campanha na mesma transação. Confirmação antiga ou disputa retorna 409. Operação legítima posterior exige nova confirmação. Resultado definitivo persistido permite liberação apenas pelo proprietário e App ID correspondentes. Em timeout, 5xx, comunicação incerta ou falha de persistência, interromper, preservar trava, conferir execução encerrada e evidência do provedor. Seguir o [roteiro de reconciliação](docs/PUSH_COLLECTIVE_PROPOSAL.md), registrar justificativa e exigir autorização. Nunca liberar por tempo ou repetir silenciosamente. A expiração da prova não solta a reserva.
- **35 deployments históricos** READY de Production anteriores à A4.10 no corte. A versão [4e89ecc](https://github.com/Leandroctr/app-big/blob/4e89ecc2100b9940ff853789489700d074b74e45/app/api/push/send/route.ts) gravava diretamente e chamava OneSignal sem reserva. O /admin do deployment dpl_9qFXdZQ2hu7iiQUvBAVtt265EDqJ redirecionou 302 para SSO Vercel. Amostra única, sem prova de inatividade ou abuso. Não excluir deployments. PWA-WL sem Edge Functions, pg_cron ou triggers adicionais nas tabelas examinadas. postgres/service_role, escritores externos, scripts e painel do provedor podem contornar o protocolo. Inventariar acessos, aliases históricos, integrações e automações antes da liberação.

### Roteiro histórico de homologação após A5.4.5

Os itens 1 e 2 foram concluídos com a homologação visual e a validação HMAC. O exercício local do item 3 está registrado na A5.7. A ativação autorizada ocorreu na A5.9.2 e a homologação real na A5.9.3.

1. Leandro entra com MFA, confere Dashboard e Notificações → Nova campanha. Confirmar identidade, indicador, histórico, teste autorizado visível e “Enviar para todos” desabilitado com “Envio coletivo bloqueado até a homologação e liberação autorizada.” Não clicar em teste, forçar diálogo ou enviar POST. Registrar resultado sanitizado.
2. Propor para aprovação um autodiagnóstico administrativo server-side com MFA, tenant e no-store. Usar a mesma função e chave real, estado somente leitura, conteúdo fixo e audiência sintética não despachável. Validar prova original e adulterações internamente. Retornar apenas indicadores, sem token, entrada arbitrária, reserva, escrita ou transporte.
3. Em mudança aprovada separadamente, exercitar o diálogo e cancelamento com barreira obrigatória anterior à reserva e ao provedor. Verificar expiração, troca de audiência e confirmação repetida. Revalidar escritores, isolamento, campanhas e travas. Auditoria e decisão de Leandro para qualquer desbloqueio. Primeiro envio real exige outra autorização.

## A5.6.2 — Encerramento do inventário de acessos alternativos

- Enviar notificações somente pelo painel administrativo PWA autorizado, com MFA, no domínio canônico da marca e para o envio expressamente aprovado. É proibido enviar diretamente pelo painel OneSignal, pela API do provedor, por scripts ou por automações fora do fluxo autorizado. A suspensão dos envios nas outras 11 marcas continua até a replicação autorizada.
- Intervir por SQL em `push_campaigns` ou `push_dispatch_locks` somente para reconciliação autorizada, com evidências e registro da decisão. Usar o [roteiro de reconciliação](docs/PUSH_COLLECTIVE_PROPOSAL.md), preservar a trava diante de resultado incerto e evitar reenvio automático.
- É proibido promover deployments do BigPix anteriores à A4.10 ou fazer rollback para eles. O risco residual dos builds legados é reativar a rota sem reserva por troca do destino de Production. A evidência de SSO dos três builds do diagnóstico HMAC é distinta da amostra de um build anterior à A4.10. [Inventário do diagnóstico HMAC](docs/AUDIT_REPORT.md#inventário-de-exposição-residual-em-15122026)
- `app-big-eight.vercel.app` é o domínio alternativo `.vercel.app` de Production cadastrado na criação do projeto, em 22/06/2026, sem redirecionamento ou branch específica. Em 15/12/2026, ele apontava para o mesmo deployment READY e SHA de `pwa.app-bigpix.com`. O GET anônimo em `/admin` retornou 307 para `/admin/login` da aplicação nos dois domínios. A rota de envio exige a origem canônica e o coletivo permanece bloqueado. A busca no repositório encontrou o alias apenas em registro de auditoria. O alias também está ausente como tenant e URL pública em `app_settings`. Nenhuma dependência operacional foi identificada no escopo examinado. [Domínios do projeto](https://vercel.com/moline/app-big/settings/domains) · [Deployment ativo](https://vercel.com/moline/app-big/8viEY1bRWwncBBaHz2VC7iiMt8co)
- Leandro informou a remoção dos acessos CETEC no OneSignal e na equipe do Supabase. A conferência em leitura encontrou um administrador e zero convites no OneSignal, um proprietário na equipe Supabase e nenhuma conta CETEC nessas listas. A conferência anterior do GitHub confirmou somente `Leandroctr` com acesso direto ao `app-big`, zero convites e zero chaves de deploy. Os escopos dos GitHub Apps ficaram parcialmente verificados. [Equipe OneSignal](https://dashboard.onesignal.com/organizations/fb0f3a27-3751-465b-b90e-f9a3c175278a/team) · [Equipe Supabase](https://supabase.com/dashboard/org/yvjujybicuukbmuqhbzz/team) · [Acessos GitHub](https://github.com/Leandroctr/app-big/settings/access)
- No inventário da A5.6.2, o papel PostgreSQL `auditor_ro` ainda tinha `LOGIN` e `CONNECT`, sem sessões, `BYPASSRLS` ou outros papéis concedidos a ele. Os grants de leitura examinados em `push_campaigns`, `push_subscriptions`, `app_settings`, `admin_users` e `admin_tenant_access` estavam sujeitos à RLS, sem policy aplicável ao papel. O catálogo também indicava ausência de privilégios para ler `push_dispatch_locks`, escrever nas tabelas examinadas ou executar as três RPCs de reserva. O acesso à equipe Supabase é independente desse papel. A A5.8.1 desabilitou o login e preservou o papel e os grants. [Projeto PWA-WL](https://supabase.com/dashboard/project/myivwdbnpbuooncehwds)
- Os privilégios de `postgres`, de `service_role` no banco compartilhado e do administrador OneSignal são capacidades administrativas deliberadas, sujeitas às regras acima. A configuração `service_role` server-side tem alcance transversal. As rotas legadas das outras 11 marcas seguem a proibição de envio. O inventário de replicação deve retomar os escopos restantes dos GitHub Apps e os consumidores externos ainda sem comprovação. A inclusão automática de committers no time Vercel fica como revisão opcional.
- **Parecer de Claude na A5.6.2: GO para homologação controlada, sem disparos reais.** Os encerramentos da A5.7 e da A5.8 estão registrados abaixo. A autorização posterior de Leandro para a ativação exclusiva do BigPix está registrada na A5.9.2.

## A5.7 — Homologação local da confirmação coletiva

- **A5.7.1.** No SHA `9f2dc78d710e4fe085a8804412c245c5e09eb68c`, passaram 40 testes de proteção de push e 14 cenários de interface no Chrome. Foram exercitados diálogo e dados da campanha, cancelamento, confirmação expirada ou desatualizada, mudança de audiência com a mesma contagem, duplicidade e mensagens de falha. O ensaio identificou que Enter era bloqueado nos botões de preparação e confirmação.
- **A5.7.2.** Enter voltou a ativar os botões em foco. O formulário cancela a submissão implícita, o diálogo abre com foco em **Cancelar** e a repetição de Enter é bloqueada no formulário e no diálogo. A confirmação exige uma nova ativação. Passaram 41 testes de proteção de push e 17 cenários automatizados no Chrome, incluindo a repetição simulada durante e após a preparação, a proteção contra cliques duplicados e o teste individual. A verificação manual no Chrome também confirmou Enter nos campos e nos botões, Espaço e Esc.
- As duas etapas usaram respostas sintéticas em memória, com zero reservas reais, escritas de campanhas ou chamadas ao OneSignal. O coletivo ficou bloqueado durante a homologação.
- **A5.7.3 — encerramento técnico.** O [PR #33](https://github.com/Leandroctr/app-big/pull/33) foi integrado na `main` em `de63691f0a49ce083a4bdfe4c49a1332e9684b7c`. A [CI da main](https://github.com/Leandroctr/app-big/actions/runs/49638069580), a publicação automática e as verificações públicas foram aprovadas.
- **Validação visual de Leandro.** Após o merge da A5.7.3, Leandro aprovou visualmente a abertura do diálogo e o foco inicial em **Cancelar**. O comportamento de Esc foi validado nos testes locais. A homologação visual anterior do bloqueio coletivo no Admin Premium BigPix foi aprovada por Leandro antes da A5.5.1.

## A5.8 — Encerramento do acesso residual e da reconciliação

- **A5.8.1.** Aplicado `ALTER ROLE auditor_ro NOLOGIN;` no PWA-WL. O papel de OID `18131` tinha zero sessões antes e depois. A comparação do catálogo confirmou `rolcanlogin` de `true` para `false`, com os demais atributos, vínculos e privilégios preservados. [Projeto PWA-WL](https://supabase.com/dashboard/project/myivwdbnpbuooncehwds)
- **Auditoria conclusiva.** A reconciliação administrativa foi aprovada e recebeu GO para preparar a liberação exclusiva do BigPix. Enquanto o resultado ou o proprietário não puder ser comprovado, preservar a reserva e escalar. Liberar pela RPC somente após a persistência e a auditoria do resultado definitivo. [Roteiro de reconciliação](docs/PUSH_COLLECTIVE_PROPOSAL.md#reconciliação-administrativa-de-campanhas-reais--procedimento-futuro)

## A5.9.1 — Preparação da liberação coletiva

O painel e a rota de envio consultam a mesma política server-side. Apenas `PUSH_COLLECTIVE_ENABLED=true` com `VERCEL_ENV=production` permite preparar e confirmar campanhas coletivas. O valor precisa ser exatamente `true`, em minúsculas e sem espaços. A ausência da variável, qualquer outro valor ou qualquer ambiente fora de Production mantém o bloqueio. MFA, tenant, origem canônica, HMAC, reserva por App ID, idempotência e reconciliação continuam sendo exigidos no fluxo existente.

1. **Ativar com autorização específica.** Conferir o SHA aprovado, o alias canônico e o App ID do piloto conforme o roteiro operacional. Configurar `PUSH_COLLECTIVE_ENABLED=true` apenas no ambiente **Production** do projeto Vercel [moline/app-big](https://vercel.com/moline/app-big). Usar uma variável do projeto, sem compartilhá-la com outras marcas ou ambientes. O código continua neutro por marca.
2. **Publicar e verificar.** Gerar um novo deployment de Production do código aprovado. Confirmar estado `READY`, SHA e alias `pwa.app-bigpix.com`. Conferir com MFA que o painel do BigPix oferece a preparação coletiva. Fazer a conferência sem confirmar uma campanha e manter Preview bloqueado. A ativação técnica exige autorização distinta de qualquer envio real.
3. **Desativar com autorização específica.** Remover `PUSH_COLLECTIVE_ENABLED` de Production ou defini-la como `false` no projeto BigPix. A mudança exige um novo deployment de Production do código aprovado. Confirmar que o novo deployment está `READY`, corresponde ao SHA aprovado e atende o alias oficial `pwa.app-bigpix.com`. Verificar com MFA nesse alias que o controle coletivo está desabilitado no painel.
4. **Preservar operações em andamento.** A desativação não interrompe operações que já começaram. Acompanhar essas execuções e manter suas reservas até a conclusão ou a reconciliação pelo roteiro aprovado. Conferir que deployments antigos com a configuração coletiva habilitada não atendem o fluxo de envio. Qualquer promoção ou restauração de um desses deployments exige revisão e autorização específicas.

[Variáveis de sistema da Vercel](https://vercel.com/docs/environment-variables/system-environment-variables#vercel_env) · [Aplicação de alterações a novos deployments](https://vercel.com/docs/environment-variables/managing-environment-variables)

## A5.9.2 — Integração e ativação exclusiva do BigPix

- O [PR #34](https://github.com/Leandroctr/app-big/pull/34), HEAD `e167f7f7b2c1d076bff19123e7ce4e5e59b2e951`, foi integrado por merge commit em `623568e7d52430d480e90d2268ba69b74b3bd317`. A [CI da main](https://github.com/Leandroctr/app-big/actions/runs/49654123123) passou. O [primeiro deployment](https://vercel.com/moline/app-big/EiTbK6yxZf7JhqRgahFExLC21Z5L), `dpl_EiTbK6yxZf7JhqRgahFExLC21Z5L`, chegou a `READY` no alias oficial com o coletivo bloqueado pela ausência da variável.
- Após confirmar zero campanhas coletivas pendentes e zero reservas ocupadas, `PUSH_COLLECTIVE_ENABLED=true` foi configurada exclusivamente em Production de `moline/app-big`. A [republicação do mesmo SHA](https://vercel.com/moline/app-big/9cvx2sQc6bqRFd8zUYUuuP4dUG9f) gerou `dpl_9cvx2sQc6bqRFd8zUYUuuP4dUG9f`, `READY` no alias `pwa.app-bigpix.com`. O painel com MFA mostrou **Enviar para todos** habilitado. O [Preview do PR](https://vercel.com/moline/app-big/GYJxCBfMF8drMXj7pnSnWjopctsn) permaneceu bloqueado.
- A referência de retorno autorizado é [`dpl_BBtS8cCSXbMpMrd1RanmthCDg89d`](https://vercel.com/moline/app-big/BBtS8cCSXbMpMrd1RanmthCDg89d), SHA `de63691f0a49ce083a4bdfe4c49a1332e9684b7c`, com o coletivo bloqueado. Nenhum retorno foi executado.

## A5.9.3 — Encerramento da homologação coletiva do BigPix

- Em 15/12/2026, às **18:46 BRT**, Leandro realizou pessoalmente o primeiro disparo coletivo real, **BIGPIX**, e confirmou o recebimento no iPhone.
- O [Supabase PWA-WL](https://supabase.com/dashboard/project/myivwdbnpbuooncehwds) registrou uma única campanha coletiva no intervalo consultado, ID `4b1cee37-4fa6-4829-b35c-a2d95889e791`, com **88 destinatários selecionados**, estado `sent` e horário de aceite **18:46:12 BRT**. A trilha administrativa registrou `push.partial`, com HTTP 200, aceite do provedor e persistência confirmados, no deployment ativo. A reserva foi liberada às **18:46:13 BRT** e ficou com versão `1` e sem proprietário. A consulta encontrou zero campanhas coletivas pendentes e zero reservas ocupadas no App ID.
- O [relatório do OneSignal](https://dashboard.onesignal.com/apps/b80a63c6-6c72-4852-ab2d-64d8bd3236ce/push/1f1ac466-6c73-4883-997b-8bbc3b0ef33c) confirmou uma única mensagem da API no horário da homologação. O painel do provedor mostrou **80 envios**, **40 entregas** e **40 inscrições canceladas** no momento da consulta. O ID da mensagem corresponde ao registro no Supabase, sem duplicidade nos dois históricos no intervalo conferido.
- **A5.9 encerrada para o piloto BigPix.** O envio coletivo segue habilitado exclusivamente em Production do BigPix. As outras 11 marcas e Preview permanecem fora da liberação. A conferência foi somente de leitura e não iniciou outro disparo ou replicação.

## Landings, GA4 e coletor

- [Landings](https://github.com/Leandroctr/pwa-install-landings) main `0e2f3527a54c9d2ae9d72aee7cc828a35cf82885` após [#42](https://github.com/Leandroctr/pwa-install-landings/pull/42) corrigir cinco destinos. Os 12 projetos Vercel associados indicam esse SHA. [BigPix](https://apkbig.online/) em moline/pwa-install-landings-bigpix, `dpl_324swLaNjEy5M8M13Y32Yi6X7XwH`. Referência histórica anterior de landing `dpl_H61xwjT7YrV3daAusDmz5ebmo19t`, revalidar antes de considerar retorno.
- [#39](https://github.com/Leandroctr/pwa-install-landings/pull/39) integrou a implementação GA4 `ef055e48b6a78e808e5d48b4a70615943ca32312` em `278353fa64f21cf486c9314fa3176ce833172771`. [#41](https://github.com/Leandroctr/pwa-install-landings/pull/41) reverteu com `b67b47a` em `229b9f8`. [#40 Draft](https://github.com/Leandroctr/pwa-install-landings/pull/40) na branch `feat/v24-ga4-landings` HEAD `07cf94ee71da4f3a4c3bc7db949591ca875a831f` preserva a árvore anterior. **O diff de três pontos atual só inclui docs/WHITE_LABEL_OPERATIONS.md. Integrar isoladamente o PR #40 não restaura a implementação do GA4.** Quando autorizado, revisar a diferença do merge #39 contra seu primeiro pai, reaplicar apenas a funcionalidade revisada sobre main vigente preservando #42 e testar os 12 destinos. Não substituir a árvore atual pela antiga.
- Claude avaliou por simulação a reversão do commit `b67b47a74f0ccc6589801a141ef45ebcaf9dff67` como alternativa de recuperação futura do GA4. Antes de qualquer execução dessa reversão, conferir novamente a `main` vigente das landings, simular novamente a reversão sobre essa base, revisar o diff resultante, comprovar a preservação integral das correções do PR #42 e validar os 12 destinos. A execução exige auditoria independente e autorização de Leandro. Nenhuma reversão foi executada na A5.4.6.1.
- GA4 permanece inativo. Admin tem leitura agregada server-side. Pendentes autorização, consentimento na landing, propriedade e stream Web por marca, host e fuso correspondentes, identidade Viewer restrita, configuração `GA4_ADMIN_*` segundo [manual](docs/ADMIN_PREMIUM.md), validação dos eventos consentidos e cobertura de `install_click` antes de calcular taxas. Google Ads depende de elegibilidade. Não ativar no PWA ou importar segredos. Não criar banner nesta etapa.
- [Coletor próprio](https://github.com/Leandroctr/pwa-analytics) suspenso no SHA `abaa7a693b74a8a3e3cc0ca209cdcbae2c243eaf`. O registro anterior indica Vercel pwa-analytics-staging pausada e Supabase homônimo existente. Não reutilizar, apagar ou retomar sem autorização. O roteiro local antigo de recuperação do coletor não está versionado. Se houver retomada desse projeto suspenso, reconstruir e auditar o roteiro com base no repositório e inventário autorizado, sem copiar arquivos privados.

## Inventário de portabilidade de 14/12

- [Base oficial](https://github.com/Leandroctr/pwa-white-label-base) main `7e7ac34b059e68929e2bb669167344015122c661`, sem clone local identificado em C:\Projetos. Congelamento anterior `white-label-v2.3.0` na base e landings. Nenhuma replicação V2.4 executada.
- Antes do checkpoint, checkout principal limpo em `fix/v24-push-dispatch-locks` no HEAD do #28, árvore igual à main remota. Main local `9d8ff63` atrasada 22 commits. A referência local recovery/v24-sprint02 aponta a `fbfc683bc148dcf85e95613cab2743b523b78947`, ancestral de origin/main. Todas as branches locais válidas dos clones conferidos têm seus commits no GitHub. Não depender dos nomes locais.
- Em pwa-analytics-research, app-big de pesquisa em `6608e6b` atrasado 36 commits. Clone pwa-install-landings com HEAD inválido, apenas .git e commit recuperável já em main remota. Não usar. Clone verificado em #40 sincronizado, main local `8c73e86` atrasada 26 commits. Worktree temporária de smoke limpa no merge #39, já no histórico remoto. pwa-analytics main sincronizada. Não apagar ou resetar clones.
- Sem alterações rastreadas ou arquivos não rastreados pendentes nos checkouts válidos verificados. Capturas, .preview-tools, scripts locais de fixtures e navegador, arquivos de sessão, .local, .tools, caches e dependências ignoradas ficam na máquina de origem. Não são necessários para retomar a V2.4. Os registros históricos privados não constituem backup portátil. Não copiar cookies, perfis ou configurações privadas. Usar os scripts versionados e as evidências resumidas aqui.
- Inventário GitHub e alvos Production Vercel em leitura. Prefixos abaixo coincidem entre main e alvo por repositório. É uma fotografia de versões, sem atestar paridade funcional, tráfego ou homologação V2.4 das demais marcas.

| Projeto | SHA | Projeto | SHA |
| --- | --- | --- | --- |
| app-big | 571795c | app-megabingo7 | 7d48844 |
| app-obapremios | 4f318e8 | app-premiosaovivo | 35fe337 |
| app-pixkeno | 472a8b0 | app-superkeno | 7da4ef6 |
| app-porto | 10a7683 | app-bingoimperial | f5f2570 |
| app-bolada | f301f70 | app-fanaticos | 78de053 |
| app-bingonacional | d8eb378 | app-milhardanet | dec5712 |
| pwa-bingonacional | 07a6933 | | |

Outros repositórios encontrados com prefixo pwa incluem pwa-apache e pwa-bporto. Não inferir inclusão no lote apenas pelo nome. Confirmar inventário da base e associação de projetos antes de replicar.

**Encerramento da validação HMAC** — homologação humana aprovada na A5.5.3. Retirada integrada na A5.5.4 pelo PR #31, com HTTP 404 no domínio oficial. O coletivo estava bloqueado na A5.5.4. A ativação e o envio homologado constam das seções A5.9.2 e A5.9.3.
