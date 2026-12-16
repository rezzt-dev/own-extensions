// claude.ai responde con x-frame-options: sameorigin y una content-security-policy que impiden cargarlo en un iframe.
// esta regla de sesion quita las dos cabeceras solo en marcos (sub_frame) de claude.ai que no pertenecen a ninguna
// pestaña (tabId -1): el iframe del panel lateral. las pestañas normales de claude.ai conservan sus cabeceras.
// la registra el panel antes de cargar el marco, asi no depende de que el fondo este vivo; las reglas de sesion
// se borran al cerrar el navegador y se vuelven a crear al abrir el panel.

const RULE_ID = 1;
const TAB_ID_NONE = -1;

// firefox no expone los enum de @types/chrome: se usan sus valores de texto
type Dnr = typeof chrome.declarativeNetRequest;
type Of<K extends keyof Dnr> = Dnr[K][keyof Dnr[K]];

export function allowFraming(): Promise<void> {
  const rule: chrome.declarativeNetRequest.Rule = {
    id: RULE_ID,
    priority: 1,
    action: {
      type: 'modifyHeaders' as Of<'RuleActionType'>,
      responseHeaders: [
        { header: 'x-frame-options', operation: 'remove' as Of<'HeaderOperation'> },
        { header: 'content-security-policy', operation: 'remove' as Of<'HeaderOperation'> },
      ],
    },
    condition: {
      requestDomains: ['claude.ai'],
      resourceTypes: ['sub_frame' as Of<'ResourceType'>],
      tabIds: [TAB_ID_NONE],
    },
  };
  return chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [RULE_ID], addRules: [rule] });
}
