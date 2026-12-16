import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BORDER, C } from '../theme';
import { t } from '../i18n';
import type { Group } from '../logic';
import { Chunky } from './Chunky';

type Props = { group?: Group; limited: boolean; total: number; onPickMore: () => void; style?: StyleProp<ViewStyle> };

/**
 * Every photo has been swiped. With only some photos shared, say so plainly and offer to add more,
 * so it does not look like the whole library is done. Sharing only some photos is a fine choice: no push to share all.
 * At the end of a group, only that group is done.
 */
export function FinishedCard({ group = 'all', limited, total, onPickMore, style }: Props) {
  const inGroup = group !== 'all';
  return (
    <View style={[styles.card, style]}>
      <Text style={styles.title}>{inGroup ? t.groupDone : !limited ? t.allDone : total === 0 ? t.limitedNone : t.limitedDone(total)}</Text>
      <Text style={styles.sub}>{inGroup ? t.groupDoneSub : !limited ? t.newPhotosLater : total === 0 ? t.limitedNoneSub : t.limitedDoneSub}</Text>
      {limited && !inGroup && (
        <Chunky label={t.addPhotos} onPress={onPickMore} shadow={3} style={styles.button}>
          <Text style={styles.buttonText}>{t.addPhotos}</Text>
        </Chunky>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.lime, borderRadius: 26, padding: 16, borderWidth: BORDER, borderColor: C.ink, alignSelf: 'stretch' },
  title: { color: C.ink, fontSize: 24, fontWeight: '900' },
  sub: { color: C.sub, fontSize: 14, fontWeight: '600', marginTop: 6 },
  button: { height: 48, borderRadius: 16, marginTop: 14 },
  buttonText: { color: C.ink, fontSize: 16, fontWeight: '900' },
});
