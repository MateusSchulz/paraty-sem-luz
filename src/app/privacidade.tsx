import Head from 'expo-router/head';
import { Link } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

const SECOES: { titulo: string; texto: string }[] = [
  {
    titulo: 'O que coletamos',
    texto:
      'Um identificador anônimo criado pelo próprio app no seu aparelho; o bairro, o status ("sem luz" ou "a luz voltou") e o horário de cada relato; os números de protocolo da Enel que você cadastrar; e, só se você permitir, a localização aproximada do relato.',
  },
  {
    titulo: 'O que não coletamos',
    texto: 'Nome, e-mail, telefone, CPF ou endereço. Você usa o app sem cadastro.',
  },
  {
    titulo: 'Localização',
    texto:
      'É opcional. Serve para sugerir o seu bairro e, mais tarde, para identificar relatos falsos. Guardamos a posição arredondada (cerca de 100 metros), que não aponta a sua casa. Ela nunca aparece no mapa nem nos relatórios e é apagada depois de 12 meses.',
  },
  {
    titulo: 'Para que usamos',
    texto:
      'Para mostrar no mapa quais bairros estão sem luz, listar os protocolos abertos e gerar relatórios públicos com dados agregados por bairro, que podem ser entregues a vereadores, imprensa e órgãos públicos. Os dados também ficam guardados para análises históricas.',
  },
  {
    titulo: 'O que é público',
    texto:
      'A cor de cada bairro, as contagens de relatos, os números de protocolo e os relatórios. Nada disso permite identificar quem relatou.',
  },
  {
    titulo: 'Seus direitos (LGPD)',
    texto:
      'Você pode pedir acesso ou exclusão dos dados ligados ao seu identificador. Como não sabemos quem você é, o pedido precisa vir do próprio aparelho. Contato pelo repositório público do projeto no GitHub (MateusSchulz/paraty-sem-luz).',
  },
];

export default function PrivacidadeScreen() {
  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={styles.miolo} role="main">
      <Head><title>Privacidade · Paraty sem luz</title></Head>
      <Text style={styles.titulo} accessibilityRole="header">Privacidade</Text>
      <Text style={styles.intro}>
        O Paraty sem luz é um projeto comunitário e sem fins lucrativos. Coletamos o mínimo para mostrar onde falta luz
        na cidade.
      </Text>
      {SECOES.map((s) => (
        <View key={s.titulo} style={styles.secao}>
          <Text style={styles.subtitulo}>{s.titulo}</Text>
          <Text style={styles.texto}>{s.texto}</Text>
        </View>
      ))}
      <Text style={styles.data}>Versão de 13 de dezembro de 2026.</Text>
      <Link href="/configuracoes" style={styles.voltar}>Voltar</Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  miolo: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 24, gap: 16 },
  titulo: { fontSize: 32, fontWeight: '700', color: '#1F3A5F' },
  intro: { fontSize: 17, lineHeight: 26, color: '#14202B' },
  secao: { gap: 4 },
  subtitulo: { fontSize: 18, fontWeight: '700', color: '#1F3A5F' },
  texto: { fontSize: 16, lineHeight: 25, color: '#14202B' },
  data: { fontSize: 13, color: '#5B6773' },
  voltar: { color: '#2563EB', fontWeight: '600', fontSize: 15 },
});
