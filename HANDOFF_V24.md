# Handoff White Label V2.4 — 14/12/2026

## Estado vigente — piloto BigPix

Nenhum aplicativo está em produção comercial. Para desenvolvimento, preparação e homologação técnica, usar exclusivamente Production da Vercel e o Supabase PWA-WL existentes. Não criar staging, bancos paralelos ou ambientes separados. Usar somente dados controlados e operações identificáveis em testes autorizados. Preservar CETEC, isolamento, credenciais, dados e demais marcas. Todo envio real exige autorização específica.

- A3.2 e A3.4 publicaram o Admin Premium e a frase de instalação. A4.7 homologou a métrica agregada de inscrições Push ativas. Quantidades são dinâmicas.
- A4.9.1 teve aprovação independente para publicar a proteção, com teste individual condicionado e coletivo bloqueado. A4.10 integrou o PR #27 na main `51067bf4275ab368e6a9f77b919e975b5a05bca7`. A5.2 configurou o aparelho autorizado e republicou o mesmo SHA em `dpl_xTwdm31RXGxpEw2ViWR7JwdqtwYn`, moline/app-big, pwa.app-bigpix.com.
- A5.3 foi homologada por Leandro no iPhone com aplicativo fechado, despertar, tela bloqueada e abertura por toque. Testes 04 e 06 tiveram uma entrega, um clique e CTR de 100% após atualização. Sem correção de cliques. Os 403 históricos não se repetiram e sua causa continua indeterminada.
- A5.4.1 identificou 21 campanhas BigPix, nenhuma em aberto e 17 tenants. A leitura da A5.4.2 confirmou os cinco pares de domínios da mesma marca e App ID, sem alterar registros.
- Após a auditoria independente, a decisão aprovada na A5.4.2 substituiu o índice parcial por [trava por aplicativo](docs/PUSH_COLLECTIVE_PROPOSAL.md). Código e migration preparados para revisão. A migration e a concorrência real aguardam autorização. Sem liberação coletiva, merge ou publicação deste checkpoint. A auditoria anterior não aprova automaticamente o novo HEAD.

## Histórico anterior — referências de ambiente superadas

## Ponto de parada

Caminho B aprovado pelo responsável. A identidade visual do Admin Premium BigPix foi aprovada. A implementação local da Sprint 02 foi recebida e aprovada como ponto de parada. A homologação funcional segue pendente.

- Notebook MKT, PC545. Checkout C:/Projetos/app-big-admin-premium.
- Remote: https://github.com/Leandroctr/app-big.git. Branch local: feat/v24-admin-premium.
- Baseline da main usado no checkout: 6608e6b8dac4964e25489050018d4ca34d4f8c38. O commit que contém este arquivo é o ponto de retomada.
- Prévia aprovada: scripts/admin-premium. Implementação funcional: app/admin e componentes/consultas administrativos documentados em docs/ADMIN_PREMIUM.md.
- Capturas desktop e mobile: C:/Projetos/app-big-admin-premium-sprint02-capturas/capturas.zip. A referência local usada para a versão funcional foi http://127.0.0.1:4176/admin/login.

## Validação e retomada do admin

- Aprovados 177 testes nas nove suítes locais: segurança (11), autenticação (23), upload (22), push hardening (8), PWA (70), schema baseline (8), auditoria administrativa (13), inscrições push (7) e governança de CI (15). Lint, typecheck e build passaram. npm audit registrou zero vulnerabilidades conhecidas.
- O Chrome verificou desktop e mobile com fixtures locais, incluindo dados agregados, guardas e confirmação de envio. Nenhuma notificação real foi enviada. A implementação consulta o Supabase do tenant para registros, períodos, sincronizações, campanhas e evolução diária.
- Suítes puladas por exigirem Supabase real, ainda pendentes em ambiente isolado autorizado: npm run test:auth:real (RUN_REAL_ADMIN_AUTH_TESTS=1) e npm run test:push-subscriptions:real (RUN_REAL_PUSH_SUBSCRIPTION_TESTS=1). Usar somente credenciais e dados de homologação.
- Confirmar a liberação definitiva de segurança da V2.3 e concluir a homologação autenticada do Admin Premium antes de qualquer publicação.
- OneSignal agregado, incluindo inscrições Web Push ativas, permanece pendente. GA4 e Google Ads também permanecem pendentes. Google Ads depende da elegibilidade de cada marca.

## Coletor próprio

O coletor e a homologação HTTP permanecem suspensos. Preservar Leandroctr/pwa-analytics no SHA abaa7a693b74a8a3e3cc0ca209cdcbae2c243eaf e as evidências da Sprint 03.6.

