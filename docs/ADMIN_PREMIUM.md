# Admin Premium funcional — Caminho B

A5 encerrada. O BigPix homologou o envio coletivo real na A5.9.3. Somente o painel canônico do BigPix em Production, com MFA e autorização específica de Leandro para cada disparo, pode ser usado para teste individual ou coletivo. Preview segue bloqueado e as outras 11 marcas aguardam a replicação. Consulte o [checkpoint e o procedimento operacional](../HANDOFF_V24.md).

O App Router em /admin usa o layout da prévia aprovada e mantém os guards existentes. Notificações e Clube VIP são seções do mesmo entry point protegido; as páginas de configurações e de administradores mantêm seus guards. A recuperação mantém a emissão de links com o administrador responsável e usa a redefinição existente.

A identidade administrativa é obtida de getAppSettings(), com vínculo ao tenant configurado, imagens oficiais vinculadas ao app-assets ou ativos locais BigPix aprovados. Erro no ativo preserva o nome da marca. A confirmação de envio usa o nome e o logo, com estimativa de registros elegíveis, e chama a mesma API de envio após confirmação.

As contagens usam created_at e datas de America/Sao_Paulo. Sincronizações recentes usam last_seen_at e contam registros sincronizados nas últimas 24 horas. O histórico mostra até dez campanhas. Falha de consulta é apresentada como indisponível. Inscrições Web Push ativas e adesão ao Clube VIP dependem de fontes que ficam fora desta sprint.

Na V2.4, os testes de integração autorizados usam o PWA-WL existente, conforme AGENTS.md. Sem credenciais, a identidade BigPix local pode ser conferida com NEXT_PUBLIC_PUBLIC_URL=https://pwa.app-bigpix.com e NEXT_PUBLIC_APP_NAME=BigPix, e o fluxo protegido direciona ao login. A prévia estática aprovada permanece em scripts/admin-premium.

## Encerramento — 04/12/2026

A identidade da prévia foi aprovada e a implementação local foi aceita como ponto de parada. O checkout no PC545 usa a branch feat/v24-admin-premium sobre o baseline 6608e6b8dac4964e25489050018d4ca34d4f8c38.

Validação registrada na Sprint 02: 177 testes aprovados, lint, typecheck, build e auditoria npm sem alertas. O Chrome verificou desktop e mobile com fixtures locais, incluindo guardas, indicadores e confirmação de envio. As fixtures e as capturas ficaram fora do código funcional. O ZIP com 20 capturas está em C:/Projetos/app-big-admin-premium-sprint02-capturas/capturas.zip.

Pendências com Supabase real e isolado: npm run test:auth:real e npm run test:push-subscriptions:real. Ambas ficaram puladas. A homologação autenticada e a liberação definitiva da V2.3 precedem a publicação. Consulte HANDOFF_V24.md na raiz para a retomada.

## Sprint 03 — C2 e C3

A branch local parte de `fbfc683bc148dcf85e95613cab2743b523b78947`, preservado em `recovery/v24-sprint02`. A sincronização com `origin/main` em `f949bb9557732428d39dc8db737b3721159fd983` foi revisada e ficou em commit separado do redesign. Essa sincronização trouxe o `Cache-Control: no-store` em todas as respostas de `app/api/settings/route.ts` (`2f29089`), a atualização de desenvolvimento de `cross-spawn` 7.1.0 para 7.1.2 em `package-lock.json` (`b145008`) e o registro de segurança R-15. A matriz CETEC e o protocolo executivo foram consultados no checkout de referência verificado de `pwa-install-landings`.

Em 08/12/2026, o responsável aprovou definitivamente a identidade visual C2/C3 após avaliar o Admin Premium. A homologação autenticada e a liberação definitiva da V2.3 antecedem a publicação.

O painel usa C2 claro por padrão. O botão Modo escuro altera o tema imediatamente e grava apenas a preferência visual no cookie `admin_theme`, restrito a `/admin`. O layout lê a preferência no servidor, antes de renderizar. Plus Jakarta Sans e JetBrains Mono são servidas de `public/admin-fonts` com as licenças SIL OFL do pacote Fontsource Variable 5.3.1. A navegação passa do trilho lateral para uma barra inferior fixa abaixo de 640 px. O cabeçalho mantém a identidade da marca e o acesso à saída no mobile.

### Matriz de preservação

