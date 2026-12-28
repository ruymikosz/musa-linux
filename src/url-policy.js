'use strict';

// Política de navegação do cliente não oficial.
// - A janela principal carrega o Muse oficial (https://muse.ai).
// - Links para fora do Muse abrem no navegador padrão do sistema.
// - Login pode redirecionar para domínios de autenticação; por isso a
//   navegação https dentro da janela não é bloqueada, só janelas novas
//   para fora do Muse é que vão para o navegador padrão.

const MUSE_HOST = 'muse.ai';

function parseUrl(raw) {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function isMuseUrl(raw) {
  const url = parseUrl(raw);
  if (!url) return false;
  return url.protocol === 'https:' &&
    (url.hostname === MUSE_HOST || url.hostname.endsWith('.' + MUSE_HOST));
}

// Decide o que fazer com um pedido de nova janela (window.open / target=_blank).
// Retorna 'internal' (carregar na própria janela), 'external' (navegador
// padrão) ou 'deny' (esquema não permitido).
function windowOpenDecision(raw) {
  const url = parseUrl(raw);
  if (!url) return 'deny';
  if (isMuseUrl(raw)) return 'internal';
  if (url.protocol === 'https:' || url.protocol === 'http:' ||
      url.protocol === 'mailto:') {
    return 'external';
  }
  return 'deny';
}

// Permissões do WebView (microfone, câmera, notificações, área de
// transferência) só para a origem oficial do Muse.
const ALLOWED_PERMISSIONS = new Set([
  'media',
  'notifications',
  'clipboard-read',
  'clipboard-sanitized-write',
  'fullscreen',
]);

function permissionAllowed(permission, requestingUrl) {
  return ALLOWED_PERMISSIONS.has(permission) && isMuseUrl(requestingUrl);
}

module.exports = { isMuseUrl, windowOpenDecision, permissionAllowed };