- Vercel: pwa-analytics-staging na equipe moline está pausado.
- Supabase: pwa-analytics-staging, ref uioqwtbhwctajejysfvw, continua ativo. A exclusão depende de autorização específica.
- Procedimento de reconstrução: C:/Projetos/pwa-analytics/.local/recovery-caminho-b/RECUPERACAO.md.

## Encerramento da Sprint 03 — 08/12/2026

O responsável avaliou o Admin Premium C2/C3 e aprovou definitivamente a identidade visual. Esta aprovação encerra o redesign local. A homologação autenticada e a liberação definitiva da V2.3 seguem como condições para publicação.

- Branch `feat/v24-admin-premium`. A referência `recovery/v24-sprint02` preserva `fbfc683bc148dcf85e95613cab2743b523b78947`. A sincronização local integrou `origin/main` em `f949bb9557732428d39dc8db737b3721159fd983` em commit separado do redesign.
- A sincronização trouxe o cabeçalho `Cache-Control: no-store` em `app/api/settings/route.ts` e `cross-spawn` 7.1.2 em `package-lock.json`. O redesign reutiliza as guardas, a API de push, as consultas por tenant e os indicadores existentes.
- Foram reexecutados 177 testes locais, lint, typecheck e build. Os relatórios locais de acessibilidade e a varredura Gitleaks estão resumidos em `docs/ADMIN_PREMIUM.md`. A auditoria npm de produção retornou zero alertas. A auditoria completa registrou um alerta baixo em `minimatch` transitivo de desenvolvimento, com o lockfile oficial preservado.
- Pendências operacionais: `test:auth:real`, `test:push-subscriptions:real` e homologação autenticada.
- Etapas futuras: indicadores agregados OneSignal, Google Analytics 4, Google Ads condicionado à elegibilidade, busca, seletor de marcas e visualização da trilha de auditoria.
- A exclusão do Supabase Analytics staging permanece condicionada a autorização específica. O coletor próprio continua suspenso.

## Conclusão da homologação — Sprint 04.2

- `test:auth:real` passou 33/33 sem skips. O caso de payload inválido retornou HTTP 400 com configuração sintética do OneSignal. O HTTP 503 anterior vinha da ausência de configuração no ensaio. O transporte externo foi bloqueado no processo de teste.
- `test:push-subscriptions:real` passou 13/13 sem skips na Sprint 04.1 sobre o mesmo baseline do staging. A Sprint 04.2 preservou esse resultado e não alterou código ou schema.
- A homologação usou os tenants sintéticos do `pwa-analytics-staging`. A migration `20261208144339_admin_premium_sprint04_isolated_baseline`, o procedimento de limpeza e as evidências estão em `docs/ADMIN_PREMIUM.md`.
- A rodada no Chrome confirmou ativação, dashboard e identidade dos dois tenants, indicadores do banco sintético, indisponibilidade sob falha controlada, persistência dos temas e confirmação de push com transporte bloqueado.
- O `vercel.json` desabilita o deploy automático exclusivamente para `feat/v24-admin-premium`. A leitura local da regra confirma que `main` e demais branches ficam fora do bloqueio. A confirmação efetiva na Vercel depende do primeiro push autorizado.
- A liberação definitiva da V2.3 continua como condição para publicação. O coletor próprio permanece suspenso.

## Indicadores OneSignal — Sprint 06.1

A implementação está consolidada localmente. O App ID público dos settings do BigPix coincidiu com o identificador Web Push anunciado pelo deploy. Na A4.6, a definição aprovada para Inscrições Push ativas abrange todas as plataformas Push da marca. Estoque ativo, entregas, cliques, CTR e janela efetiva aguardam validação agregada no deployment definitivo, em homologação controlada e autorizada.

A chave existente permanece no runtime de Production da Vercel. A App API Key documentada pelo OneSignal também autoriza operações de escrita no app, por isso o ensaio não recebeu uma chave temporária. Mantenha `ONESIGNAL_ADMIN_METRICS_ENABLED` desabilitado até a confirmação da fonte. O histórico e os resultados das 183 verificações locais estão descritos em `docs/ADMIN_PREMIUM.md`.

## Leitura agregada GA4 — Sprint 08

O Analytics do Admin Premium passou a consultar a Data API exclusivamente no servidor, após a guarda de tenant. A configuração vincula a identidade Viewer ao ID numérico de propriedade, stream Web e host da landing. O piloto local usa respostas sintéticas. A ativação real depende da criação autorizada da propriedade e do stream BigPix, da identidade restrita à propriedade e da confirmação dos eventos consentidos. A taxa de intenção usa o evento-chave oficial apenas quando houver cobertura comprovada.

As variáveis, as métricas e os limites da integração estão em `docs/ADMIN_PREMIUM.md`.