| Funcionalidade anterior | Implementação nesta sprint | Evidência |
|---|---|---|
| Login, MFA TOTP/AAL2, recuperação, redefinição e ativação | Rotas, ações e guardas existentes com o tema aplicado pelo layout administrativo. O indicador MFA é exibido no shell alcançado após as guardas AAL2. | Suíte de autenticação e acesso às telas no Chrome. Teste de AAL1/AAL2 com fixture. |
| Dashboard e inscrições | Total, hoje, 7 e 30 dias, evolução, campanhas e sincronizações em 24 h. A consulta e as datas permanecem por tenant. | Contagens e seleção de 7/30 dias verificadas no Chrome com fixture. |
| Notificações e histórico | Rota e listagem existentes. O Push rápido reutiliza o mesmo formulário, a estimativa por tenant e a confirmação com a marca de destino. | Requisição interceptada no Chrome. Campo inválido bloqueia revisão, Escape mantém o rascunho e confirmar dispara uma única requisição simulada. |
| Clube VIP | Seção protegida e estado da oferta. O fluxo público continua na base integrada. | Navegação no Chrome e suíte PWA. |
| Configurações, ativos e Splash | Formulário, prévias, uploads, remoção e gravação preservados. O Dashboard adiciona uma prévia passiva da identidade, com estado dos ativos e link para o formulário. O Splash legado é identificado por configuração. | Navegação e renderização no Chrome, inspeção do diff e suíte de upload. Gravação real em homologação pendente. |
| Administradores e permissões por marca | Menu condicionado à função e página protegida por `requireSuperAdmin()`. Formulários e APIs existentes. | Suítes de autenticação e auditoria. Bloqueio de acesso e ausência do menu confirmados no Chrome para perfil restrito simulado. |
| Saída | O mesmo POST protegido permanece acessível no trilho ou no cabeçalho mobile. | Inspeção do formulário e suíte de autenticação. |

Analytics individual apresenta as fontes pendentes e fica atrás da guarda de tenant existente. A integração de métricas individuais e o painel global exclusivo de `super_admin` continuam no roadmap da V2.4. Busca transversal, seletor de tenant e visualização de eventos de auditoria ficaram fora desta implementação. A trilha administrativa existente é coberta pela suíte de auditoria.

### Revisão visual local

Abra `http://127.0.0.1:4178/admin/login` para ver o login ou execute `powershell -ExecutionPolicy Bypass -File .preview-tools/sprint03.ps1 review` para abrir `http://127.0.0.1:4178/admin` em um perfil separado do Chrome com sessão simulada. A revisão usa apenas dados locais e bloqueia mutações no navegador, com exceção da saída. Capturas em `.preview-tools/sprint03-capturas`.

Se os servidores locais forem encerrados, mantenha em terminais separados, a partir da raiz:

```powershell
powershell -ExecutionPolicy Bypass -File .preview-tools/sprint03.ps1 fixture
powershell -ExecutionPolicy Bypass -File .preview-tools/sprint03.ps1 app
```

O segundo comando usa o build local já gerado. A fixture, os scripts auxiliares e as capturas são arquivos locais ignorados pelo Git.

### Validação e pendências

