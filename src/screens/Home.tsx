import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { formatBytes, splitBytes } from '../format';
import { t } from '../i18n';
import { Icon, type IconName } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import { FinishedCard } from '../components/FinishedCard';
import type { Session } from '../session';
import type { Access } from '../photos';

type Props = { s: Session; access: Access; onPickMore: () => void };

export function Home({ s, access, onPickMore }: Props) {
  const insets = useSafeAreaInsets();
  const phone = s.savedToday.phone;
  const [num, unit] = splitBytes(phone);
  const anyToday = phone > 0 || s.savedToday.cloud > 0;
  const progress = s.total ? s.index / s.total : 0;
  const started = s.index > 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: insets.bottom + 30, paddingHorizontal: 22 }}>
      <Text style={styles.eyebrow}>{t.todayFreed}</Text>
      <Text style={[styles.big, anyToday && { marginBottom: 4 }]}>
        {phone ? num : '0'}
        <Text style={styles.bigUnit}> {phone ? unit : 'MB'}</Text>
      </Text>
      {anyToday && <Text style={styles.note}>{t.spaceNote(s.savedToday.cloud > 0 ? formatBytes(s.savedToday.cloud) : null)}</Text>}

      {access === 'limited' && !s.finished && (
        <Pressable onPress={onPickMore} style={styles.limited} accessibilityRole="button">
          <Text style={styles.limitedText}>{t.limited}</Text>
        </Pressable>
      )}

      {s.finished ? (
        <FinishedCard limited={access === 'limited'} total={s.total} onPickMore={onPickMore} style={styles.finished} />
      ) : (
        <Chunky label={started ? t.resume : t.start} onPress={s.startRound} color={C.yellow} shadow={5} style={styles.continue}>
          <View style={styles.cRow}>
            {s.current ? (
              <Image source={{ uri: s.current.uri }} style={styles.cImg} contentFit="cover" />
            ) : (
              <View style={[styles.cImg, { backgroundColor: C.line }]} />
            )}
            <View style={styles.cBody}>
              <Text style={styles.cLab}>{started ? t.resume : t.start}</Text>
              <Text style={styles.cTitle}>{t.allPhotos}</Text>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${Math.max(2, progress * 100)}%` }]} />
              </View>
              <Text style={styles.cMeta}>
                {s.loaded ? t.homeProgress(s.index, s.total) : t.readingLibrary}
              </Text>
              {!s.unlocked && <Text style={[styles.cMeta, styles.cFree]}>{t.freeLeft(s.freeLeft)}</Text>}
            </View>
            <View style={styles.cGo}>
              <Icon name="chev" size={20} color={C.yellow} stroke={3} />
            </View>
          </View>
        </Chunky>
      )}

      <Text style={styles.sec}>{t.groups}</Text>
      <Group icon="shot" tint={C.peach} title={t.screenshots} count={s.counts.screenshots} locked={!s.unlocked} onPress={() => s.openGroup('screenshots')} />
      <Group icon="video" tint={C.sky} title={t.largeVideos} count={s.counts.videos} locked={!s.unlocked} onPress={() => s.openGroup('videos')} />
      <Group icon="cal" tint={C.lime} title={t.thisMonth} count={s.counts.month} locked={!s.unlocked} onPress={() => s.openGroup('month')} />

      <View style={styles.footer}>
        <Pressable onPress={() => s.setPhase('privacy')} accessibilityRole="button" hitSlop={10}>
          <Text style={styles.restoreText}>{t.privacyLink}</Text>
        </Pressable>
        {!s.unlocked && (
          <Pressable onPress={() => s.setPhase('unlock')} accessibilityRole="button" hitSlop={10}>
            <Text style={styles.restoreText}>{t.restore}</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

type GroupProps = { icon: IconName; tint: string; title: string; count: number; locked: boolean; onPress: () => void };

function Group({ icon, tint, title, count, locked, onPress }: GroupProps) {
  const empty = count === 0 && !locked;
  return (
    <Pressable
      onPress={onPress}
      disabled={empty}
      accessibilityRole="button"
      accessibilityLabel={`${title}${t.separator}${locked ? t.lockedSub : t.itemCount(count)}`}
      style={({ pressed }) => [styles.grp, empty && styles.grpOff, pressed && styles.grpPressed]}
    >
      <View style={[styles.gi, { backgroundColor: tint }]}>
        <Icon name={icon} size={22} color={C.ink} stroke={2} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.gt}>{title}</Text>
        <Text style={styles.gs}>{locked ? t.lockedSub : t.itemCount(count)}</Text>
      </View>
      <Icon name={locked ? 'lock' : 'chev'} size={20} color={C.sub} stroke={2.4} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  eyebrow: { color: C.brown, fontSize: 15, fontWeight: '700' },
  big: { color: C.ink, fontSize: 64, fontWeight: '900', letterSpacing: -1, fontVariant: ['tabular-nums'], marginBottom: 20 },
  bigUnit: { fontSize: 28, fontWeight: '800' },
  note: { color: C.sub, fontSize: 13, fontWeight: '600', marginBottom: 20 },
  limited: { backgroundColor: C.white, borderWidth: BORDER, borderColor: C.ink, borderRadius: 16, padding: 12, marginBottom: 16 },
  limitedText: { color: C.ink, fontSize: 14, fontWeight: '600' },
  continue: { borderRadius: 26, padding: 14, marginBottom: 28, alignItems: 'stretch' },
  cRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cImg: { width: 82, height: 108, borderRadius: 16, borderWidth: BORDER, borderColor: C.ink, transform: [{ rotate: '-4deg' }] },
  cBody: { flex: 1, minWidth: 0 },
  cLab: { color: C.brown, fontSize: 13, fontWeight: '800' },
  cTitle: { color: C.ink, fontSize: 26, fontWeight: '900', marginTop: 2, marginBottom: 10 },
  bar: { height: 12, borderRadius: 6, borderWidth: 2, borderColor: C.ink, backgroundColor: C.white, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.mint },
  cMeta: { color: C.sub, fontSize: 13, marginTop: 8, fontWeight: '600' },
  cFree: { marginTop: 2, color: C.brown, fontWeight: '800' },
  footer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', columnGap: 28, rowGap: 10, paddingVertical: 10, marginTop: 6 },
  finished: { marginBottom: 28 },
  restoreText: { color: C.brown, fontSize: 14, fontWeight: '800' },
  cGo: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  sec: { color: C.brown, fontSize: 14, fontWeight: '800', marginBottom: 10, marginLeft: 4 },
  grp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    backgroundColor: C.white,
    borderWidth: BORDER,
    borderColor: C.ink,
    borderRadius: 20,
    marginBottom: 12,
    ...hardShadow(3),
  },
  grpOff: { opacity: 0.45 },
  grpPressed: { transform: [{ translateX: 2 }, { translateY: 2 }], shadowOffset: { width: 1, height: 1 } },
  gi: { width: 42, height: 42, borderRadius: 12, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  gt: { color: C.ink, fontSize: 17, fontWeight: '800' },
  gs: { color: C.sub, fontSize: 13, marginTop: 1 },
});
