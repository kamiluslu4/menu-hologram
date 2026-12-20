import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { extractDishNames, isOcrAvailable } from '../services/ocr';
import { colors } from '../theme';

type Props = {
  photoUri: string;
  onBack: () => void;
  onSelect: (name: string) => void;
};

export default function ScanScreen({ photoUri, onBack, onSelect }: Props) {
  const ocr = isOcrAvailable();
  const [names, setNames] = useState<string[]>();
  const [error, setError] = useState<string>();
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (!ocr) return;
    extractDishNames(photoUri)
      .then(setNames)
      .catch((e) => setError(e?.message ?? 'Yazı okunamadı.'));
  }, [photoUri]);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}>
        <Text style={styles.back}>‹ Geri</Text>
      </Pressable>
      <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="cover" />

      {!ocr && (
        <Text style={styles.note}>
          Menüden yazı okuma, telefonun yerel yazı tanıma modülünü kullanır. Bu modül Expo Go
          içinde yok; uygulamanın "development build" sürümünde çalışır. Şimdilik yemeğin adını
          aşağıya yazabilirsin.
        </Text>
      )}

      {ocr && !names && !error && (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.muted}>Menü okunuyor…</Text>
        </View>
      )}
      {error && <Text style={styles.note}>{error}</Text>}

      {names && (
        <>
          <Text style={styles.section}>
            {names.length ? 'Hangi yemeğe bakmak istersin?' : 'Yemek adı bulunamadı, elle yazabilirsin.'}
          </Text>
          {names.map((n) => (
            <Pressable key={n} style={styles.item} onPress={() => onSelect(n)}>
              <Text style={styles.itemText}>{n}</Text>
              <Text style={styles.arrow}>◎</Text>
            </Pressable>
          ))}
        </>
      )}

      <TextInput
        style={styles.input}
        placeholder="Yemeğin adını yaz"
        placeholderTextColor={colors.muted}
        value={manual}
        onChangeText={setManual}
        onSubmitEditing={() => manual.trim() && onSelect(manual.trim())}
        returnKeyType="search"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, paddingTop: 60, gap: 10 },
  back: { color: colors.accent, fontSize: 17, marginBottom: 6 },
  photo: { width: '100%', height: 200, borderRadius: 14, backgroundColor: colors.panel },
  note: {
    color: colors.warn,
    backgroundColor: 'rgba(255,207,90,0.08)',
    padding: 12,
    borderRadius: 10,
    lineHeight: 20,
  },
  loading: { flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12 },
  muted: { color: colors.muted },
  section: { color: colors.muted, marginTop: 8, fontSize: 14 },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
  },
  itemText: { color: colors.text, fontSize: 16, flex: 1 },
  arrow: { color: colors.accent, fontSize: 18 },
  input: {
    marginTop: 10,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
  },
});
