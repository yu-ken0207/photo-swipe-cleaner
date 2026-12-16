import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, C, hardShadow } from '../theme';
import { t } from '../i18n';
import { Icon } from '../components/Icon';
import { Chunky } from '../components/Chunky';
import { TEST_PURCHASE, buyUnlimited, restorePurchase, storeError, usePrice } from '../purchase';
import type { PurchaseResult } from '../iap';
import type { Session } from '../session';

/** The one-time unlock. Fits on one screen with no scrolling */
export function Unlock({ s }: { s: Session }) {
  const insets = useSafeAreaInsets();
  // Small phones (iPhone SE): tighter spacing so the page still fits without scrolling
  const small = useWindowDimensions().height < 700;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [detail, setDetail] = useState('');
  const price = usePrice();

  const run = async (fn: () => Promise<PurchaseResult>, failed: string) => {
    setBusy(true);
    setMsg('');
    setDetail('');
    const result = await fn().catch((): PurchaseResult => 'failed');
    setBusy(false);
    if (result === 'done') return s.markUnlocked();
    setDetail(storeError());
    if (result === 'pending') setMsg(t.pendingApproval);
    else if (result === 'none') setMsg(t.noPurchase);
    else if (result === 'failed') setMsg(failed);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 16 }]}>
      <Chunky label={t.close} onPress={() => s.setPhase('home')} shadow={2} style={styles.close} haptic={false}>
        <Icon name="close" size={20} color={C.ink} stroke={2.6} />
      </Chunky>

      <View style={styles.middle}>
        <Image source={require('../../assets/icon.png')} style={[styles.icon, small && styles.iconSmall]} contentFit="cover" accessibilityIgnoresInvertColors />
        <Text style={[styles.title, small && styles.titleSmall]}>{s.unlocked ? t.unlockedTitle : t.unlockTitle}</Text>
        <Text style={[styles.body, small && styles.bodySmall]}>{s.unlocked ? t.unlockedBody : t.unlockBody}</Text>

        {!s.unlocked && (
          <View style={styles.card}>
            {t.unlockPoints.map((x, i) => (
              <View key={x} style={[styles.point, small && styles.pointSmall, i > 0 && styles.pointLine]}>
                <View style={styles.tick}>
                  <Icon name="check" size={14} color={C.white} stroke={3.2} />
                </View>
                <Text style={[styles.pointText, small && styles.pointTextSmall]}>{x}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {s.unlocked ? (
        <Chunky label={t.keepSwiping} onPress={s.startRound} color={C.yellow} shadow={5} style={styles.cta}>
          <Text style={styles.ctaText}>{t.keepSwiping}</Text>
        </Chunky>
      ) : (
        <>
          <Chunky label={t.unlockBuy(price)} onPress={() => run(buyUnlimited, t.buyFailed)} color={C.yellow} shadow={5} style={styles.cta} disabled={busy}>
            <Text style={styles.ctaText}>{busy ? t.working : t.unlockBuy(price)}</Text>
          </Chunky>
          <View style={styles.links}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => run(restorePurchase, t.restoreFailed)} hitSlop={10}>
              <Text style={styles.link}>{t.restore}</Text>
            </Pressable>
          </View>
          {!!msg && <Text style={styles.msg}>{msg}</Text>}
          {!!detail && (
            <Text selectable style={styles.detail}>
              {t.storeResponse}
              {detail}
            </Text>
          )}
          {TEST_PURCHASE && <Text style={styles.detail}>{t.testBuild}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg, paddingHorizontal: 22 },
  close: { width: 40, height: 40, borderRadius: 20 },
  middle: { flex: 1, justifyContent: 'center' },
  icon: { width: 96, height: 96, borderRadius: 22, borderWidth: BORDER, borderColor: C.ink, alignSelf: 'center', marginBottom: 20, transform: [{ rotate: '-5deg' }] },
  iconSmall: { width: 60, height: 60, borderRadius: 14, marginBottom: 10 },
  title: { color: C.ink, fontSize: 30, fontWeight: '900', textAlign: 'center' },
  titleSmall: { fontSize: 24 },
  body: { color: C.sub, fontSize: 15, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 24, paddingHorizontal: 6 },
  bodySmall: { fontSize: 14, lineHeight: 19, marginTop: 4, marginBottom: 14 },
  card: { backgroundColor: C.white, borderWidth: BORDER, borderColor: C.ink, borderRadius: 20, paddingHorizontal: 16, ...hardShadow(4) },
  point: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 },
  pointSmall: { paddingVertical: 9 },
  pointLine: { borderTopWidth: 1.5, borderTopColor: C.line },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.mint, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  pointText: { color: C.ink, fontSize: 16, fontWeight: '800', flex: 1 },
  pointTextSmall: { fontSize: 14 },
  cta: { height: 60, borderRadius: 20, alignSelf: 'stretch' },
  ctaText: { color: C.ink, fontSize: 18, fontWeight: '900' },
  links: { alignItems: 'center', paddingTop: 16, paddingBottom: 6 },
  link: { color: C.brown, fontSize: 14, fontWeight: '800' },
  msg: { color: C.coral, fontSize: 13, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  detail: { color: C.sub, fontSize: 11, textAlign: 'center', marginTop: 4 },
});
