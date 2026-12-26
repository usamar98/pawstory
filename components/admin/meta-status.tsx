import { languageTags, type Locale } from "@/lib/core";
import { metaStatus } from "@/lib/server/meta";

const labels = {
  en: {
    configured: "Configured. Browser events require marketing consent. This dashboard sends no Pixel events.",
    nonProduction: "The browser Pixel runs only in production.",
    off: "The browser Pixel is off because META_EVENTS_MODE is set to off.",
    testing: "Test settings suppress live browser events.",
    invalid: "Check META_EVENTS_MODE and the numeric Pixel ID.",
    live: "Configured for live events", test: "Test mode", inactive: "Inactive",
    verify: "Check Test Events in Meta Events Manager to confirm delivery.",
  },
  de: {
    configured: "Eingerichtet. Browser-Ereignisse erfordern eine Einwilligung in Marketing-Cookies. Dieses Dashboard sendet keine Pixel-Ereignisse.",
    nonProduction: "Das Browser-Pixel läuft nur in der Produktionsumgebung.",
    off: "Das Browser-Pixel ist deaktiviert, weil META_EVENTS_MODE auf off steht.",
    testing: "Die Testeinstellungen verhindern Live-Ereignisse im Browser.",
    invalid: "Prüfe META_EVENTS_MODE und die numerische Pixel-ID.",
    live: "Für Live-Ereignisse eingerichtet", test: "Testmodus", inactive: "Inaktiv",
    verify: "Prüfe den Empfang im Meta Events Manager unter „Events testen“.",
  },
  fr: {
    configured: "Configuré. Les événements du navigateur nécessitent un consentement marketing. Ce tableau de bord n’envoie aucun événement au pixel.",
    nonProduction: "Le pixel du navigateur fonctionne uniquement en production.",
    off: "Le pixel du navigateur est désactivé car META_EVENTS_MODE est réglé sur off.",
    testing: "Les paramètres de test bloquent les événements réels du navigateur.",
    invalid: "Vérifiez META_EVENTS_MODE et l’identifiant numérique du pixel.",
    live: "Configurée pour les événements réels", test: "Mode test", inactive: "Inactive",
    verify: "Vérifiez la réception dans l’onglet « Événements de test » du Gestionnaire d’événements Meta.",
  },
  "pt-br": {
    configured: "Configurado. Os eventos do navegador exigem consentimento para marketing. Este painel não envia eventos do Pixel.",
    nonProduction: "O Pixel do navegador só funciona em produção.",
    off: "O Pixel do navegador está desativado porque META_EVENTS_MODE está definido como off.",
    testing: "As configurações de teste impedem o envio de eventos reais do navegador.",
    invalid: "Verifique META_EVENTS_MODE e o ID numérico do Pixel.",
    live: "Configurada para eventos reais", test: "Modo de teste", inactive: "Inativa",
    verify: "Confirme o recebimento em “Testar eventos” no Gerenciador de Eventos da Meta.",
  },
  es: {
    configured: "Configurado. Los eventos del navegador requieren consentimiento para marketing. Este panel no envía eventos del píxel.",
    nonProduction: "El píxel del navegador solo funciona en producción.",
    off: "El píxel del navegador está desactivado porque META_EVENTS_MODE está en off.",
    testing: "La configuración de prueba bloquea los eventos reales del navegador.",
    invalid: "Revisa META_EVENTS_MODE y el identificador numérico del píxel.",
    live: "Configurada para eventos reales", test: "Modo de prueba", inactive: "Inactiva",
    verify: "Confirma la recepción en “Probar eventos” en el Administrador de eventos de Meta.",
  },
  "es-es": {
    configured: "Configurado. Los eventos del navegador requieren consentimiento publicitario. El panel no envía eventos del píxel.",
    nonProduction: "El píxel del navegador solo está disponible en producción.",
    off: "El píxel del navegador está desactivado porque META_EVENTS_MODE tiene el valor off.",
    testing: "El modo de prueba bloquea el envío de eventos reales desde el navegador.",
    invalid: "Comprueba META_EVENTS_MODE y el identificador numérico del píxel.",
    live: "Configurada para eventos reales", test: "Modo de prueba", inactive: "Inactiva",
    verify: "Comprueba la recepción en «Probar eventos» en el administrador de eventos de Meta.",
  },
};

export function MetaStatus({ locale }: { locale: Locale }) {
  const { pixel, api } = metaStatus();
  const t = labels[locale];
  return (
    <section className="admin-panel" id="meta-pixel" lang={languageTags[locale]}>
      <h2>Meta Pixel</h2>
      <p>{pixel.id && <strong>{pixel.id} · </strong>}{t[pixel.state]}</p>
      <p className="admin-note"><strong>Conversions API · {t[api]}</strong>. {t.verify}</p>
    </section>
  );
}
