# PWA_INSTALL_EXPERIENCE.md

# PWA Install Experience

## Splash nativo e volta da Central

O launcher renderiza o Splash React/CSS desde o primeiro HTML. `logoUrl` fornece
a marca central e `splashImageUrl` fornece a arte decorativa. As cores, o
título e a mensagem vêm da configuração pública do tenant. Zoom, brilho,
pontos e entrada do texto respeitam `prefers-reduced-motion`.

O HTML animado legado permanece armazenado. O launcher preserva Clube VIP,
suporte e a proteção de navegação única entre abertura manual, conclusão do
SDK e temporizador. Os callbacks administrativos reconhecidos continuam
seguindo os destinos internos da BigPix antes do launcher.

Os links de retorno da Central carregam um documento novo em `/`. A marca,
os ativos, o endereço de instalação e as instruções da Central seguem a
configuração BigPix. A arquitetura de CSP e fallback offline está registrada
em [Paridade do OneSignal](ONESIGNAL_CSP_PILOT.md).

**Projeto:** app-big-pwa  
**Objetivo:** criar uma experiência white label para incentivar instalação do PWA.

---

## 1. Conceito

O recurso não deve ser tratado apenas como um modal.

Ele deve ser tratado como:

> **Experiência de Instalação do Aplicativo**

A ideia é aumentar a taxa de instalação do PWA com uma abordagem visual, personalizada e integrada à marca do cliente.

---

## 2. Plataformas Suportadas

- Android Chrome
- Android Edge
- Windows Chrome
- Windows Edge
- iPhone Safari
- iPad Safari

---

## 3. Comportamento Android / Windows

Fluxo:

1. usuário acessa o site;
2. sistema aguarda alguns segundos;
3. se `beforeinstallprompt` estiver disponível, exibe o modal;
4. usuário clica em instalar;
5. sistema chama o prompt nativo;
6. se instalado, salva estado local;
7. modal não aparece mais.

---

## 4. Comportamento iOS

No iOS não existe instalação automática via botão.

Fluxo:

1. usuário acessa pelo Safari;
2. sistema aguarda alguns segundos;
3. exibe modal com instruções;
4. orienta:
   - tocar em compartilhar;
   - tocar em “Adicionar à Tela de Início”;
   - abrir pelo ícone instalado;
   - ativar notificações quando disponível.

---

## 5. Regras de Exibição

O modal não deve aparecer se:

- app já está em modo standalone;
- usuário já instalou;
- usuário fechou há menos de 24h;
- navegador não suporta a experiência;
- configuração do admin estiver desativada.

Regras sugeridas:

- delay inicial: 10 segundos;
- repetição: 24 horas;
- fechamento manual: salvar timestamp;
- instalação concluída: salvar permanentemente.

---

## 6. Persistência Local

Chaves sugeridas no `localStorage`:

- `pwa_install_dismissed_at`
- `pwa_install_completed`
- `pwa_install_last_shown_at`
- `pwa_install_platform`

---

## 7. Campos Futuros no Admin

Adicionar no painel:

- ativar/desativar modal;
- delay para aparecer;
- intervalo para reaparecer;
- título Android/Windows;
- mensagem Android/Windows;
- CTA Android/Windows;
- título iOS;
- mensagem iOS;
- lista de benefícios;
- usar cores do tema;
- preview.

Campos futuros no banco:

```sql
install_modal_enabled boolean default false,
install_modal_delay_ms integer default 10000,
install_modal_repeat_hours integer default 24,
install_modal_title text,
install_modal_message text,
install_modal_cta_text text,
install_modal_ios_title text,
install_modal_ios_message text,
install_modal_benefits jsonb,
install_modal_use_theme_colors boolean default true
```

---

## 8. Design White Label

O modal deve usar:

- logo atual;
- nome do app;
- cor primária;
- cor secundária;
- cor de fundo;
- cor de contraste;
- ícone do app.

Evitar cores fixas.

A lógica visual deve adaptar contraste automaticamente para evitar texto ilegível.

