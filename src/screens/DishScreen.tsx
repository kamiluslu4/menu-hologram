import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Hologram from '../components/Hologram';
import { DishCandidate, DishDetail, getDishDetail, searchDish } from '../services/wiki';
import { colors } from '../theme';

type Props = {
  name: string;
  onBack: () => void;
  onFound?: (name: string) => void;
};

export default function DishScreen({ name, onBack, onFound }: Props) {
  const [candidates, setCandidates] = useState<DishCandidate[]>();
  const [selected, setSelected] = useState(0);
  const [detail, setDetail] = useState<DishDetail>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    setError(undefined);
    searchDish(name)
      .then((c) => {
        if (!c.length) setError(`"${name}" için bir sonuç bulunamadı.`);
        setCandidates(c);
        setSelected(0);
      })
      .catch(() => setError('İnternet bağlantısı yok ya da Wikipedia şu an yanıt vermiyor.'));
  }, [name]);

  useEffect(() => {
    const c = candidates?.[selected];
    if (!c) return;
    setDetail(undefined);
    getDishDetail(c)
      .then((d) => {
        setDetail(d);
        onFound?.(name);
      })
      .catch(() => setError('Yemek bilgisi alınamadı.'));
  }, [candidates, selected]);

  const others = candidates?.filter((_, i) => i !== selected).slice(0, 4) ?? [];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable onPress={onBack} style={styles.backWrap}>
        <Text style={styles.back}>‹ Geri</Text>
      </Pressable>

      {error && <Text style={styles.error}>{error}</Text>}

      {!error && !detail && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.muted}>"{name}" aranıyor…</Text>
        </View>
      )}

      {detail && (
        <>
          {detail.image ? (
            <Hologram key={detail.image.url} imageUrl={detail.image.url} />
          ) : (
            <View style={styles.noImage}>
              <Text style={styles.muted}>Bu yemek için serbest lisanslı bir fotoğraf bulunamadı.</Text>
            </View>
          )}

          <View style={styles.info}>
            <Text style={styles.title}>{detail.displayTitle}</Text>
            {detail.description && <Text style={styles.desc}>{detail.description}</Text>}
            {detail.summary && <Text style={styles.summary}>{detail.summary}</Text>}
            {detail.summaryLang === 'en' && (
              <Text style={styles.small}>Türkçe kaynak bulunamadı, açıklama İngilizce.</Text>
            )}

            <Text style={styles.disclaimer}>
              ⓘ Temsili görüntüdür. Restoranda sunum farklı olabilir.
            </Text>

            {detail.image && (
              <Pressable onPress={() => detail.image?.sourcePage && Linking.openURL(detail.image.sourcePage)}>
                <Text style={styles.small}>
                  Fotoğraf: {detail.image.artist ?? 'Bilinmiyor'}
                  {detail.image.license ? ` · ${detail.image.license}` : ''} · Wikimedia Commons
                </Text>
              </Pressable>
            )}
            <Pressable onPress={() => Linking.openURL(detail.articleUrl)}>
              <Text style={styles.link}>Wikipedia'da daha fazlası ›</Text>
            </Pressable>
          </View>

          {others.length > 0 && (
            <View style={styles.info}>
              <Text style={styles.section}>Aradığın bu değil mi?</Text>
              <View style={styles.chips}>
                {others.map((c) => (
                  <Pressable
                    key={c.title}
                    style={styles.chip}
                    onPress={() => setSelected(candidates!.indexOf(c))}
                  >
                    <Text style={styles.chipText}>{c.title}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 52, paddingBottom: 40 },
  backWrap: { paddingHorizontal: 20 },
  back: { color: colors.accent, fontSize: 17 },
  loading: { height: 420, alignItems: 'center', justifyContent: 'center', gap: 14 },
  muted: { color: colors.muted, textAlign: 'center' },
  error: { color: colors.warn, padding: 20, fontSize: 16 },
  noImage: { height: 200, alignItems: 'center', justifyContent: 'center', padding: 30 },
  info: { paddingHorizontal: 20, gap: 10, marginTop: 8 },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  desc: { color: colors.accent, fontSize: 15 },
  summary: { color: colors.text, fontSize: 16, lineHeight: 24, opacity: 0.9 },
  disclaimer: { color: colors.muted, fontSize: 13, marginTop: 6 },
  small: { color: colors.muted, fontSize: 12 },
  link: { color: colors.accent, fontSize: 15, marginTop: 4 },
  section: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  chipText: { color: colors.text, fontSize: 14 },
});
