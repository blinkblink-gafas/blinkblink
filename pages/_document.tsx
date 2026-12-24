import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        {/* Browser tab icon: small copies of public/images/favicon.png (the 1254 px original). */}
        <link rel="icon" type="image/png" sizes="48x48" href="/images/favicon-48.png" />
        <link rel="icon" type="image/png" sizes="256x256" href="/images/favicon-256.png" />
        <link rel="apple-touch-icon" href="/images/favicon-256.png" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
