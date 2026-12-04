# Handoff White Label V2.4 — 04/12/2026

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