## Estado oficial da V2.4 após o revert de 09/12/2026

**Desenvolvimento funcional concluído. Admin do piloto BigPix publicado com agregados indisponíveis.** O arquiteto emitiu parecer independente e o responsável aprovou os HEADs `cc99e65cb23be239e2ee1d66aa355e3e28bfe8be` e `ef055e48b6a78e808e5d48b4a70615943ca32312`. A configuração, a homologação comercial e a análise dos agregados OneSignal e GA4 foram delegadas. A publicação controlada preserva a separação entre disponibilidade técnica, lançamento comercial e certificação CETEC.

| Escopo | Branch e revisão funcional | Evidência |
| --- | --- | --- |
| Admin Premium | `feat/v24-admin-premium` · `ec254402d535c30687c45bf641e17dee4e689d1b` | [PR #20](https://github.com/Leandroctr/app-big/pull/20) · [CI](https://github.com/Leandroctr/app-big/actions/runs/48120280878) |
| Landings | `07cf94e` | [PR #40 (rascunho)](https://github.com/Leandroctr/pwa-install-landings/pull/40) |

O congelamento V2.3 foi registrado na [Base oficial](https://github.com/Leandroctr/pwa-white-label-base/tree/white-label-v2.3.0) e nas [Landings](https://github.com/Leandroctr/pwa-install-landings/tree/white-label-v2.3.0). O aceite temporário das credenciais históricas exige manter a contenção, reavaliar o risco em 10/12/2026 e confirmar a janela reservada de 16/12/2026. A rotação exige autorização específica. O registro histórico CETEC tem corte de 17/09/2026 e cobre os seis PWAs originais.

| Origem publicada | SHA na main | Deployment ativo | CI integrada |
| --- | --- | --- | --- |
| [Admin BigPix](https://pwa.app-bigpix.com/admin) | `9d8ff635ef2ed10b20f404f30e36c26d543cec50` | `dpl_8RYZ4SeSCkD5VcbXCgye3P4Yhoju` | [CI](https://github.com/Leandroctr/app-big/actions/runs/48124043046) |

Os redeploys da chave OneSignal substituíram o deployment anterior `dpl_Ey7mr64XrWKJhX9PD3ZNHvjbKKSe`.

O smoke HTTP do Admin conferiu identidade BigPix, Central, settings com no-store, manifest, worker, cabeçalhos e redirecionamento anônimo de rotas administrativas para o login. Login autenticado em Production, MFA/AAL2 e teste físico do dispositivo ficam sem evidência nova neste deployment. As evidências anteriores dos dois tenants sintéticos permanecem vinculadas à homologação de staging.

Em 09/12/2026, o [PR #41](https://github.com/Leandroctr/pwa-install-landings/pull/41) reverteu o merge `278353f` do [PR #39](https://github.com/Leandroctr/pwa-install-landings/pull/39) com o commit de revert `b67b47a` e o merge `229b9f8`. As 12 landings, incluindo a [landing BigPix](https://apkbig.online/), servem uma árvore idêntica à de `06a76ee2da5c780f649b2363f8bd33d0a6a633bd`. A V2.4 das landings está preservada no [PR #40](https://github.com/Leandroctr/pwa-install-landings/pull/40), em rascunho no commit `07cf94e`, aguardando o fim da correção de domínios.

Deployments anteriores registrados para rollback do BigPix. Admin `dpl_FQhsenwAmDuM6yAAdUC9wWQCWHDS` e landing `dpl_H61xwjT7YrV3daAusDmz5ebmo19t`.

Para retomar em outro computador, clone [app-big](https://github.com/Leandroctr/app-big) e [pwa-install-landings](https://github.com/Leandroctr/pwa-install-landings), rode `git fetch origin` e confira HEAD, base, CI e revisões nos dois PRs. Compare as origens e os deployments ativos em `moline` com o inventário da esteira e registre os IDs para rollback. Obtenha revisão independente e aprovação humana no HEAD exato antes de integrar. O piloto abrange somente o Admin BigPix em https://pwa.app-bigpix.com/admin e a landing em https://apkbig.online/. O repositório compartilhado das landings exige conferir a cobertura de publicação e regressão dos 12 aliases.

O procedimento das integrações está em [ADMIN_PREMIUM.md](docs/ADMIN_PREMIUM.md) e no [manual das landings](https://github.com/Leandroctr/pwa-install-landings/blob/07cf94e/docs/WHITE_LABEL_OPERATIONS.md). Preserve a chave OneSignal em Production e mantenha as integrações desabilitadas até a ativação autorizada. O coletor próprio segue suspenso e a exclusão do Supabase Analytics staging exige autorização específica.
