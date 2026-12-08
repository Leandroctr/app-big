# Prévia local — Admin Premium

Execute `node scripts/admin-premium/serve.mjs` e abra http://127.0.0.1:4174. O servidor escuta apenas em loopback. A prévia é independente do Next.js, sem dependências, credenciais, requisições a serviços externos, persistência ou envio de formulários. As telas de acesso demonstram estados visuais com dados fictícios.

Os arquivos de imagem servidos são os ativos BigPix já versionados usados no fallback de `lib/app-settings.ts` para o domínio BigPix. A integração futura deve ler `getAppSettings()`, validar a vinculação de nome e ativos ao tenant e usar o nome como fallback visual. Nenhum ativo foi consultado no ambiente operacional nesta sprint.

A integração com os componentes administrativos reais exige liberação do baseline V2.3 e validação do responsável. As guardas, MFA, permissões e fluxos atuais permanecem nos entry points existentes.
