import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BORDER, C, hardShadow } from '../theme';
import { formatBytes, formatDuration } from '../format';
import { t } from '../i18n';
import type { Meta, Photo } from '../photos';
import { Stickers } from './Sticker';
import { Icon } from './Icon';

import type { Dir } from '../logic';

export type { Dir };

export type DeckHandle = { fly: (dir: Dir) => void };

type Props = {
  cards: Photo[]; // first one is on top, three at most
  metas: Record<string, Meta>;
  enterFrom?: { id: string; dir: Dir }; // on undo, the card flies back in from this side
  onSwiped: (dir: Dir) => void;
  onOpen: (p: Photo) => void;
};

const SPRING = { damping: 18, stiffness: 220, mass: 0.9 };
const BACK_SCALE = [1, 0.94, 0.88];
const BACK_Y = [0, 14, 28];

export const Deck = forwardRef<DeckHandle, Props>(function Deck({ cards, metas, enterFrom, onSwiped, onOpen }, ref) {
  const { width } = useWindowDimensions();
  const drag = useSharedValue(0); // how far the top card is dragged (0 to 1); the cards behind grow with it
  const topRef = useRef<DeckHandle>(null);
  const topId = cards[0]?.id;

  useImperativeHandle(ref, () => ({ fly: (dir) => topRef.current?.fly(dir) }), []);

  // New top card: the cards behind have already moved up one place, so reset the drag
  useLayoutEffect(() => {
    drag.value = 0;
  }, [topId, drag]);

  return (
    <View style={styles.deck}>
      {cards
        .slice(0, 3)
        .map((p, i) => (
          <Card
            key={p.id}
            ref={i === 0 ? topRef : undefined}
            photo={p}
            meta={metas[p.id]}
            role={i}
            width={width}
            drag={drag}
            enterDir={enterFrom && enterFrom.id === p.id ? enterFrom.dir : undefined}
            onSwiped={onSwiped}
            onOpen={onOpen}
          />
        ))
        .reverse()}
    </View>
  );
});

type CardProps = {
  photo: Photo;
  meta?: Meta;
  role: number;
  width: number;
  drag: SharedValue<number>;
  enterDir?: Dir;
  onSwiped: (dir: Dir) => void;
  onOpen: (p: Photo) => void;
};

