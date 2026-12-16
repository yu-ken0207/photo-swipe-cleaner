import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { C } from './src/theme';
import { t } from './src/i18n';
import { checkAccess, pickMorePhotos, requestAccess, type Access } from './src/photos';
import { useSession } from './src/session';
import { Home } from './src/screens/Home';
import { Swipe } from './src/screens/Swipe';
import { Pending } from './src/screens/Pending';
import { Done } from './src/screens/Done';
import { Unlock } from './src/screens/Unlock';
import { Chunky } from './src/components/Chunky';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <Main />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Main() {
  const [access, setAccess] = useState<Access | null>(null);
  const s = useSession();

  const refresh = useCallback(async () => {
    const a = await checkAccess();
    setAccess(a);
    return a;
  }, []);

  useEffect(() => {
    refresh().then((a) => {
      if (a !== 'none') s.reload();
    });
    // Check access again when coming back from Settings
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') refresh();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (access === null) return <View style={styles.fill} />;

  if (access === 'none') {
    return (
      <View style={[styles.fill, styles.center]}>
        <Text style={styles.h}>{t.introTitle}</Text>
        <Text style={styles.p}>{t.introBody}</Text>
        <Chunky
          label={t.allowPhotos}
          color={C.yellow}
          shadow={5}
          style={styles.cta}
          onPress={async () => {
            const a = await requestAccess();
            setAccess(a);
            if (a !== 'none') s.reload();
            else Linking.openSettings();
          }}
        >
          <Text style={styles.ctaText}>{t.allowPhotos}</Text>
        </Chunky>
      </View>
    );
  }

  const pickMore = async () => {
    await pickMorePhotos();
    s.reload();
  };

  switch (s.phase) {
    case 'swipe':
      return <Swipe s={s} />;
    case 'pending':
      return <Pending s={s} />;
    case 'done':
      return <Done s={s} />;
    case 'unlock':
      return <Unlock s={s} />;
    default:
      return <Home s={s} access={access} onPickMore={pickMore} />;
  }
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  h: { color: C.ink, fontSize: 30, fontWeight: '900', textAlign: 'center', lineHeight: 40 },
  p: { color: C.sub, fontSize: 16, textAlign: 'center', marginTop: 14, lineHeight: 24 },
  cta: { marginTop: 32, height: 60, borderRadius: 20, alignSelf: 'stretch' },
  ctaText: { color: C.ink, fontSize: 18, fontWeight: '900' },
});
