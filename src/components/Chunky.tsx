import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { BORDER, C, hardShadow } from '../theme';

type Props = {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  color?: string;
  shadow?: number;
  disabled?: boolean;
  children: React.ReactNode;
  label: string;
  haptic?: boolean;
};

/** 粗框加硬陰影的按鈕；按下時往陰影的位置壓下去 */
export function Chunky({ onPress, style, color = C.white, shadow = 4, disabled, children, label, haptic = true }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={() => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: color },
        hardShadow(pressed ? 1 : shadow),
        pressed && { transform: [{ translateX: shadow - 1 }, { translateY: shadow - 1 }] },
        disabled && { opacity: 0.45 },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: BORDER, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
});
