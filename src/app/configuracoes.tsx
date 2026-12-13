import Head from 'expo-router/head';
import { Link, useRouter, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { dados } from '@/lib/dados';

const ITENS: { titulo: string; descricao: string; href: Href }[] = [
  { titulo: 'Privacidade', descricao: 'O que coletamos e como usamos', href: '/privacidade' },
  { titulo: 'Relatório para a Câmara', descricao: 'Horas sem luz e protocolos por bairro', href: '/relatorio' },
];

export default function ConfiguracoesScreen() {
  const router = useRouter();
  return (
    <ScrollView style={{ backgroundColor: '#F5F7F9' }} contentContainerStyle={styles.miolo} role="main">
      <Head><title>Configurações · Paraty sem luz</title></Head>
      <Text style={styles.titulo} accessibilityRole="header">Configurações</Text>
      <View style={styles.lista}>
        {ITENS.map((item, i) => (
          <Pressable
            key={item.titulo}
            accessibilityRole="link"
            onPress={() => router.push(item.href)}
            style={[styles.item, i > 0 && styles.divisor]}
          >
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitulo}>{item.titulo}</Text>
                <Text style={styles.itemDescricao}>{item.descricao}</Text>
              </View>
            <Text style={styles.seta}>›</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.sobre}>
        Projeto comunitário e sem fins lucrativos.{dados.modo === 'simulado' ? ' Versão de teste com dados simulados.' : ''}
      </Text>
      <Link href="/" style={styles.voltar}>Voltar ao mapa</Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  miolo: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24, gap: 16 },
  titulo: { fontSize: 28, fontWeight: '700', color: '#1F3A5F' },
  lista: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden' },
  item: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  divisor: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: '#D5DCE3' },
  itemTitulo: { fontSize: 16, fontWeight: '600', color: '#14202B' },
  itemDescricao: { fontSize: 13, color: '#5B6773', marginTop: 2 },
  seta: { fontSize: 24, color: '#6B7784' },
  sobre: { fontSize: 13, color: '#5B6773' },
  voltar: { color: '#1F3A5F', fontWeight: '700', fontSize: 15, paddingVertical: 8 },
});
