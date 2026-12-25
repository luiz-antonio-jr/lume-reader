import { useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  View,
  type AccessibilityActionEvent,
  type LayoutChangeEvent,
} from 'react-native';
import { useTheme } from '@/presentation/theme/theme-context';

export interface LumeSliderProps {
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly value: number;
  readonly accessibilityLabel: string;
  readonly testID?: string;
  readonly onValueChange: (value: number) => void;
  readonly onSlidingComplete?: (value: number) => void;
}

function clampAndStep(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.max(min, Math.min(max, raw));
  const stepped = min + Math.round((clamped - min) / step) * step;
  return Math.max(min, Math.min(max, stepped));
}

export function LumeSlider({
  min,
  max,
  step = 1,
  value,
  accessibilityLabel,
  testID,
  onValueChange,
  onSlidingComplete,
}: LumeSliderProps) {
  const { colors, radius } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const stateRef = useRef({
    trackWidth: 0,
    min,
    max,
    step,
    value,
    onValueChange,
    onSlidingComplete,
  });

  useEffect(() => {
    stateRef.current = {
      ...stateRef.current,
      min,
      max,
      step,
      value,
      onValueChange,
      onSlidingComplete,
    };
  }, [min, max, step, value, onValueChange, onSlidingComplete]);

  const [panResponder, setPanResponder] = useState<ReturnType<typeof PanResponder.create> | null>(
    null,
  );

  useEffect(() => {
    const computeValue = (locationX: number) => {
      const s = stateRef.current;
      if (s.trackWidth <= 0 || s.max <= s.min) {
        return s.min;
      }
      const ratio = Math.max(0, Math.min(1, locationX / s.trackWidth));
      return clampAndStep(s.min + ratio * (s.max - s.min), s.min, s.max, s.step);
    };

    setPanResponder(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event) => {
          const next = computeValue(event.nativeEvent.locationX);
          stateRef.current.value = next;
          stateRef.current.onValueChange(next);
        },
        onPanResponderMove: (event) => {
          const next = computeValue(event.nativeEvent.locationX);
          if (next !== stateRef.current.value) {
            stateRef.current.value = next;
            stateRef.current.onValueChange(next);
          }
        },
        onPanResponderRelease: () => {
          stateRef.current.onSlidingComplete?.(stateRef.current.value);
        },
      }),
    );
  }, []);

  const handleLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    stateRef.current.trackWidth = width;
    setTrackWidth(width);
  };

  const handleAccessibilityAction = (event: AccessibilityActionEvent) => {
    const current = stateRef.current.value;
    if (event.nativeEvent.actionName === 'increment') {
      const next = clampAndStep(current + step, min, max, step);
      onValueChange(next);
      onSlidingComplete?.(next);
    } else if (event.nativeEvent.actionName === 'decrement') {
      const next = clampAndStep(current - step, min, max, step);
      onValueChange(next);
      onSlidingComplete?.(next);
    }
  };

  const range = Math.max(1, max - min);
  const ratio = Math.max(0, Math.min(1, (value - min) / range));
  const thumbSize = 18;
  const thumbLeft = trackWidth > 0 ? ratio * Math.max(0, trackWidth - thumbSize) : 0;

  return (
    <View
      testID={testID}
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAccessibilityAction}
      onLayout={handleLayout}
      style={styles.touchArea}
      {...(panResponder ? panResponder.panHandlers : undefined)}
    >
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.surfaceContainerHighest,
            borderRadius: radius.full,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${ratio * 100}%`,
              backgroundColor: colors.primary,
              borderRadius: radius.full,
            },
          ]}
        />
      </View>
      <View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            left: thumbLeft,
            backgroundColor: colors.primary,
            borderColor: colors.surface,
            borderRadius: radius.full,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: {
    height: 32,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderWidth: 2,
  },
});
