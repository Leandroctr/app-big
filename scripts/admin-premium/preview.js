const root = document.querySelector("#preview");
const brand = '<span class="brand"><img src="/logo.png" alt=""><span>BigPix<small>Administração</small></span></span>';
const navigation = [
  ["dashboard", "Visão geral", "grid"], ["notificacoes", "Notificações", "bell"],
  ["vip", "Clube VIP", "star"], ["configuracoes", "Configurações", "sliders"],
];
const auth = {
  login: ["Acesse seu painel", "Entre para administrar o BigPix.", [["E-mail", "email", "nome@exemplo.com"], ["Senha", "password", "Sua senha"]], "Entrar", "mfa"],
  mfa: ["Confirme seu acesso", "Digite o código do seu aplicativo autenticador.", [["Código de verificação", "text", "000000"]], "Verificar código", "dashboard"],
  recuperacao: ["Recuperar senha", "Informe seu e-mail administrativo para continuar.", [["E-mail", "email", "nome@exemplo.com"]], "Simular solicitação", "redefinicao"],
  redefinicao: ["Defina uma nova senha", "Escolha uma senha para a sua conta administrativa.", [["Nova senha", "password", "Nova senha"], ["Confirme a senha", "password", "Confirme a nova senha"]], "Salvar nova senha", "login"],
  ativacao: ["Ative seu acesso", "Configure a senha para acessar a administração do BigPix.", [["Nova senha", "password", "Crie uma senha"], ["Confirme a senha", "password", "Confirme a nova senha"]], "Ativar conta", "mfa"],
};
const paths = {
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4",
  star: "m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  sliders: "M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6",
  arrow: "M5 12h14m-6-6 6 6-6 6",
};
function icon(name) {
  return `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const campaigns = [
  ["Convite para o Clube VIP", "02 dez. 2026", "Enviada"],
  ["Novidades de dezembro", "01 dez. 2026", "Enviada"],
  ["Boas-vindas BigPix", "28 nov. 2026", "Rascunho"],
];
const metrics = [
  ["Inscrições registradas", "1.284", "Total de registros de push"],
  ["Novos registros hoje", "18", "Primeiros registros no dia"],
  ["Novos registros em 7 dias", "126", "Primeiros registros no período"],
  ["Novos registros em 30 dias", "423", "Primeiros registros no período"],
];
const series = {
  "7": [12, 15, 13, 24, 19, 25, 18],
  "30": [7, 9, 12, 8, 11, 14, 15, 11, 14, 13, 12, 14, 18, 13, 15, 13, 14, 13, 15, 11, 15, 16, 14, 12, 15, 13, 24, 19, 25, 18],
};
function campaignList() {
  return `<ul class="campaigns">${campaigns.map(([name, day, state]) =>
    `<li><span class="campaign-icon">${icon("bell")}</span><span><strong>${name}</strong><small>${day}</small></span><span class="status ${state === "Enviada" ? "sent" : ""}">${state}</span></li>`).join("")}</ul>`;
}
function chart(period = "7") {
  const values = series[period];
  const dates = Array.from({ length: values.length }, (_, index) =>
    new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" })
      .format(new Date(Date.UTC(2026, 11, 4 - values.length + index + 1))));
  return `<ol class="bars ${period === "30" ? "dense" : ""}" aria-label="Registros diários fictícios">
    ${values.map((value, index) => `<li title="${dates[index]}: ${value} registros"><div class="bar-stack"><meter min="0" max="30" value="${value}" aria-label="${dates[index]}: ${value} registros"></meter></div><span>${dates[index].split(" ")[0]}</span></li>`).join("")}</ol>`;
}
function dashboard() {
  return `<section class="stats" aria-label="Resumo de inscrições">${metrics.map(([label, value, detail]) =>
    `<article class="card metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></article>`).join("")}</section>
    <section class="grid">
      <article class="card chart-card"><div class="card-heading"><div><h2>Evolução dos registros</h2><p>Registros diários de inscrição push</p></div><label class="visually-hidden" for="period">Período</label><select id="period"><option value="7">7 dias</option><option value="30">30 dias</option></select></div><div id="chart">${chart()}</div></article>
      <article class="card"><div class="card-heading"><div><h2>Campanhas recentes</h2><p>Histórico de notificações</p></div></div>${campaignList()}<a class="subtle-link" href="#notificacoes">Ver notificações ${icon("arrow")}</a></article>
    </section>
    <section class="grid secondary"><article class="card"><h2>Sincronizações recentes</h2><p class="large-value">96 <small>nas últimas 24 horas</small></p><p>Contagem fictícia de registros sincronizados.</p></article>
    <article class="card"><h2>Inscrições Push ativas</h2><p class="large-value">Indisponível</p><p>Fonte: OneSignal · Inscrições habilitadas a receber notificações Push. A cobertura inclui toda a marca.</p></article></section>`;
}
const panels = {
  dashboard: ["Visão geral", "Acompanhe os registros de push e as campanhas da marca.", dashboard],
  notificacoes: ["Notificações", "Acompanhe as campanhas de push do BigPix.", () =>
    `<div class="grid"><article class="card"><h2>Histórico de campanhas</h2>${campaignList()}</article>
    <article class="card"><h2>Nova campanha</h2><p>Confira como a confirmação identifica a marca de destino.</p><button type="button" id="open-confirm" class="primary">Prévia da confirmação</button></article></div>
    <dialog id="confirm"><div class="card-heading">${brand}<button class="quiet" data-close aria-label="Fechar">×</button></div><h2>Confirmar envio</h2><p>Campanha de demonstração para o BigPix.</p><p>Destinatários estimados: indisponível nesta prévia.</p><button type="button" class="primary" data-close>Concluir simulação</button></dialog>`],
  vip: ["Clube VIP", "Visão administrativa da apresentação e da adesão à oferta.", () =>
    '<div class="grid"><article class="card"><h2>Oferta do Clube VIP</h2><p>Prévia da área administrativa do convite exibido no onboarding.</p><span class="status">Amostra visual</span></article><article class="card"><h2>Indicadores de adesão</h2><p>Indisponíveis nesta prévia. A taxa depende de uma contagem comprovada de apresentações e ativações.</p></article></div>'],
  configuracoes: ["Configurações", "Identidade da marca e ativos utilizados no painel.", () =>
    `<div class="grid"><article class="card"><h2>Identidade da marca</h2><dl><dt>Nome</dt><dd>BigPix</dd><dt>Logotipo</dt><dd>${brand}</dd><dt>Favicon</dt><dd><img class="favicon" src="/favicon.png" alt="Favicon BigPix"></dd></dl></article><article class="card"><h2>Origem dos ativos</h2><p>A prévia usa cópias já versionadas no BigPix. O painel integrado usará os valores do tenant em app_settings.</p></article></div>`],
};
function renderAuth(route) {
  const [title, description, fields, button, next] = auth[route];
  root.innerHTML = `<div class="auth-shell"><aside class="auth-side">${brand}<div><p class="auth-kicker">Administração BigPix</p><h2>Gestão do seu PWA</h2><p>Acompanhe campanhas, inscrições e configurações da marca em um só painel.</p></div><small>Prévia local · dados fictícios</small></aside>
    <main id="conteudo" class="auth-main"><div class="auth-card">${brand}<h1>${title}</h1><p>${description}</p><p class="notice">Simulação local. Use apenas valores fictícios.</p>
    <form>${fields.map(([label, type, hint], index) => `<label for="field-${index}">${label}</label><input id="field-${index}" type="${type}" placeholder="${hint}" autocomplete="off" ${route === "mfa" ? 'inputmode="numeric" maxlength="6"' : ""}>`).join("")}
    <button class="primary" type="submit">${button} ${icon("arrow")}</button></form>
    <nav class="auth-links" aria-label="Telas de autenticação da prévia">${route === "login" ? '<a href="#recuperacao">Esqueci minha senha</a><a href="#ativacao">Ativar conta</a>' : '<a href="#login">Voltar ao login</a>'}<a href="#dashboard">Ver painel de demo</a></nav></div></main></div>`;
  root.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    location.hash = next;
  });
}
function renderPanel(route) {
  const [title, description, content] = panels[route];
  root.innerHTML = `<div class="shell"><aside class="sidebar">${brand}<nav aria-label="Navegação administrativa">${navigation.map(([id, label, symbol]) =>
    `<a href="#${id}" ${route === id ? 'aria-current="page"' : ""}>${icon(symbol)}<span>${label}</span></a>`).join("")}</nav><a class="exit" href="#login">Telas de acesso</a></aside>
    <div class="workspace"><header class="topbar"><span>Administração BigPix</span><span class="status demo"><span></span>Prévia local</span></header>
    <main id="conteudo"><div class="title-row"><div><h1>${title}</h1><p>${description}</p></div></div>
    <p class="notice">Dados fictícios para avaliação visual.</p>${content()}</main></div></div>`;
  root.querySelector("#period")?.addEventListener("change", event => {
    root.querySelector("#chart").innerHTML = chart(event.target.value);
  });
  const dialog = root.querySelector("#confirm");
  root.querySelector("#open-confirm")?.addEventListener("click", () => dialog.showModal());
  root.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => dialog.close()));
}
function render() {
  const requested = location.hash.slice(1);
  if (requested === "conteudo") return;
  const route = Object.hasOwn(auth, requested) || Object.hasOwn(panels, requested) ? requested : "dashboard";
  root.dataset.route = route;
  if (Object.hasOwn(auth, route)) renderAuth(route);
  else renderPanel(route);
  document.title = `${(auth[route] ?? panels[route])[0]} | BigPix`;
}
root.addEventListener("error", event => {
  if (event.target instanceof HTMLImageElement) event.target.hidden = true;
}, true);
window.addEventListener("hashchange", render);
render();
