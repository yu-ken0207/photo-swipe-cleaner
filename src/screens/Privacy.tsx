import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { t } from '../i18n';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';

/** Where the code is published. Opening it hands the address to Safari; the app itself makes no network request */
export const CODE_URL = 'https://github.com/yu-ken0207/photo-swipe-cleaner';

type Props =
  | { mode: 'intro'; onAllow: () => void } // first launch, before asking for photo access
  | { mode: 'view'; onClose: () => void }; // opened again from Home

/** The privacy promise. Fits on one screen with no scrolling */
export function Privacy(props: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 }]}>
      <View style={styles.top}>
        {props.mode === 'view' && (
          <Chunky label={t.close} onPress={props.onClose} shadow={2} style={styles.close} haptic={false}>
            <Icon name="close" size={20} color={C.ink} stroke={2.6} />
          </Chunky>
        )}
      </View>

      <View style={styles.middle}>
        <Image source={require('../../assets/icon.png')} style={styles.icon} contentFit="cover" accessibilityIgnoresInvertColors />
        <Text style={styles.title} accessibilityRole="header">
          {t.privacyTitle}
        </Text>
        <View style={styles.card}>
          {t.privacyPoints.map((x, i) => (
            <View key={x} style={[styles.point, i > 0 && styles.pointLine]}>
              <View style={styles.tick}>
                <Icon name="check" size={14} color={C.white} stroke={3.2} />
              </View>
              <Text style={styles.pointText}>{x}</Text>
            </View>
          ))}
        </View>
        <Pressable onPress={() => Linking.openURL(CODE_URL)} accessibilityRole="link" hitSlop={10} style={styles.code}>
          <Text style={styles.codeText}>{t.seeCode}</Text>
          <Icon name="chev" size={14} color={C.brown} stroke={3} />
        </Pressable>
      </View>

      {props.mode === 'intro' && (
        <Chunky label={t.allowPhotos} onPress={props.onAllow} color={C.yellow} shadow={5} style={styles.cta}>
          <Text style={styles.ctaText}>{t.allowPhotos}</Text>
        </Chunky>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 22 },
  top: { height: 40 },
  close: { width: 40, height: 40, borderRadius: 20 },
  middle: { flex: 1, justifyContent: 'center' },
  icon: { width: 96, height: 96, borderRadius: 22, borderWidth: BORDER, borderColor: C.ink, alignSelf: 'center', marginBottom: 20, transform: [{ rotate: '-5deg' }] },
  title: { color: C.ink, fontSize: 28, fontWeight: '900', textAlign: 'center', lineHeight: 36, marginBottom: 24 },
  card: { backgroundColor: C.white, borderWidth: BORDER, borderColor: C.ink, borderRadius: 20, paddingHorizontal: 16, ...hardShadow(4) },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  pointLine: { borderTopWidth: 1.5, borderTopColor: C.line },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.mint, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  pointText: { color: C.ink, fontSize: 16, fontWeight: '800', flex: 1, lineHeight: 22 },
  code: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'center', paddingVertical: 14, marginTop: 6 },
  codeText: { color: C.brown, fontSize: 15, fontWeight: '800' },
  cta: { height: 60, borderRadius: 20, alignSelf: 'stretch' },
  ctaText: { color: C.ink, fontSize: 18, fontWeight: '900' },
});
