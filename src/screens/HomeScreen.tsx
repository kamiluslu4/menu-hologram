import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme';

type Props = {
  history: string[];
  onSearch: (name: string) => void;
  onPhoto: (uri: string) => void;
};

const EXAMPLES = ['Khachapuri', 'Pierogi', 'Bibimbap', 'Shakshuka', 'Paella', 'Pad thai'];

export default function HomeScreen({ history, onSearch, onPhoto }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();

  const pick = async (fromCamera: boolean) => {
    setError(undefined);
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setError('Kamera izni verilmedi.');
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const res = fromCamera
        ? await ImagePicker.launchCameraAsync(opts)
        : await ImagePicker.launchImageLibraryAsync(opts);
      if (!res.canceled && res.assets[0]) onPhoto(res.assets[0].uri);
    } catch (e: any) {
      setError(e?.message ?? 'Fotoğraf alınamadı.');
    }
  };

  const submit = () => {
    if (text.trim()) onSearch(text.trim());
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.logo}>◎ Menü Hologram</Text>
      <Text style={styles.subtitle}>Menüde bilmediğin bir yemek mi var? Ne olduğunu göstereyim.</Text>

      <Pressable style={[styles.button, styles.primary]} onPress={() => pick(true)}>
        <Text style={styles.primaryText}>📷  Menüyü tara</Text>
      </Pressable>
      <Pressable style={styles.button} onPress={() => pick(false)}>
        <Text style={styles.buttonText}>🖼  Galeriden menü fotoğrafı seç</Text>
      </Pressable>

      <Text style={styles.or}>ya da adını yaz</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="ör. Khachapuri"
          placeholderTextColor={colors.muted}
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          returnKeyType="search"
          autoCorrect={false}
        />
        <Pressable style={[styles.go, !text.trim() && { opacity: 0.4 }]} onPress={submit}>
          <Text style={styles.primaryText}>Göster</Text>
        </Pressable>
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.section}>{history.length ? 'Son baktıkların' : 'Dene'}</Text>
      <View style={styles.chips}>
        {(history.length ? history : EXAMPLES).map((n) => (
          <Pressable key={n} style={styles.chip} onPress={() => onSearch(n)}>
            <Text style={styles.chipText}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 72, gap: 12 },
  logo: { color: colors.accent, fontSize: 30, fontWeight: '800', letterSpacing: 0.5 },
  subtitle: { color: colors.muted, fontSize: 16, marginBottom: 20, lineHeight: 22 },
  button: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primary: { backgroundColor: colors.accent, borderColor: colors.accent },
  primaryText: { color: '#001018', fontWeight: '700', fontSize: 16 },
  buttonText: { color: colors.text, fontSize: 16 },
  or: { color: colors.muted, textAlign: 'center', marginVertical: 8 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
  },
  go: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingHorizontal: 18,
    justifyContent: 'center',
  },
  error: { color: colors.warn },
  section: { color: colors.muted, marginTop: 24, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { color: colors.text },
});
