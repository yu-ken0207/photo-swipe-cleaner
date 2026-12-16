import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { formatBytes, splitBytes } from '../format';
import { groupName, t } from '../i18n';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import { FinishedCard } from '../components/FinishedCard';
import type { Session } from '../session';
import type { Access } from '../photos';

export function Done({ s, access, onPickMore }: { s: Session; access: Access; onPickMore: () => void }) {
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
      <Text style={styles.lab}>{t.roundDone}</Text>
      <Animated.Text style={[styles.big, popStyle]}>
        {phone ? num : '0'}
        <Text style={styles.bigUnit}>{phone ? unit : 'MB'}</Text>
      </Animated.Text>
      <Text style={styles.sub}>
        {t.roundSummary(mins, r.total)}
      </Text>
      {r.deleted > 0 && <Text style={styles.note}>{t.spaceNote(r.saved.cloud > 0 ? formatBytes(r.saved.cloud) : null)}</Text>}

      <View style={styles.stats}>
        <Stat n={r.deleted} label={t.statDeleted} />
        <Stat n={r.kept} label={t.statKept} />
        <Stat n={r.rescued} label={t.statRescued} />
      </View>

      {s.finished ? (
        <FinishedCard group={s.group} limited={access === 'limited'} total={s.total} onPickMore={onPickMore} />
      ) : !s.canStart ? (
        <Chunky label={t.outTitle} onPress={() => s.setPhase('unlock')} color={C.yellow} shadow={5} style={styles.next}>
          <View style={styles.nextRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.nextTitle}>{t.outTitle}</Text>
              <Text style={styles.nextSub}>{t.outSub}</Text>
            </View>
            <View style={styles.go}>
              <Icon name="chev" size={20} color={C.yellow} stroke={3} />
            </View>
          </View>
        </Chunky>
      ) : (
        <Chunky label={t.nextRoundButton} onPress={s.startRound} color={C.sky} shadow={5} style={styles.next}>
          <View style={styles.nextRow}>
            {s.current && <Image source={{ uri: s.current.uri }} style={styles.nextImg} contentFit="cover" />}
            <View style={{ flex: 1 }}>
              <Text style={styles.nextSmall}>{t.nextRound}</Text>
              <Text style={styles.nextTitle}>{t.nextRoundTitle(groupName(s.group), Math.min(s.nextSize, Math.max(0, s.total - s.index)))}</Text>
              <Text style={styles.nextSub}>{t.remaining(Math.max(0, s.total - s.index))}</Text>
            </View>
            <View style={styles.go}>
              <Icon name="chev" size={20} color={C.yellow} stroke={3} />
            </View>
          </View>
        </Chunky>
      )}

      <Pressable onPress={() => s.setPhase('home')} accessibilityRole="button" hitSlop={12}>
        <Text style={styles.home}>{t.backHome}</Text>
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
