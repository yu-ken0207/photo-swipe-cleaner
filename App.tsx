import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform, StyleSheet, View } from 'react-native';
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
import { Privacy } from './src/screens/Privacy';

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

  const last = useRef<Access | null>(null);
  const refresh = useCallback(async () => {
    const a = await checkAccess();
    // Switched between some photos and all photos in Settings: read the library again (not mid-round)
    if (last.current && last.current !== a && a !== 'none') s.libraryChanged();
    last.current = a;
    setAccess(a);
    return a;
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      <Privacy
        mode="intro"
        onAllow={async () => {
          const a = await requestAccess();
          last.current = a;
          setAccess(a);
          if (a !== 'none') s.reload();
          else Linking.openSettings();
        }}
      />
    );
  }

  // Picking photos one by one is slow for a big library, so offer Full Access next to the system picker.
  // The picker and Settings both return before the person is done; the library change that follows reloads the photos.
  const pickMore = () => {
    if (Platform.OS === 'web') return void pickMorePhotos();
    Alert.alert(t.morePhotosTitle, t.morePhotosBody, [
      { text: t.addPhotos, onPress: () => void pickMorePhotos() },
      { text: t.allowFull, onPress: () => void Linking.openSettings() },
      { text: t.cancel, style: 'cancel' },
    ]);
  };

  switch (s.phase) {
    case 'swipe':
      return <Swipe s={s} />;
    case 'pending':
      return <Pending s={s} />;
    case 'done':
      return <Done s={s} access={access} onPickMore={pickMore} />;
    case 'unlock':
      return <Unlock s={s} />;
    case 'privacy':
      return <Privacy mode="view" onClose={() => s.setPhase('home')} />;
    default:
      return <Home s={s} access={access} onPickMore={pickMore} />;
  }
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
});
