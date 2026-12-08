import React from "react";
import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

export default function RootHtml({ children }: PropsWithChildren) {
  return (
    <html lang="ru">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />

        <title>QAZBEK&apos;S COFFEE — Карта 5+1</title>
        <meta
          name="description"
          content="Искусство в каждой чашке. Мобильное приложение лояльности 5+1 кофейни QAZBEK'S COFFEE."
        />

        {/* PWA & iOS Fullscreen Standalone Meta */}
        <meta name="theme-color" content="#FAF6F0" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="QAZBEK'S COFFEE" />
        <meta name="mobile-web-app-capable" content="yes" />

        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

        <ScrollViewStyleReset />
        <style
          dangerouslySetInnerHTML={{
            __html: `
              html, body {
                margin: 0;
                padding: 0;
                width: 100%;
                height: 100dvh;
                min-height: 100dvh;
                overflow: hidden;
                background-color: #FAF6F0;
                -webkit-tap-highlight-color: transparent;
                -webkit-text-size-adjust: 100%;
              }
              #root {
                display: flex;
                flex: 1;
                width: 100%;
                height: 100dvh;
                min-height: 100dvh;
              }
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