- No encerramento, lint, typecheck, build e as nove suítes locais foram reexecutados. Os 177 testes passaram.
- Chrome a 1440, 800 e 390 px. Temas, renderização inicial da preferência persistida, navegação, alvos de toque e confirmação de envio validados com fixture. O axe-core registrou zero violações nos recortes testados. A verificação complementar do campo de mensagem obteve contraste 17,66:1 no claro e 15,62:1 no escuro em desktop e mobile. As 16 capturas e relatórios ficam em `.preview-tools/sprint03-capturas.zip`.
- Auditoria npm de produção com zero alertas. A auditoria completa confirmou um alerta baixo (CVSS 3,7) em `minimatch`, dependência transitiva de desenvolvimento via `@typescript-eslint/typescript-estree`. O lockfile oficial foi preservado. [GHSA-3924-r96c-gp9w](https://github.com/advisories/GHSA-3924-r96c-gp9w)
- Gitleaks com saída redigida verificou os commits da integração, o commit preservado da Sprint 02 e o diff preparado do redesign, incluindo arquivos novos, com zero achados.
- `test:auth:real` ficou em skip e depende de Supabase de homologação autorizado.
- `test:push-subscriptions:real` ficou em skip e depende de Supabase de homologação autorizado.
- A aprovação visual, a homologação autenticada e a eventual declaração formal CETEC são etapas distintas.

## Sprint 04.1 — Ensaio no staging

O projeto `pwa-analytics-staging` recebeu os objetos do baseline do Admin Premium em uma migration aditiva. O schema `telemetry`, as migrations anteriores e o SSL Enforcement foram preservados. O ensaio usou dois tenants sintéticos e manteve as credenciais do staging apenas no processo local.

- `test:push-subscriptions:real`: 13 cenários aprovados, incluindo isolamento entre tenants, rate limit e restrições de escrita.
- `test:auth:real`: 32 cenários aprovados e um falhou, sem skips. Passaram MFA/AAL2, recuperação no Supabase Auth, permissões, revogação, upload e encerramento de sessão. O teste da API de push esperava HTTP 400 para payload inválido e recebeu HTTP 503 porque a chave OneSignal estava ausente no ambiente de ensaio.
- A homologação autenticada em navegador permanece aberta para ativação, dashboard com dados reais de staging, identidade, indisponibilidade e confirmação de push. O ensaio não disparou notificações nem enviou e-mails a usuários reais.
- Após o ensaio, o staging registrou zero contas Auth, administradores, concessões, inscrições, campanhas e objetos Storage. Os registros de auditoria foram preservados.
- O `vercel.json` prepara `git.deploymentEnabled` exclusivamente para `feat/v24-admin-premium`. O escopo foi verificado localmente. A aplicação da regra pela integração Git será observável somente após o primeiro push autorizado.

### Migration e limpeza do staging

A revisão `20261208144339_admin_premium_sprint04_isolated_baseline` foi aplicada somente no ref `uioqwtbhwctajejysfvw`. Ela deriva do `supabase/schema.sql` no commit `b706952243f966ff211e194d7b35f09a717823c5`. O provisionamento criou as tabelas administrativas, settings e push em `public`, o schema `cetec_security`, os RPCs de rate limit, os controles de acesso e o bucket `app-assets`. O SQL aplicado conserva RLS e grants do baseline e omite a remoção de policies legadas, a substituição de RPCs e a atualização de um bucket preexistente. A execução pressupôs que esses objetos ainda não existiam.

Na limpeza de uma rodada, encerre o processo local, revogue as sessões de teste, remova os usuários Auth e administrativos criados e confira as concessões dependentes. Remova pelo Storage API os objetos da rodada e limpe inscrições, campanhas e contadores criados pelo ensaio usando as referências sintéticas. Preserve a trilha append-only. Os tenants `premium-a.invalid` e `premium-b.invalid` podem permanecer como configuração de homologação. Mantenha as chaves já existentes do staging em memória durante a rodada e descarte o ambiente do processo ao encerrar.

Para reconstruir o ambiente do Admin em um staging descartável autorizado, confirme a ausência de colisões com os objetos acima antes do provisionamento aditivo. Uma futura retirada do baseline nesse projeto exige revisão específica das dependências, das evidências a preservar e dos objetos criados por essa migration. Preserve `telemetry`, o histórico de migrations, o procedimento de recuperação do coletor suspenso e SSL Enforcement.

### Evidências finais da Sprint 04.2

- A suíte real de autenticação passou 33/33, sem skips. O payload inválido de push retornou HTTP 400 após fornecer configuração sintética. O caso anterior de HTTP 503 foi reproduzido sem chave de provedor na Sprint 04.1. A lógica da aplicação permaneceu na revisão aprovada. Mantém-se a evidência da Sprint 04.1 de 13/13 na suíte real de inscrições.
- O Chrome completou a ativação por callback de link administrativo, definição de senha, login e MFA/AAL2 nos dois tenants. O dashboard de A exibiu um registro e a campanha de A. O de B exibiu dois registros nos quatro indicadores, a campanha de B e o logo desse tenant carregado pelo Storage. O histórico de uma marca ficou fora da outra.
- A verificação autenticada mostrou as inscrições Web Push ativas como indisponíveis sem integração agregada. Uma falha controlada nas leituras de campanhas e inscrições exibiu indisponibilidade nos indicadores, no gráfico e no histórico. Os temas claro e escuro persistiram após recarregar a página.
- O diálogo de confirmação apresentou a marca e a estimativa do tenant. Confirmar gerou uma requisição local. A regra do processo de ensaio bloqueou o destino OneSignal antes da conexão, e a interface apresentou a falha HTTP 502 da API. Nenhuma notificação saiu do processo de homologação.
- A conferência pós-ensaio registrou zero usuários Auth, sessões, administradores, concessões, inscrições, campanhas e objetos de Storage. Foram preservados os registros append-only e as 23 relações de `telemetry`. O SSL Enforcement permaneceu ativo. Os dois contadores de login por IP seguem a expiração normal de 15 minutos.
- A regra exata de deploy foi conferida contra `main`, outra feature e nomes semelhantes à branch V2.4. O mecanismo documentado consulta a configuração do commit enviado, portanto o primeiro push deve incluir `vercel.json`. A confirmação pela Vercel continua pendente do push autorizado.

## Sprint 06 — Indicadores agregados OneSignal

Desde a A4.6 (14/12/2026), **Inscrições Push ativas** é o total de inscrições habilitadas a receber Push no aplicativo OneSignal da marca, incluindo Web e dispositivos móveis. Dashboard, Clube VIP e Analytics usam `messageable_players` de [View an app](https://documentation.onesignal.com/reference/view-an-app). Uma pessoa pode ter várias inscrições. O indicador não mede usuários únicos, instalações do PWA ou adesões exclusivas ao Clube VIP. A taxa de adesão permanece indisponível sem denominador confiável. Registros locais e estimativas de envio continuam separados.

O leitor exige App ID e tenant correspondentes, origem HTTPS da marca e validação de todas as origens Chrome e Safari presentes. O canal Push deve estar habilitado e as plataformas devem formar um array não vazio de strings com conteúdo, inclusive nomes novos. Somente inteiros seguros não negativos são exibidos. Zero é válido. Uma contagem ausente ou inválida deixa o total indisponível sem impedir relatórios de campanhas devidamente identificadas. Na futura replicação White Label, manter essa mesma definição por aplicativo, com escopo e cache isolados por marca. Para homologar, comparar valores dinâmicos no mesmo momento e aplicativo.

O histórico mostra entregas aos serviços de push (`successful`), cliques (`converted`) e CTR calculado como cliques divididos pelas entregas. Denominador zero mantém o CTR indisponível. A cobertura é de até dez campanhas exibidas, enviadas pelo painel nos últimos 30 dias, com App ID e ID da mensagem verificados. O horário exibido é o da consulta dos dados ao provedor. [View message](https://documentation.onesignal.com/reference/view-message) · [Definição de CTR](https://documentation.onesignal.com/docs/en/notification-ctr)

As leituras dependem de `ONESIGNAL_ADMIN_METRICS_ENABLED=true` após autorização específica. O código usa a mesma chave REST de aplicativo server-side e exige concordância entre App ID do deploy e settings do tenant. O cache em memória separa origem, App ID e credencial, armazena somente agregados por cinco minutos e falhas por 30 segundos. Timeout de 3 segundos por chamada, sem repetição imediata. A renderização inicial do painel pode prosseguir enquanto a leitura do OneSignal está pendente.

Novas inscrições, reativações, desativações e a evolução histórica do estoque seguem indisponíveis. As APIs agregadas consultadas cobrem um estoque atual e relatórios por campanha. O histórico de campanhas representa apenas a cobertura documentada do endpoint. Nenhuma contagem histórica foi inferida de relatórios por mensagem ou de diferenças entre estoques.

Validação local com dados sintéticos. Chrome confirmou estoque de 1.248, 48 entregas, seis cliques e CTR de 12,5%. Os testes verificam isolamento entre dois tenants, cache, zero válido, falha de API, timeout, respostas inconsistentes e regras de campanha. A compatibilidade da chave vigente e da resposta de cobertura no app operacional depende de leitura agregada expressamente autorizada.

O gráfico diário do Supabase executou 30 consultas com até seis simultâneas a cada abertura do dashboard. No fixture em loopback, os cinco intervalos entre a primeira consulta e a última resposta após o aquecimento foram 62, 48, 44, 40 e 30 ms, mediana de 44 ms. A medição cobre a app com o fixture e não inclui latência de um banco remoto. O gráfico mantém a implementação anterior.

## Sprint 08 — Relatórios GA4 no Analytics

O Analytics consulta a Google Analytics Data API para hoje, últimos sete ou últimos 30 dias, incluindo hoje e usando o fuso da propriedade. O escopo exige tenant, ID numérico da propriedade, ID numérico do stream Web, hostname da landing e caminho raiz. Visualizações e cliques contam os eventos consentidos `page_view` e `install_click`; usuários ativos e sessões seguem a definição do GA4. Cliques indicam intenção, inclusive quando o CTA abre instruções. A leitura não confirma instalações nem mede jogadores cadastrados ou todos os visitantes. [Schema da Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema)

Configure somente no servidor autorizado para a marca:

| Variável | Valor esperado no piloto |
| --- | --- |
| `GA4_ADMIN_TENANT_DOMAIN` | `pwa.app-bigpix.com`, igual à origem do deployment PWA e ao tenant autorizado |
| `GA4_ADMIN_LANDING_HOST` | `apkbig.online` |
| `GA4_ADMIN_PROPERTY_ID` | ID numérico da propriedade exclusiva da landing |
| `GA4_ADMIN_STREAM_ID` | ID numérico do stream Web desse domínio |
| `GA4_ADMIN_TIME_ZONE` | Fuso igual ao da propriedade, padrão `America/Sao_Paulo` |
| `GA4_ADMIN_SERVICE_ACCOUNT_JSON` | JSON da identidade de serviço com `type`, `client_email` e `private_key`, em segredo server-side |
| `GA4_ADMIN_ATTRIBUTION` | Opcional. JSON com listas `sources`, `media` e `campaigns` aprovadas, por exemplo `{"sources":["newsletter"],"media":["email"],"campaigns":["instalacao"]}` |
| `GA4_ADMIN_INSTALL_KEY_EVENT_SINCE` | Opcional. Primeira data `AAAA-MM-DD` comprovadamente coberta pelo evento-chave `install_click` |

Habilite a Data API no projeto Google Cloud já autorizado. Conceda à identidade de serviço apenas Viewer na propriedade da marca correspondente. A troca OAuth usa `analytics.readonly`. O cliente não recebe a credencial, token ou ID da propriedade; a URL da área aceita apenas os períodos predefinidos. O recurso continua indisponível enquanto a configuração ou o acesso estiverem ausentes. [Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart) · [Permissões GA4](https://support.google.com/analytics/answer/9305587?hl=pt-BR)

A taxa usa `sessionKeyEventRate:install_click` da própria API e só aparece quando todo o período estiver coberto pelo evento-chave e a contagem de sessões da consulta de taxa coincidir com a do resumo no mesmo escopo. A evolução lista os dias com eventos retornados. Origem/mídia e campanhas manuais mostram até dez linhas de valores reconhecidos, e a distribuição usa as categorias de dispositivo previstas. As decomposições mostram sessões dentro de cada grupo. Mantenha a soma distinta das sessões totais do período.

Uma leitura em lote cobre o resumo, a evolução, a atribuição e os dispositivos. Há uma consulta opcional para o evento-chave, dentro do mesmo timeout de 3,5 segundos. O cache em memória guarda agregados por tenant, propriedade, stream e intervalo durante cinco minutos, e respostas indisponíveis durante 30 segundos. Relatórios inválidos, amostrados, sujeitos a limiar ou com perda declarada ficam indisponíveis no respectivo recorte. Os dados recentes podem mudar com o processamento do GA4. [Leitura em lote](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/batchRunReports) · [Atualização dos dados](https://developers.google.com/analytics/devguides/reporting/data/v1/reporting-data-expectations)

Para diagnosticar agregados indisponíveis, procure `admin_ga4_report_scope` para recusas locais de configuração e `admin_ga4_report_read` para cada chamada OAuth ou de relatórios. O evento de leitura identifica a operação, o status HTTP, a duração e o motivo. Um aviso do lote pode corresponder a um recorte indisponível enquanto os demais continuam disponíveis. Os logs usam campos fixos e omitem credenciais, identificadores, URLs, corpos, contagens e dados pessoais. [Campos e motivos dos eventos](LOGGING_PLAN.md#diagnóstico-server-side-dos-relatórios-ga4).

O piloto local usa identidade e respostas sintéticas. Os 191 testes locais passaram, incluindo oito cenários da Data API. No Chrome, uma sessão AAL1 foi bloqueada, e a sessão AAL2 exibiu os três períodos, as decomposições, a taxa oficial simulada e o card OneSignal. O navegador não fez chamadas externas no ensaio. A homologação real depende de autorização para configurar a propriedade, o stream e a identidade de serviço e de confirmar a chegada dos eventos da landing. O commit `2a168d4ec08f97286cb66a49b47fb88f3483e283` da landing permanece preservado no seu checkout.

### Consolidação local — Sprint 06.1

O App ID público dos settings de `pwa.app-bigpix.com` coincidiu com o App ID Web Push na CSP do deploy. A chave existente permanece no runtime de Production da Vercel. A App API Key documentada pelo OneSignal tem escopo de aplicativo, com operações de leitura e escrita. A lista de IPs restringe a origem das chamadas. O mecanismo documentado não oferece uma credencial temporária com permissão exclusiva de leitura agregada, portanto nenhuma chave foi criada. [Keys & IDs](https://documentation.onesignal.com/docs/en/keys-and-ids) · [Create API key](https://documentation.onesignal.com/reference/create-api-key)

Na homologação controlada do deployment definitivo, confirmar com a fonte oficial a cobertura Web e móvel, o estoque ativo, entregas e cliques por campanha, o denominador do CTR e a janela efetivamente disponível. A orientação original de manter a flag desabilitada antecede a ativação autorizada do BigPix registrada abaixo. A validação local preservou os 183 testes aprovados, com build, typecheck, lint do código versionável e Gitleaks aprovados. A inspeção do bundle cliente confirmou a ausência do leitor e da configuração REST.
## Continuidade operacional da V2.4

O desenvolvimento funcional foi concluído. A decisão do responsável permite publicar o piloto BigPix com os agregados indisponíveis e delega a homologação comercial de GA4 e OneSignal. Consulte o [handoff](../HANDOFF_V24.md) para SHAs, CI, estado de publicação e retomada.

### Aceite humano do BigPix — 09/12/2026

O responsável confirmou no painel Vercel de `moline/app-big` o domínio `pwa.app-bigpix.com`, o estado Ready / Latest e Production / Current, a branch `main` e o commit `9d8ff63` do merge do PR #20. A referência publicada é o [deployment `dpl_Ey7mr64XrWKJhX9PD3ZNHvjbKKSe`](https://vercel.com/moline/app-big/Ey7mr64XrWKJhX9PD3ZNHvjbKKSe), no SHA `9d8ff635ef2ed10b20f404f30e36c26d543cec50`.

O responsável acessou o Admin Premium BigPix e confirmou o funcionamento do painel. Os aceites visual e funcional pelo responsável estão encerrados. A declaração confirma acesso e funcionamento. O gate administrativo ainda requer evidências específicas no deployment publicado para desafio TOTP, bloqueio em AAL1, acesso em AAL2, permissões de uma conta restrita e negação no tenant de controle. A homologação em dispositivo físico permanece sem declaração específica para esse deployment. A Sprint 04.2 continua como evidência de staging.

Após autorização própria para homologar GA4, configure primeiro o stream da landing e confirme a ausência de requisições ao Google antes do aceite e após recusa. Após consentimento, confira `page_view` e `install_click`, incluindo deduplicação e revogação. Com Viewer restrito à propriedade e as variáveis GA4 server-side descritas na Sprint 08, compare o painel com a Data API no mesmo stream, fuso e período. Registre a cobertura e a data de início do evento-chave somente quando verificadas.

Para homologar OneSignal, confirme o tenant BigPix, a origem e o App ID no console autorizado. Em janela controlada, habilite `ONESIGNAL_ADMIN_METRICS_ENABLED=true` apenas no runtime de Production autorizado que já detém a chave. Compare estoque Push de toda a marca, entregas, cliques, denominador do CTR e cobertura com o console, usando somente consultas agregadas. Mantenha ou retorne a flag a desabilitada se a cobertura ou a correspondência falhar. Preserve métricas indisponíveis sem evidência, a chave no runtime e o fluxo de notificações intacto.

### OneSignal BigPix — cobertura confirmada em 09/12/2026

O responsável confirmou no console OneSignal, com três evidências visuais conferidas pelo arquiteto, o aplicativo BigPix da organização PWA_WL, App ID `b80a63c6-6c72-4852-ab2d-64d8bd3236ce`, origem `https://pwa.app-bigpix.com` e Web como única plataforma Push ativa. A conferência preservou a configuração do aplicativo. O App ID e o tenant correspondem aos settings públicos.

A ativação foi autorizada exclusivamente para o BigPix. A API da Vercel respondeu HTTP 403 nesta sessão. A aplicação da flag e a comparação dos agregados reais seguem pendentes. Mudanças de variáveis se aplicam a deployments novos na Vercel. A janela controlada exige redeploy do SHA aprovado no projeto `moline/app-big` em Production, com a chave existente, e registro do novo ID antes da conferência autenticada. Nenhum envio, alteração de credencial ou ativação GA4 foi realizado.

Posteriormente, o responsável informou que habilitou a flag em Production e fez redeploy. Após configurar uma nova App API Key do BigPix e repetir o redeploy, o estoque continuou indisponível. Na A4.5, os [logs sanitizados do leitor](LOGGING_PLAN.md#diagnóstico-server-side-dos-agregados-onesignal) confirmaram HTTP 200 e rejeição pela antiga exigência da plataforma literal `web`. A A4.6 substitui essa exigência pela validação estrutural. A homologação em produção depende de publicação autorizada.

Entre os motivos dos logs, `http_error` indica recusa HTTP e inclui uma categoria fixa do provedor. `timeout` indica que o prazo da consulta expirou. `response_json_error` indica falha ao ler o JSON, e `response_contract_error` indica uma exceção ao interpretar os campos do JSON já decodificado.

## Validade do MFA administrativo

O painel exige AAL2 e um TOTP verificado há no máximo 12 horas (43.200 segundos), conforme as claims verificadas do access token. Um timestamp TOTP ausente, inválido ou futuro não satisfaz a guarda. A renovação do access token mantém como referência o timestamp do TOTP. Com uma sessão autenticada e acesso ao tenant, o painel encaminha para `/admin/mfa` quando é necessário confirmar um novo código. As APIs administrativas respondem HTTP 401 enquanto o MFA estiver pendente.

## V2.4 A4.9 — Proteção do envio Push

O Push rápido do dashboard e Notificações usam o mesmo formulário. A escolha explícita entre aparelho autorizado e campanha geral abre um diálogo com marca, título e estimativa. Enter não escolhe nem confirma o destino. Cada confirmação tem um UUID próprio. Uma confirmação nova representa operação nova. Após dúvida de rede, aguarde e confira a campanha no OneSignal antes de iniciar outra.

O teste exige um único aparelho autorizado por projeto, configurado apenas no servidor em `ONESIGNAL_TEST_SUBSCRIPTION_ID`. Sem configuração o botão fica bloqueado. O painel não recebe o ID. A seleção geral e a estimativa conferem no momento de cada consulta a permissão local, o tenant, o App ID persistido e o do deployment. A estimativa pode mudar entre a abertura e a confirmação. O total local selecionado é distinto de Inscrições Push ativas (agregado oficial), do aceite da mensagem e das entregas posteriores. A A4.7 foi homologada pelo responsável para a leitura do agregado, sem comprovar permissão de envio.

O histórico usa `created` para operações a confirmar, `sent` para aceite e `failed` para recusa. Registros históricos anteriores à A4.9 podem ter sido marcados como enviados com base apenas em HTTP 2xx. Verifique o relatório individual antes de concluir que houve entrega. A rota exige sessão, MFA, permissão no tenant e registro prévio da auditoria administrativa. Ver o [procedimento de homologação e replicação](PUSH_NOTIFICATION_PLAN.md#v24-a49--envio-controlado).

## A4.9.1 — Restrição histórica

Na A4.9.1, o painel permitia apenas o teste individual autorizado. Enviar para todos estava desabilitado e a API recusava campanhas coletivas mesmo com nova confirmação. O histórico em `created` pode indicar preparação em andamento ou resultado incerto. Verifique auditoria e provedor antes de concluir ou repetir qualquer operação. Consultar a [proposta de reserva coletiva](PUSH_COLLECTIVE_PROPOSAL.md).

## A5.4.2 — Histórico da confirmação coletiva

Na A5.4.2 vigorava o bloqueio preventivo. A interface preparada para ativação futura mostra conteúdo, destino e estimativa na confirmação. A prova expira em cinco minutos. Alteração da seleção ou versão exige nova revisão. Uma reserva pendente nunca expira automaticamente. Consultar [procedimento e reconciliação](PUSH_COLLECTIVE_PROPOSAL.md).