---

## 9. Conteúdo Padrão

### Android / Windows

Título:

> Instale nosso aplicativo

Mensagem:

> Tenha acesso mais rápido, receba notificações importantes e aproveite uma experiência melhor.

Benefícios:

- Acesso com um toque
- Mais velocidade
- Notificações importantes
- Experiência de aplicativo

CTA:

> Instalar aplicativo

---

### iOS

Título:

> Instale no seu iPhone

Mensagem:

> Toque em compartilhar no Safari e selecione “Adicionar à Tela de Início”.

Benefícios:

- Acesso direto pela tela inicial
- Experiência mais rápida
- Notificações quando disponíveis
- Visual de aplicativo

CTA:

> Entendi

---

## 10. Eventos de Analytics

Registrar futuramente:

- `modal_shown`
- `modal_dismissed`
- `install_clicked`
- `install_completed`
- `ios_instructions_shown`
- `standalone_opened`
- `prompt_unavailable`

---

## 11. Riscos

- iOS não permite botão de instalação automática;
- prompt Android depende de critérios do navegador;
- Service Worker pode interferir;
- manifest precisa estar correto;
- ícones precisam ter boa qualidade;
- cache pode manter manifest antigo.

---

## 12. Ordem de Implementação Recomendada

1. Documentar o comportamento.
2. Adicionar campos no admin em ambiente seguro.
3. Criar componente visual sem ativar.
4. Criar detecção de plataforma.
5. Criar controle de localStorage.
6. Testar Android.
7. Testar Windows.
8. Testar iOS.
9. Ativar para um cliente teste.
10. Só depois ativar em produção.

---

## 13. Central de Instalação — rota `/instalar`

### V2.4 — Frase comercial por domínio

O campo opcional `InstallBrand.tagline` em `lib/pwa-install-brand.ts` define a frase abaixo do logotipo. O BigPix usa “Seu bingo, a qualquer hora, em qualquer lugar.”. Se o campo estiver ausente, vazio ou contiver só espaços, a Central mantém “Central de instalação” e o estilo anterior. A frase é local ao PWA, sem consulta à landing.

A frase usa peso 550 e tamanho responsivo de 16 a 18 px na escala padrão. A cor de maior contraste entre branco e preto é calculada pela luminância relativa do fundo da marca. Ao replicar, verificar também o gradiente renderizado. No BigPix, o menor contraste medido foi 16,22:1 em Chrome com perfis Android, iPhone e desktop nas larguras de 320, 375, 390, 430, 768 e 1280 px. Capturas locais em `out/a33-bigpix/`.

Implementada em 2026-11-19 como referência white label, sem ativar modal global e
sem alterar o launcher da raiz.

- A rota `/instalar` é independente de `app/page.tsx`; portanto, não executa o
  redirecionamento automático para `NEXT_PUBLIC_PLATFORM_URL`.
- O evento `beforeinstallprompt` é capturado e retido. `prompt()` só é chamado
  depois do clique explícito em **Instalar aplicativo**.
- Quando o evento não está disponível, a página mostra instruções por plataforma
  e continua ouvindo um evento que possa chegar depois.
- Android orienta o menu do navegador; iOS orienta Safari, Compartilhar e
  Adicionar à Tela de Início; desktop orienta Chrome/Edge.
- `display-mode: standalone` e `navigator.standalone` identificam a execução já
  instalada e oferecem **Abrir aplicativo**.
- O evento `appinstalled` confirma a conclusão quando o navegador o fornece.
- `getAppSettings()` fornece os dados e a origem pública de cada tenant.
  `lib/pwa-install-brand.ts` reúne perfis visuais por `tenant_domain`, com
  substituições opcionais de nome, ícone, cores, gradientes e sombras. Os
  perfis viajam no mesmo código compartilhado; o domínio já
  configurado para o PWA seleciona o perfil. O componente recebe os dados de
  marca e mantém as mesmas instruções técnicas e estados para todos os perfis.