const Card = forwardRef<DeckHandle, CardProps>(function Card(
  { photo, meta, role, width, drag, enterDir, onSwiped, onOpen },
  ref,
) {
  const tx = useSharedValue(enterDir ? enterDir * width * 1.3 : 0);
  const ty = useSharedValue(0);
  const crossed = useSharedValue(false);
  const threshold = width * 0.3;
  const isTop = role === 0;
  const date = t.date(new Date(photo.creationTime));

  useEffect(() => {
    if (enterDir) tx.value = withSpring(0, SPRING);
  }, [enterDir, tx]);

  const tick = () => Haptics.selectionAsync();
  const done = (dir: Dir) => {
    Haptics.impactAsync(dir === -1 ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    onSwiped(dir);
  };

  const flyOut = (dir: Dir, velocity = 0) => {
    'worklet';
    drag.value = withTiming(1, { duration: 200 });
    const speed = Math.max(Math.abs(velocity), 1600);
    const dist = width * 1.5 - Math.abs(tx.value);
    tx.value = withTiming(dir * width * 1.5, { duration: Math.min(260, Math.max(140, (dist / speed) * 1000)) }, (fin) => {
      if (fin) runOnJS(done)(dir);
    });
  };

  useImperativeHandle(ref, () => ({
    fly: (dir) => {
      ty.value = withTiming(-20, { duration: 200 });
      flyOut(dir);
    },
  }));

  const pan = Gesture.Pan()
    .enabled(isTop)
    .minDistance(4)
    .onUpdate((e) => {
      tx.value = e.translationX;
      ty.value = e.translationY * 0.35;
      drag.value = Math.min(1, Math.abs(e.translationX) / threshold);
      const over = Math.abs(e.translationX) > threshold;
      if (over !== crossed.value) {
        crossed.value = over;
        runOnJS(tick)();
      }
    })
    .onEnd((e) => {
      const flung = Math.abs(e.velocityX) > 900 && Math.sign(e.velocityX) === Math.sign(tx.value || e.velocityX);
      if (Math.abs(tx.value) > threshold || flung) {
        const dir: Dir = (tx.value || e.velocityX) < 0 ? -1 : 1;
        flyOut(dir, e.velocityX);
      } else {
        tx.value = withSpring(0, SPRING);
        ty.value = withSpring(0, SPRING);
        drag.value = withSpring(0, SPRING);
      }
      crossed.value = false;
    });

  const tap = Gesture.Tap()
    .enabled(isTop)
    .maxDuration(250)
    .onEnd((_e, ok) => {
      if (ok) runOnJS(onOpen)(photo);
    });

  const gesture = Gesture.Race(pan, tap);

  const cardStyle = useAnimatedStyle(() => {
    if (isTop) {
      const rot = interpolate(tx.value, [-width, 0, width], [-12, 0, 12], Extrapolation.CLAMP);
      return { transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${rot}deg` }] };
    }
    const scale = interpolate(drag.value, [0, 1], [BACK_SCALE[role], BACK_SCALE[role - 1]]);
    const y = interpolate(drag.value, [0, 1], [BACK_Y[role], BACK_Y[role - 1]]);
    return { transform: [{ translateY: y }, { scale }] };
  });

  const delStamp = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [-threshold, -20], [1, 0], Extrapolation.CLAMP),
    transform: [{ rotate: '-10deg' }, { scale: interpolate(tx.value, [-threshold, -20], [1, 0.8], Extrapolation.CLAMP) }],
  }));
  const keepStamp = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [20, threshold], [0, 1], Extrapolation.CLAMP),
    transform: [{ rotate: '10deg' }, { scale: interpolate(tx.value, [20, threshold], [0.8, 1], Extrapolation.CLAMP) }],
  }));

  // Dragging right shows the Keep stamp at the top left, so fade the stickers out of its way
  const stickerFade = useAnimatedStyle(() => ({
    opacity: interpolate(tx.value, [0, threshold * 0.5], [1, 0], Extrapolation.CLAMP),
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.card, isTop && hardShadow(6), cardStyle]}
        accessible={isTop}
        accessibilityLabel={t.cardLabel(date, photo.isVideo ? 'video' : photo.live ? 'live' : 'photo', !!meta?.favorite)}
        accessibilityHint={t.cardHint}
      >
        <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" recyclingKey={photo.id} transition={0} />
        <View style={styles.fade} pointerEvents="none" />
        {photo.isVideo && (
          <View style={styles.play} pointerEvents="none">
            <Icon name="play" size={64} color="#fff" />
          </View>
        )}
        <Animated.View style={[styles.stickers, stickerFade]} pointerEvents="none">
          <Stickers photo={photo} favorite={!!meta?.favorite} />
        </Animated.View>
        {isTop && (
          <>
            <Animated.View style={[styles.stamp, styles.stampDel, delStamp]} pointerEvents="none">
              <Icon name="trash" size={24} color="#fff" />
              <Text style={styles.stampText}>{t.del}</Text>
            </Animated.View>
            <Animated.View style={[styles.stamp, styles.stampKeep, keepStamp]} pointerEvents="none">
              <Icon name="check" size={24} color="#fff" stroke={3} />
              <Text style={styles.stampText}>{t.keep}</Text>
            </Animated.View>
          </>
        )}
        <View style={styles.meta} pointerEvents="none">
          <Text style={styles.metaDate}>{date}</Text>
          <View style={styles.metaRow}>
            {photo.isVideo && <Text style={styles.metaSub}>{formatDuration(photo.duration)} · </Text>}
            <Text style={[styles.metaSub, photo.isVideo && styles.metaBig]}>
              {meta ? (meta.onPhone ? formatBytes(meta.bytes) : t.inCloud(formatBytes(meta.bytes))) : ' '}
            </Text>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  deck: { flex: 1 },
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: 30,
    borderWidth: 3,
    borderColor: C.ink,
    backgroundColor: C.line,
    overflow: 'hidden',
  },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '35%', backgroundColor: 'transparent', backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0.6))' },
  play: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  stamp: {
    position: 'absolute',
    top: 28,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: BORDER + 0.5,
    borderColor: C.ink,
    ...hardShadow(3),
  },
  stickers: { position: 'absolute', top: 18, left: 18 },
  stampDel: { right: 22, backgroundColor: C.coral },
  stampKeep: { left: 22, backgroundColor: C.mint },
  stampText: { color: '#fff', fontSize: 24, fontWeight: '900' },
  meta: { position: 'absolute', left: 22, right: 22, bottom: 20 },
  metaDate: { color: '#fff', fontSize: 20, fontWeight: '800' },
  metaRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 2 },
  metaSub: { color: 'rgba(255,255,255,0.88)', fontSize: 14, fontWeight: '600' },
  metaBig: { fontSize: 22, fontWeight: '900', color: '#fff' },
});
