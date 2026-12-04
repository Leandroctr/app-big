# Admin Premium funcional — Caminho B

O App Router em /admin usa o layout da prévia aprovada e mantém os guards existentes. Notificações e Clube VIP são seções do mesmo entry point protegido; as páginas de configurações e de administradores mantêm seus guards. A recuperação mantém a emissão de links com o administrador responsável e usa a redefinição existente.

A identidade administrativa é obtida de getAppSettings(), com vínculo ao tenant configurado, imagens oficiais vinculadas ao app-assets ou ativos locais BigPix aprovados. Erro no ativo preserva o nome da marca. A confirmação de envio usa o nome e o logo, com estimativa de registros elegíveis, e chama a mesma API de envio após confirmação.

As contagens usam created_at e datas de America/Sao_Paulo. Sincronizações recentes usam last_seen_at e contam registros sincronizados nas últimas 24 horas. O histórico mostra até dez campanhas. Falha de consulta é apresentada como indisponível. Inscrições Web Push ativas e adesão ao Clube VIP dependem de fontes que ficam fora desta sprint.

Para avaliação local, configure somente um Supabase de homologação autorizado. Sem credenciais, a identidade BigPix local pode ser conferida com NEXT_PUBLIC_PUBLIC_URL=https://pwa.app-bigpix.com e NEXT_PUBLIC_APP_NAME=BigPix, e o fluxo protegido direciona ao login. A prévia estática aprovada permanece em scripts/admin-premium.

## Encerramento — 04/12/2026

A identidade da prévia foi aprovada e a implementação local foi aceita como ponto de parada. O checkout no PC545 usa a branch feat/v24-admin-premium sobre o baseline 6608e6b8dac4964e25489050018d4ca34d4f8c38.

Validação registrada na Sprint 02: 177 testes aprovados, lint, typecheck, build e auditoria npm sem alertas. O Chrome verificou desktop e mobile com fixtures locais, incluindo guardas, indicadores e confirmação de envio. As fixtures e as capturas ficaram fora do código funcional. O ZIP com 20 capturas está em C:/Projetos/app-big-admin-premium-sprint02-capturas/capturas.zip.

Pendências com Supabase real e isolado: npm run test:auth:real e npm run test:push-subscriptions:real. Ambas ficaram puladas. A homologação autenticada e a liberação definitiva da V2.3 precedem a publicação. Consulte HANDOFF_V24.md na raiz para a retomada.
