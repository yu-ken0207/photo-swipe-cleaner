import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { t } from '../i18n';
import { videoFile, type Photo } from '../photos';

/** Plays a video with sound and the system controls; a video only in iCloud is downloaded first */
export function VideoPlayer({ photo }: { photo: Photo }) {
  const [uri, setUri] = useState<string | null | undefined>(undefined); // undefined while reading the file

  useEffect(() => {
    let live = true;
    videoFile(photo).then((u) => live && setUri(u));
    return () => {
      live = false;
    };
  }, [photo]);

  if (uri === undefined)
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  if (uri === null) return <CantPlay />;
  return <Playing uri={uri} />;
}

function Playing({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });

  if (status === 'error') return <CantPlay />;
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
}

function CantPlay() {
  return (
    <View style={styles.center}>
      <Text style={styles.msg}>{t.cantPlay}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  msg: { color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center', paddingHorizontal: 30 },
});
