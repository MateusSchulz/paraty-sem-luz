import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

// CSS de impressão do relatório (web). Um +html customizado quebra a injeção
// dos scripts no export estático do SDK 58, por isso vai por aqui.
const CSS_WEB =
  '@media print{a[href="/"],[role=button]{display:none!important}' +
  'body{-webkit-print-color-adjust:exact;print-color-adjust:exact;overflow:visible!important}}';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.lang = 'pt-BR';
    const style = document.createElement('style');
    style.textContent = CSS_WEB;
    document.head.appendChild(style);

    // App instalável e utilizável com internet ruim (PWA).
    const base = process.env.EXPO_BASE_URL ?? '';
    const tags = [
      Object.assign(document.createElement('link'), { rel: 'manifest', href: `${base}/manifest.webmanifest` }),
      Object.assign(document.createElement('link'), { rel: 'apple-touch-icon', href: `${base}/icones/apple-touch-icon.png` }),
      Object.assign(document.createElement('meta'), { name: 'theme-color', content: '#1F3A5F' }),
      Object.assign(document.createElement('meta'), { name: 'apple-mobile-web-app-capable', content: 'yes' }),
      Object.assign(document.createElement('meta'), { name: 'apple-mobile-web-app-title', content: 'Sem luz' }),
    ];
    tags.forEach((t) => document.head.appendChild(t));
    if (!__DEV__ && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register(`${base}/sw.js`, { scope: `${base}/` }).catch(() => {});
    }
    return () => {
      style.remove();
      tags.forEach((t) => t.remove());
    };
  }, []);

  return <Stack screenOptions={{ headerShown: false, title: 'Paraty sem luz' }} />;
}
