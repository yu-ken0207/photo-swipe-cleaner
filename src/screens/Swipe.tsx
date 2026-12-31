import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { groupName, t } from '../i18n';
import { Deck, type DeckHandle } from '../components/Deck';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import { VideoPlayer } from '../components/VideoPlayer';
import type { Session } from '../session';
import type { Photo } from '../photos';

export function Swipe({ s }: { s: Session }) {
  const insets = useSafeAreaInsets();
  const deck = useRef<DeckHandle>(null);
  const [open, setOpen] = useState<Photo | null>(null);
  const busy = useRef(false);

  // When a button is tapped quickly, wait for the last card to fly off
  const fly = (dir: -1 | 1) => {
    if (busy.current || !s.current) return;
    busy.current = true;
    deck.current?.fly(dir);
    setTimeout(() => (busy.current = false), 230);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 6, paddingBottom: insets.bottom + 18 }]}>
      <View style={styles.top}>
        <Chunky label={t.backHome} onPress={() => s.setPhase('home')} shadow={2} style={styles.close} haptic={false}>
          <Icon name="close" size={20} color={C.ink} stroke={2.6} />
        </Chunky>
        <View style={styles.prog}>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${(s.roundDone / s.roundSize) * 100}%` }]} />
          </View>
          <Text style={styles.progText}>
            {t.swipeProgress(s.roundDone, s.roundSize, groupName(s.group), s.index, s.total)}
          </Text>
        </View>
        <Pressable
          onPress={s.goPending}
          disabled={s.pending.length === 0}
          accessibilityRole="button"
          accessibilityLabel={t.pendingLabel(s.pending.length)}
          style={[styles.pill, s.pending.length === 0 && { opacity: 0.5 }]}
        >
          <Icon name="trash" size={16} color="#fff" stroke={2.4} />
          <Text style={styles.pillText}>{t.pendingPill(s.pending.length)}</Text>
        </Pressable>
      </View>

      <View style={styles.deckWrap}>
        {s.current ? (
          <Deck ref={deck} cards={s.cards} metas={s.metas} enterFrom={s.enterFrom} onSwiped={s.swiped} onOpen={setOpen} />
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>{s.loaded ? t.allDone : t.loading}</Text>
          </View>
        )}
      </View>

      <View style={styles.hint}>
        <Text style={[styles.hintText, { color: C.coral }]}>← {t.del}</Text>
        <Text style={[styles.hintText, { color: C.mintDark }]}>{t.keep} →</Text>
      </View>

      <View style={styles.btns}>
        <Chunky label={t.del} onPress={() => fly(-1)} color={C.coral} style={styles.bigBtn} haptic={false} disabled={!s.current}>
          <Icon name="x" size={30} color="#fff" stroke={3.2} />
        </Chunky>
        <Chunky label={t.undo} onPress={s.undo} color={C.yellow} style={styles.smallBtn} disabled={!s.canUndo}>
          <Icon name="undo" size={22} color={C.ink} stroke={2.6} />
        </Chunky>
        <Chunky label={t.keep} onPress={() => fly(1)} color={C.mint} style={styles.bigBtn} haptic={false} disabled={!s.current}>
          <Icon name="check" size={32} color="#fff" stroke={3.4} />
        </Chunky>
      </View>

      <Modal visible={!!open} animationType="fade" onRequestClose={() => setOpen(null)} presentationStyle="overFullScreen" transparent>
        <View style={styles.full}>
          {open?.isVideo ? (
            <VideoPlayer photo={open} />
          ) : (
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(null)} accessibilityLabel={t.close}>
              {open && <Image source={{ uri: open.uri }} style={StyleSheet.absoluteFill} contentFit="contain" />}
            </Pressable>
          )}
          <Pressable
            style={[styles.fullClose, { top: insets.top + 10 }]}
            onPress={() => setOpen(null)}
            accessibilityRole="button"
            accessibilityLabel={t.close}
            hitSlop={10}
          >
            <Icon name="close" size={22} color={C.ink} stroke={2.6} />
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18 },
  close: { width: 40, height: 40, borderRadius: 20 },
  prog: { flex: 1, alignItems: 'center', gap: 5 },
  bar: { alignSelf: 'stretch', height: 12, borderRadius: 6, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.mint },
  progText: { color: C.sub, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.coral,
    borderWidth: BORDER,
    borderColor: C.ink,
    borderRadius: 20,
    paddingHorizontal: 11,
    height: 40,
    ...hardShadow(2),
  },
  pillText: { color: '#fff', fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] },
  deckWrap: { flex: 1, marginHorizontal: 20, marginTop: 20, marginBottom: 6 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: C.sub, fontSize: 18, fontWeight: '700' },
  hint: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 36, paddingTop: 14 },
  hintText: { fontSize: 13, fontWeight: '900' },
  btns: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 30, marginTop: 10 },
  bigBtn: { width: 76, height: 76, borderRadius: 38 },
  smallBtn: { width: 54, height: 54, borderRadius: 27 },
  full: { flex: 1, backgroundColor: 'rgba(43,33,24,0.96)' },
  fullClose: {
    position: 'absolute',
    right: 18,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: C.white,
    borderWidth: BORDER,
    borderColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
