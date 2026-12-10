const MARKETING_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap";

const LOADER = `
(function(){
  var href=${JSON.stringify(MARKETING_FONTS_HREF)};
  var l=document.createElement("link");
  l.rel="stylesheet";
  l.href=href;
  l.media="print";
  l.onload=function(){this.media="all"};
  document.head.appendChild(l);
})();
`;

export function MarketingFontLoader() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <script dangerouslySetInnerHTML={{ __html: LOADER }} />
      <noscript>
        <link rel="stylesheet" href={MARKETING_FONTS_HREF} />
      </noscript>
    </>
  );
}