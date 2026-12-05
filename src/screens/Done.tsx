import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { formatCount, spaceNote, splitBytes } from '../format';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import type { Session } from '../session';

export function Done({ s }: { s: Session }) {
  const insets = useSafeAreaInsets();
  const r = s.lastRound;
  const pop = useSharedValue(0.6);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    pop.value = withDelay(80, withSpring(1, { damping: 9, stiffness: 180 }));
  }, [pop]);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  if (!r) return null;
  const phone = r.saved.phone;
  const [num, unit] = splitBytes(phone);
  const mins = Math.max(1, Math.round(r.seconds / 60));

  return (
    <View style={[styles.root, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
      <Animated.View style={[styles.badge, popStyle]}>
        <Icon name="check" size={34} color="#fff" stroke={3.4} />
      </Animated.View>
      <Text style={styles.lab}>這一輪整理好了</Text>
      <Animated.Text style={[styles.big, popStyle]}>
        {phone ? num : '0'}
        <Text style={styles.bigUnit}>{phone ? unit : 'MB'}</Text>
      </Animated.Text>
      <Text style={styles.sub}>
        {mins} 分鐘整理了 {r.total} 張・手機可空出
      </Text>
      {r.deleted > 0 && <Text style={styles.note}>{spaceNote(r.saved.cloud)}</Text>}

      <View style={styles.stats}>
        <Stat n={r.deleted} label="刪除" />
        <Stat n={r.kept} label="留下" />
        <Stat n={r.rescued} label="救回" />
      </View>

      {s.finished ? (
        <View style={[styles.next, { backgroundColor: C.lime }]}>
          <Text style={styles.nextTitle}>全部照片都滑完了</Text>
        </View>
      ) : (
        <Chunky label="繼續下一輪" onPress={s.startRound} color={C.sky} shadow={5} style={styles.next}>
          <View style={styles.nextRow}>
            {s.current && <Image source={{ uri: s.current.uri }} style={styles.nextImg} contentFit="cover" />}
            <View style={{ flex: 1 }}>
              <Text style={styles.nextSmall}>下一輪</Text>
              <Text style={styles.nextTitle}>全部照片・再 30 張</Text>
              <Text style={styles.nextSub}>還有 {formatCount(Math.max(0, s.total - s.index))} 張</Text>
            </View>
            <View style={styles.go}>
              <Icon name="chev" size={20} color={C.yellow} stroke={3} />
            </View>
          </View>
        </Chunky>
      )}

      <Pressable onPress={() => s.setPhase('home')} accessibilityRole="button" hitSlop={12}>
        <Text style={styles.home}>回首頁</Text>
      </Pressable>
    </View>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statN}>{n}</Text>
      <Text style={styles.statL}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, alignItems: 'center', paddingHorizontal: 22 },
  badge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: C.mint,
    borderWidth: 3,
    borderColor: C.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
    ...hardShadow(4),
  },
  lab: { color: C.ink, fontSize: 17, fontWeight: '800' },
  big: {
    color: C.ink,
    fontSize: 100,
    fontWeight: '900',
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
    textShadowColor: C.yellow,
    textShadowOffset: { width: 4, height: 4 },
    textShadowRadius: 0,
  },
  bigUnit: { fontSize: 38, letterSpacing: 0 },
  sub: { color: C.sub, fontSize: 16, marginTop: 4 },
  note: { color: C.sub, fontSize: 13, marginTop: 6, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 10, marginVertical: 32, alignSelf: 'stretch' },
  stat: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: C.white,
    borderWidth: BORDER,
    borderColor: C.ink,
    borderRadius: 18,
    paddingVertical: 12,
    ...hardShadow(3),
  },
  statN: { color: C.ink, fontSize: 28, fontWeight: '900', fontVariant: ['tabular-nums'] },
  statL: { color: C.sub, fontSize: 13 },
  next: { alignSelf: 'stretch', borderRadius: 22, padding: 12, borderWidth: BORDER, borderColor: C.ink, alignItems: 'stretch' },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  nextImg: { width: 64, height: 64, borderRadius: 14, borderWidth: 2, borderColor: C.ink },
  nextSmall: { color: C.sub, fontSize: 12, fontWeight: '800' },
  nextTitle: { color: C.ink, fontSize: 18, fontWeight: '900' },
  nextSub: { color: C.sub, fontSize: 13 },
  go: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  home: { color: C.brown, fontSize: 16, fontWeight: '800', marginTop: 24 },
});
