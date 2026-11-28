export const colors = {
  primary: '#2e7d32',
  primaryDark: '#1b5e20',
  accent: '#f9a825',
  bg: '#f5f7f4',
  card: '#ffffff',
  text: '#1c1c1c',
  muted: '#6b7280',
  border: '#dde3dc',
  danger: '#c62828',
};
export const radius = 12;
export const spacing = (n) => n * 8;

// Cabeçalho verde usado por todas as pilhas e abas (Stack e Tabs).
export const headerStyle = {
  headerStyle: { backgroundColor: colors.primary },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
  // Só a seta no "voltar". Sem isto o iOS mostra o nome da rota anterior,
  // e para o grupo das abas esse nome é "(tabs)".
  headerBackButtonDisplayMode: 'minimal',
};
