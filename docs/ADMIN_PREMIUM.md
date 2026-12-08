# Admin Premium funcional — Caminho B

O App Router em /admin usa o layout da prévia aprovada e mantém os guards existentes. Notificações e Clube VIP são seções do mesmo entry point protegido; as páginas de configurações e de administradores mantêm seus guards. A recuperação mantém a emissão de links com o administrador responsável e usa a redefinição existente.

A identidade administrativa é obtida de getAppSettings(), com vínculo ao tenant configurado, imagens oficiais vinculadas ao app-assets ou ativos locais BigPix aprovados. Erro no ativo preserva o nome da marca. A confirmação de envio usa o nome e o logo, com estimativa de registros elegíveis, e chama a mesma API de envio após confirmação.

As contagens usam created_at e datas de America/Sao_Paulo. Sincronizações recentes usam last_seen_at e contam registros sincronizados nas últimas 24 horas. O histórico mostra até dez campanhas. Falha de consulta é apresentada como indisponível. Inscrições Web Push ativas e adesão ao Clube VIP dependem de fontes que ficam fora desta sprint.

Para avaliação local, configure somente um Supabase de homologação autorizado. Sem credenciais, a identidade BigPix local pode ser conferida com NEXT_PUBLIC_PUBLIC_URL=https://pwa.app-bigpix.com e NEXT_PUBLIC_APP_NAME=BigPix, e o fluxo protegido direciona ao login. A prévia estática aprovada permanece em scripts/admin-premium.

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
