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
    return () => style.remove();
  }, []);

  return <Stack screenOptions={{ headerShown: false, title: 'Paraty sem luz' }} />;
}
