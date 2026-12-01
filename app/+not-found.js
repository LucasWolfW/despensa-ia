import { Link } from 'expo-router';
import { EmptyState, styles as ui } from '../src/components/ui';
import { colors } from '../src/theme';

export default function NaoEncontrado() {
  return (
    <EmptyState
      icon="compass-outline"
      title="Página não encontrada"
      text="Este endereço não existe no app."
      action={<Link href="/" style={[ui.muted, { color: colors.primary, fontWeight: '700' }]}>Voltar ao início</Link>}
    />
  );
}
