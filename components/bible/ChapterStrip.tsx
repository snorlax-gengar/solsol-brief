import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Radius, Spacing, makeStyles } from '@/constants/theme';

interface ChapterStripProps {
  count: number;
  current: number;
  unit: string;
  onSelect: (chapter: number) => void;
}

const CHIP = 42;
const GAP = 6;

/** 지금 권의 장 번호를 가로로 늘어놓은 띠. 현재 장이 가운데 오도록 따라간다 */
export function ChapterStrip({ count, current, unit, onSelect }: ChapterStripProps) {
  const styles = useStyles();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!width) return;
    const x = Spacing.md + (current - 1) * (CHIP + GAP) - width / 2 + CHIP / 2;
    scrollRef.current?.scrollTo({ x: Math.max(0, x), animated: true });
  }, [current, count, width]);

  return (
    <View
      style={styles.wrap}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {Array.from({ length: count }, (_, i) => {
          const chapter = i + 1;
          const active = chapter === current;
          return (
            <Pressable
              key={chapter}
              onPress={() => onSelect(chapter)}
              accessibilityRole="button"
              accessibilityLabel={`${chapter}${unit}`}
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.chip,
                active && styles.chipActive,
                pressed && !active && styles.chipPressed,
              ]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {chapter}
              </Text>
            </Pressable>
          );
        })}
        <Text style={styles.unit}>{unit}</Text>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((Colors) => ({
  wrap: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: 2,
    paddingBottom: Spacing.sm,
    gap: GAP,
    alignItems: 'center',
  },
  chip: {
    width: CHIP,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  chipActive: {
    backgroundColor: Colors.primary,
  },
  chipPressed: {
    backgroundColor: Colors.surfaceSubtle,
  },
  chipText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
    includeFontPadding: false,
  },
  chipTextActive: {
    color: Colors.textOnPrimary,
    fontWeight: '600',
  },
  unit: {
    fontSize: 13,
    color: Colors.textMuted,
    marginLeft: 2,
  },
}));
