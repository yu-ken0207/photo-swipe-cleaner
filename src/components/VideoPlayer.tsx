import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { t } from '../i18n';
import type { Photo } from '../photos';

/**
 * Plays a video with sound and the system controls. The photo library address (ph://) has to be loaded
 * asynchronously: iOS then hands over a file the app may read, downloading it from iCloud first if needed.
 * A plain file path from the library cannot be played: the app is not allowed to read it.
 */
export function VideoPlayer({ photo }: { photo: Photo }) {
  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
  });
  const [failed, setFailed] = useState(false);
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  useEffect(() => {
    let live = true;
    setFailed(false);
    player
      .replaceAsync(photo.uri)
      .then(() => live && player.play())
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [player, photo.uri]);

  if (failed || status === 'error')
    return (
      <View style={styles.center}>
        <Text style={styles.msg}>{t.cantPlay}</Text>
      </View>
    );
  return (
    <>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />
      {status !== 'readyToPlay' && (
        <View style={styles.center} pointerEvents="none">
          <ActivityIndicator size="large" color="#fff" />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  msg: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center', paddingHorizontal: 30 },
});
