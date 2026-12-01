import React, { useRef, useState } from 'react';
import { Linking, Text, View, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImageManipulator from 'expo-image-manipulator';
import { Button, IconBadge, Loading, styles as ui } from '../../src/components/ui';
import { fetchProductByBarcode } from '../../src/services/openFoodFacts';
import { addDays, todayISO } from '../../src/utils/dates';
import { guardar } from '../../src/services/handoff';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { colors } from '../../src/theme';
import { usePantry } from '../../src/context/PantryContext';

// RECURSO NATIVO: câmera. Dois modos: 'codigo' (lê EAN) e 'foto' (envia à IA).
export default function ScanScreen() {
  const { barcodes } = usePantry();
  const { modo } = useLocalSearchParams();
  const mode = modo === 'codigo' ? 'barcode' : 'photo';
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lockRef = useRef(false);

  if (!permission) return <Loading text="Verificando permissão da câmera…" />;

  // Tratamento de permissão negada: explica, oferece abrir as configurações
  // e um caminho alternativo sem câmera.
  if (!permission.granted) {
    return (
      <View style={[ui.screen, ui.center]}>
        <IconBadge name="camera-outline" />
        <Text style={ui.centerTitle}>Precisamos da câmera</Text>
        <Text style={ui.centerText}>
          {mode === 'barcode'
            ? 'Para ler o código de barras dos produtos.'
            : 'Para fotografar suas compras e a IA cadastrar os itens.'}
          {'\n'}Sem a câmera você ainda pode cadastrar manualmente ou digitando a lista.
        </Text>
        {permission.canAskAgain ? (
          <Button title="Permitir câmera" onPress={requestPermission} />
        ) : (
          <Button title="Abrir configurações" onPress={() => Linking.openSettings()} />
        )}
        <Button title="Cadastrar manualmente" variant="outline" style={{ marginTop: 10 }} onPress={() => router.replace('/item/form')} />
      </View>
    );
  }

  async function onBarcode({ data }) {
    if (lockRef.current) return;
    lockRef.current = true;
    setBusy(true); setMessage('Buscando produto…');
    try {
      // Já cadastrado antes? Usa o que o usuário escolheu (nome, local,
      // categoria e unidade) e só completa com o Open Food Facts.
      const memo = barcodes?.[data];
      const product = memo ? await fetchProductByBarcode(data).catch(() => null) : await fetchProductByBarcode(data);
      router.replace({
        pathname: '/item/form',
        params: { chave: guardar({
          name: memo?.name || product?.name || '',
          category: memo?.category || product?.category || 'Outros',
          location: memo?.location,
          unit: memo?.unit,
          barcode: data,
          source: 'barcode',
          expiresAt: addDays(todayISO(), 30),
          notes: product ? product.packageQuantity : 'Produto não encontrado no Open Food Facts.',
        }) },
      });
    } catch (e) {
      setMessage(`${e.message} Você pode tentar de novo ou preencher manualmente.`);
      setBusy(false);
      setTimeout(() => { lockRef.current = false; }, 1500);
    }
  }

  async function takePhoto() {
    if (!cameraRef.current) return;
    setBusy(true); setMessage('Processando foto…');
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      // reduz a imagem para economizar dados e acelerar a IA
      const small = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true },
      );
      router.replace({ pathname: '/revisao', params: { chave: guardar({ imageBase64: small.base64, imageUri: small.uri }) } });
    } catch {
      setMessage('Não foi possível capturar a foto. Tente novamente.');
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={mode === 'barcode' ? { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] } : undefined}
        onBarcodeScanned={mode === 'barcode' && !busy ? onBarcode : undefined}
      />
      <View style={{ position: 'absolute', top: 20, left: 16, right: 16 }}>
        <Text style={s.hint}>
          {mode === 'barcode' ? 'Aponte para o código de barras' : 'Enquadre as compras, a prateleira ou a nota fiscal'}
        </Text>
        {message ? <Text style={[s.hint, { marginTop: 8 }]}>{message}</Text> : null}
      </View>
      {mode === 'barcode' ? (
        <View pointerEvents="none" style={s.frame} />
      ) : (
        <View style={{ position: 'absolute', bottom: 40, left: 40, right: 40 }}>
          <Button title="Fotografar" onPress={takePhoto} loading={busy} />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  hint: {
    color: '#fff', backgroundColor: 'rgba(0,0,0,0.55)', padding: 10,
    borderRadius: 10, textAlign: 'center', overflow: 'hidden',
  },
  frame: {
    position: 'absolute', top: '35%', left: '12%', right: '12%', height: 160,
    borderWidth: 3, borderColor: colors.primary, borderRadius: 16,
  },
});
