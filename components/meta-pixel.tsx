// The shared head contains the base snippet, but downloading the SDK and
// emitting events are deferred until Preferences has checked marketing consent.
export function MetaPixelHead({ id }: { id: string }) {
  if (!/^\d{5,25}$/.test(id)) return null;
  return <script id="mypawstory-meta-pixel" dangerouslySetInnerHTML={{ __html: `
(function () {
  var initialized = false;
  window.pawstoryPixel = function (event, data, eventID) {
    if (!/(?:^|;\\s*)pawstory_consent=marketing(?:;|$)/.test(document.cookie)) return;
    if (!initialized) {
      !function(f,b,e,v,n,t,s) {
        if(f.fbq)return;
        n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;
        n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];
        t=b.createElement(e);t.async=!0;t.src=v;t.referrerPolicy='no-referrer';
        s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);
      }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq.disablePushState=true;
      fbq('set', 'autoConfig', false, '${id}');
      fbq('init', '${id}');
      initialized = true;
    }
    fbq('consent', 'grant');
    if (event === "PhotoAdded" || event === "CoverReady") fbq('trackCustom', event, data, {eventID: eventID});
    else fbq('track', event, data, {eventID: eventID});
  };
})();` }} />;
}

export function MetaPixelFallback({ locale }: { locale: string }) {
  // An image isn't valid inside <head>. Check the consent cookie at request
  // time instead of embedding an unconditional third-party URL in static HTML.
  // eslint-disable-next-line @next/next/no-img-element -- The browser must send the visitor's cookies to this route directly.
  return <noscript><img src={`/api/meta/pageview?locale=${locale}`} width="1" height="1" alt="" hidden referrerPolicy="no-referrer" /></noscript>;
}
