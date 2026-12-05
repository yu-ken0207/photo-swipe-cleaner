import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { BORDER, C, hardShadow } from '../theme';
import { formatDuration } from '../format';
import { Icon } from './Icon';
import type { Photo } from '../photos';

/**
 * 卡片和待刪除格子左上角的貼紙：喜好（黃色）、原況或影片（白色）。
 * small 用在待刪除的小格子。
 */
export function Stickers({
  photo,
  favorite,
  small,
  style,
}: {
  photo: Photo;
  favorite: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const kind = photo.isVideo ? `影片 ${formatDuration(photo.duration)}` : photo.live ? '原況' : null;
  if (!favorite && !kind) return null;
  const sz = small ? s.small : s.big;
  return (
    <View style={[s.row, small && s.rowSmall, style]} pointerEvents="none">
      {favorite && (
        <View style={[s.sticker, sz.box, s.fav]}>
          <Icon name="heart" size={sz.icon} color={C.coral} />
          <Text style={[s.text, sz.text]}>喜好</Text>
        </View>
      )}
      {kind && (
        <View style={[s.sticker, sz.box, s.kind]}>
          <Icon name={photo.isVideo ? 'video' : 'live'} size={sz.icon} color={C.ink} stroke={2.2} />
          <Text style={[s.text, sz.text]}>{kind}</Text>
        </View>
      )}
    </View>
  );
}

const s = {
  ...StyleSheet.create({
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, maxWidth: '80%' },
    rowSmall: { gap: 4 },
    sticker: { flexDirection: 'row', alignItems: 'center', borderColor: C.ink },
    fav: { backgroundColor: C.yellow, transform: [{ rotate: '-6deg' }] },
    kind: { backgroundColor: C.white },
    text: { color: C.ink, fontWeight: '900' },
  }),
  big: {
    box: { gap: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 14, borderWidth: BORDER, ...hardShadow(3) },
    icon: 17,
    text: { fontSize: 15 },
  },
  small: {
    box: { gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8, borderWidth: 2, ...hardShadow(2) },
    icon: 11,
    text: { fontSize: 10.5 },
  },
};
