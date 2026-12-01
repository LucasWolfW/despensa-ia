// Tema escuro em verde-floresta, o mesmo da apresentação: fundo verde-escuro,
// cartões um tom acima e destaque âmbar para as ações principais.
export const colors = {
  bg: '#17301F',          // fundo das telas
  surface: '#132819',     // cabeçalho e barra de abas
  card: '#21402B',        // cartões e campos
  cardAlt: '#1C3825',     // campos de texto
  border: '#2F553A',
  text: '#F6F4EE',
  muted: '#A9BFAE',
  primary: '#E8A33D',     // botões e destaques (âmbar)
  onPrimary: '#17301F',   // texto sobre o âmbar
  accent: '#7BC47F',      // verde claro: chips ativos e ícones
  onAccent: '#132819',
  danger: '#FF8A80',
  onDanger: '#3A1210',
  warnBg: '#3D3420',
  errorBg: '#4A2424',
  infoBg: '#22452E',
};
export const radius = 16;
export const spacing = (n) => n * 8;

// Cabeçalho no mesmo verde do fundo, usado por todas as pilhas e abas (Stack e Tabs).
export const headerStyle = {
  headerStyle: { backgroundColor: colors.bg },
  headerShadowVisible: false,
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '800', fontSize: 20 },
  contentStyle: { backgroundColor: colors.bg },
  sceneStyle: { backgroundColor: colors.bg },
  // Só a seta no "voltar". Sem isto o iOS mostra o nome da rota anterior,
  // e para o grupo das abas esse nome é "(tabs)".
  headerBackButtonDisplayMode: 'minimal',
};