- O cabeçalho centraliza o ícone oficial, o nome e o subtítulo **Central de
  instalação**. A composição segue com o CTA ou mensagem do estado atual, o
  card de instruções quando aplicável e o link **Continuar sem instalar**.
  As cores, os gradientes, os ícones SVG de instrução e os números circulares
  seguem a identidade da landing. A área promocional foi removida da rota.
- O perfil do BigPix usa o `icon.png` oficial da landing aprovada. Para os
  demais tenants, a rota usa os settings existentes. Quando falta o ícone da
  marca, o cabeçalho centralizado mostra o nome e o subtítulo.
- Em iOS, **Ver como instalar** leva ao card manual. Fora do Safari, o primeiro
  passo mostra o endereço `/instalar` na origem de `settings.publicUrl` para
  copiar e abrir no Safari. Na ausência dessa configuração, usa o endereço da
  rota atual. No Safari, o card orienta a usar Compartilhar, Adicionar à Tela de
  Início e Abrir como App da Web, quando disponível.
- O aceite no convite nativo mostra que a instalação foi autorizada. Um evento
  `appinstalled` recebido antes da resolução do convite prevalece sobre o
  aceite. Se o navegador não emitir `appinstalled`, o CTA **Ver como instalar**,
  o card manual e o link **Continuar sem instalar** ficam disponíveis. O aceite
  sozinho não confirma a instalação. Cancelamento e erro no convite retornam ao
  card manual.
- O card mostra ícones SVG de plataforma e três etapas numeradas, com texto
  fixo por plataforma. As etapas partem da rota real de instalação do PWA.
- A rota não baixa APK, não chama instalação sem consentimento e não persiste
  analytics ou identificadores.
- O banner Clube VIP fica oculto apenas em `/instalar` para não competir com o
  CTA de instalação. A inicialização e os workers do OneSignal permanecem
  inalterados.
- `app/manifest.ts` continua com `start_url: "/"`; a experiência normal do PWA
  permanece sendo o launcher existente.
- `public/sw.js`, workers OneSignal, autenticação, MFA e administração não foram
  alterados.

### Limitações conhecidas

- O navegador decide se e quando oferece `beforeinstallprompt`; a aplicação não
  pode forçar a disponibilidade.
- Fora de `standalone`, não existe API universal e confiável para abrir uma
  instalação PWA já existente. A ausência do prompt também pode significar que o
  app já está instalado.
- A confirmação final precisa ser validada em Chrome Android real, sob HTTPS,
  com manifest e Service Worker ativos. A adição no Safari também precisa de
  validação em um iPhone real. As capturas locais usam Chrome com emulação de
  viewport e User-Agent. Os eventos de instalação e standalone foram simulados.
- A validação local executou typecheck, build, ESLint e a suíte `test:pwa`, além do
  Chrome em 320, 375, 393 e 430 px. No navegador foram exercitados o CTA manual,
  o convite tardio, o cancelamento, a falha, o aceite sem confirmação, o
  `appinstalled` e o standalone. Os cinco outros domínios ativos foram
  exercitados com settings locais de fallback em todas as larguras. Em 393 px,
  o CTA, o card e as etapas mantiveram a mesma estrutura e as mesmas instruções.
  As capturas da Central de Instalação ficam em `out/pwa-install-final-ui/`.
- O erro Cloudflare 520 informado para `https://app-bigpix.com` segue como
  pendência externa. O launcher continua usando a configuração comercial existente.

### Rollback

Para restaurar a composição anterior de `/instalar`, reverta o commit visual
da branch `fix/pwa-install-final-ui`.


## V2.2 — Splash do BigPix

O Splash usa a marca transparente e a composição nativa compartilhada pela abertura e pela prévia administrativa. O painel continua aceitando as configurações existentes. O HTML legado fica inerte e seus registros permanecem disponíveis. O logo de contingência é uma derivação proporcional de 800 × 800 px do original da landing. O logo atual que reutiliza o ícone de 512 px dá lugar a essa derivação no Splash. Um logo apropriado configurado posteriormente no painel tem precedência online.

