import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { formatBytes } from '../format';
import { t } from '../i18n';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import { Stickers } from '../components/Sticker';
import type { Session } from '../session';

export function Pending({ s }: { s: Session }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cell = (width - 44 - 12) / 3;
  const n = s.toDelete.length;
  const space = s.toDeleteSpace;
  const gain = space.phone > 0 ? t.gainPhone(formatBytes(space.phone)) : space.cloud > 0 ? t.gainCloud(formatBytes(space.cloud)) : '';

  return (
    <View style={[styles.root, { paddingTop: insets.top + 8 }]}>
      <View style={styles.top}>
        <Pressable onPress={() => s.setPhase('swipe')} accessibilityRole="button" accessibilityLabel={t.backToSwiping} hitSlop={12}>
          <Icon name="back" size={28} color={C.ink} stroke={2.6} />
        </Pressable>
        <View>
          <Text style={styles.title}>{t.pendingTitle}</Text>
          <Text style={styles.sub}>{t.pendingHint(s.pending.length)}</Text>
        </View>
      </View>

      {s.favoritesKept > 0 && (
        <View style={styles.favNote}>
          <Icon name="heart" size={18} color={C.coral} />
          <Text style={styles.favNoteText}>{t.favoritesKept(s.favoritesKept)}</Text>
        </View>
      )}

      <FlatList
        data={s.pending}
        keyExtractor={(p) => p.id}
        numColumns={3}
        columnWrapperStyle={{ gap: 6 }}
        contentContainerStyle={{ gap: 6, paddingHorizontal: 22, paddingBottom: 170 }}
        renderItem={({ item }) => {
          const kept = s.isKept(item.id);
          const fav = s.isFavorite(item.id);
          const meta = s.metas[item.id];
          return (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                s.flip(item.id);
              }}
              accessibilityRole="button"
              accessibilityLabel={t.cellLabel(fav, kept)}
              style={[styles.cell, { width: cell, height: cell * 1.33 }]}
            >
              <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={item.id} />
              {kept ? (
                <View style={styles.rescued}>
                  <Icon name="restore" size={fav ? 22 : 26} color="#fff" />
                  <Text style={styles.rescuedText}>{fav ? t.favoriteKept : t.kept}</Text>
                </View>
              ) : (
                meta && (
                  <View style={styles.sz}>
                    <Text style={styles.szText}>{meta.onPhone ? '' : 'iCloud '}{formatBytes(meta.bytes)}</Text>
                  </View>
                )
              )}
              <Stickers photo={item} favorite={fav} small style={styles.stickers} />
            </Pressable>
          );
        }}
      />

      <View style={[styles.foot, { paddingBottom: insets.bottom + 18 }]}>
        <Text style={styles.note}>{t.recentlyDeleted}</Text>
        <Chunky
          label={n ? t.deleteCount(n) : t.nothingToDelete}
          onPress={s.confirmDelete}
          color={n ? C.coral : C.mint}
          shadow={5}
          style={styles.cta}
          disabled={s.deleting}
        >
          {s.deleting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <View style={styles.ctaRow}>
              {n > 0 && <Icon name="trash" size={22} color="#fff" />}
              <Text style={styles.ctaText}>{n ? `${t.deleteCount(n)}${gain ? `${t.separator}${gain}` : ''}` : t.nothingToDelete}</Text>
            </View>
          )}
        </Chunky>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, marginTop: 10, marginBottom: 18 },
  title: { color: C.ink, fontSize: 30, fontWeight: '900' },
  sub: { color: C.sub, fontSize: 14, marginTop: 2 },
  cell: { borderRadius: 14, borderWidth: BORDER, borderColor: C.ink, overflow: 'hidden', backgroundColor: C.line },
  sz: { position: 'absolute', right: 6, bottom: 6, backgroundColor: C.ink, borderRadius: 9, paddingHorizontal: 7, paddingVertical: 2 },
  szText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  rescued: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(43,33,24,0.62)', alignItems: 'center', justifyContent: 'center', gap: 4 },
  rescuedText: { color: '#fff', fontSize: 12.5, fontWeight: '900', textAlign: 'center', lineHeight: 17 },
  stickers: { position: 'absolute', top: 6, left: 6 },
  favNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 22,
    marginBottom: 12,
    padding: 10,
    backgroundColor: C.white,
    borderWidth: BORDER,
    borderColor: C.ink,
    borderRadius: 16,
    ...hardShadow(3),
  },
  favNoteText: { flex: 1, color: C.ink, fontSize: 13.5, fontWeight: '700' },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 22, paddingTop: 14, backgroundColor: C.bg },
  note: { color: C.sub, fontSize: 12.5, textAlign: 'center', marginBottom: 12 },
  cta: { height: 62, borderRadius: 20 },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '900' },
});
