// "/" sends the visitor to their saved language, or English.
// A static export has no server, so this is a tiny inline script.
const script = `(function(){var l='en';try{var s=localStorage.getItem('sl-locale');if(['en','hi','mr','kok'].indexOf(s)>=0)l=s;}catch(e){}location.replace('/'+l+'/');})();`;

export default function RootRedirect() {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>SaarthiLink</title>
        <noscript>
          <meta httpEquiv="refresh" content="0; url=/en/" />
        </noscript>
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: script }} />
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- plain link: this page sits outside the locale layout */}
        <a href="/en/">SaarthiLink</a>
      </body>
    </html>
  );
}