A abertura aguarda uma configuração atual e um destino HTTPS válido. Cada reconexão invalida os dados da conexão anterior. O campo redirectDelayMs passou a definir o tempo de exibição do convite VIP, com janela efetiva de 4 a 20 segundos. O valor público observado de 8000 ms permanece intacto. A espera do SDK é limitada a 1,2 s antes da oferta. A janela do convite só corre enquanto a oferta estiver visível. Quem já se inscreveu, negou, dispensou ou está com notificações desabilitadas segue assim que o fluxo permite.

A ativação por clique aguarda até 45 s pela decisão nativa e até mais 8 s pelo ID ativo e pela confirmação da API. Um evento do SDK, isoladamente, não conclui a abertura nem confirma a inscrição. Se a tentativa não confirmar, a contingência oferece Abrir agora e a abertura automática pode prosseguir após 3 s. Um erro de configuração oferece Tentar novamente. A animação CSS independe da navegação.

O worker principal v4 preserva os escopos, filtros, exclusões de admin/API e CSP. O logotipo local entra na preparação validada de /pwa-offline e usa a mesma URL exata quando offline. O cache mantém o último fallback válido se faltarem recursos do novo build. A atualização chega pelo ciclo normal do worker. O manifest, o ícone de instalação e o worker OneSignal permanecem com as referências existentes.

O cache `bigpix-offline-v4` fica fora do prefixo limpo pelo worker v3. Durante a atualização, o HTML novo tenta o PNG transparente da marca e, se ele falhar, tenta o ícone local de 512 px. O worker anterior não prepara os ícones. Quando as duas URLs estiverem indisponíveis, o Splash usa uma miniatura do logotipo oficial incluída no bundle. Se faltar um recurso essencial, o worker novo interrompe a instalação e preserva o controlador ativo e o último fallback válido.

Para rollback, use o deployment de Production que corresponde ao baseline `ee03930318c2ff52f5b35a2db3de0b2444198b3a`. Teste o retorno no mesmo perfil, com o cache e a inscrição VIP preservados.

BigPix conserva o encaminhamento de convites e recuperação de senha para rotas administrativas locais, antes da leitura de configurações e da inicialização do OneSignal. Os escopos de notificação e a URL histórica do worker são preservados.

## Ícones instaláveis do BigPix

Com a arte padrão do BigPix, a raiz e a Central anunciam um `apple-touch-icon` por página. O PNG opaco de 180 × 180 deriva do ícone azul aprovado de 512 × 512 e também fica disponível em `/apple-touch-icon.png`. O manifest anuncia PNGs de 192 × 192 e 512 × 512 em caminhos versionados, preservando a origem, o início e o escopo da instalação. O favicon tem uma versão PNG e um ICO de compatibilidade.

O resolvedor de ícones mapeia os aliases conhecidos para a arte aprovada. A raiz usa a identidade de contingência para renderizar a metadata e o primeiro quadro do Splash sem aguardar o Supabase. A Central e o manifest usam os settings atuais, inclusive URLs de novos ícones, sem rebuild. O logo horizontal da Central e do Splash é tratado separadamente do ícone quadrado. O snapshot local contém apenas a identidade visual, e a navegação comercial exige settings atuais do tenant.

O worker usa `/pwa-offline-v5` e prepara `bigpix-offline-v5` antes de assumir o controle. Mantém os caches legados, inclusive o v4, como contingência. Os caminhos e escopos do OneSignal permanecem os mesmos.

Em iPhone, verificar a arte na ação Adicionar à Tela de Início e na tela de início de um aparelho sem cópia instalada. Verificar separadamente uma instalação anterior, antes de removê-la. A publicação dos assets e a revalidação do manifest não forçam a troca do ícone já salvo pelo sistema operacional. Se somente a instalação anterior continuar com a arte antiga, registrar versão do iOS e comparar com uma instalação nova. Use um aparelho de teste para reinstalação, pois remover a cópia pode afetar dados locais e notificações.
