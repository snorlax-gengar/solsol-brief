import React, { useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Pressable,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';
import {
  Radius,
  Spacing,
  LightColors,
  useColors,
  makeStyles,
} from '@/constants/theme';
import { DiaryEntry } from '@/services/storage';
import { SeasonBackground, SummerShade } from '@/components/SeasonBackground';
import { SeasonParticles } from '@/components/SeasonParticles';
import { FruitShape, FRUIT_WORDS } from '@/components/FruitShape';
import { SeasonDecor } from '@/components/SeasonDecor';
import { seasonColors } from '@/constants/seasons';
import { getSeason, Season } from '@/utils/season';
import {
  FruitPosition,
  getFruitPositions,
  getStageName,
  getTreeStageInfo,
  MAX_VISIBLE_FRUITS,
  TREE_VIEWBOX_HEIGHT,
  TREE_VIEWBOX_WIDTH,
  TreeStage,
} from '@/utils/tree';

interface TreeCanvasProps {
  entries: DiaryEntry[];
  onSelectEntry?: (entry: DiaryEntry) => void;
  highlightedEntryId?: string | null;
  compact?: boolean;
  /** 지정하지 않으면 오늘의 계절. 위젯 그림을 만들 때 쓴다 */
  season?: Season;
}

interface FruitBadgeProps {
  entry: DiaryEntry;
  position: FruitPosition;
  isHighlighted: boolean;
  onPress: () => void;
}

function InteractiveFruit({
  entry,
  position,
  isHighlighted,
  onPress,
}: FruitBadgeProps) {
  const Colors = useColors();
  const styles = useStyles();
  const season = getSeason();
  const [scaleAnim] = useState(() => new Animated.Value(isHighlighted ? 0.1 : 1));
  const [pulseAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (isHighlighted) {
      scaleAnim.setValue(0.15);
      pulseAnim.setValue(1);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 95,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(1);
    }
  }, [isHighlighted, scaleAnim, pulseAnim]);

  const haloColor =
    position.variant === 'coral' ? Colors.accentCoral : Colors.accentGold;

  const leftPct = `${(position.x / TREE_VIEWBOX_WIDTH) * 100}%` as const;
  const topPct = `${(position.y / TREE_VIEWBOX_HEIGHT) * 100}%` as const;

  const haloScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1.9, 0.9],
  });

  return (
    <Animated.View
      style={[
        styles.fruitAnchor,
        {
          left: leftPct,
          top: topPct,
          transform: [
            { translateX: -18 },
            { translateY: -18 },
            { scale: Animated.multiply(scaleAnim, position.scale) },
          ],
        },
      ]}
    >
      {isHighlighted && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fruitHalo,
            {
              backgroundColor: haloColor,
              opacity: pulseAnim,
              transform: [{ scale: haloScale }],
            },
          ]}
        />
      )}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${entry.date} 신앙일기 ${FRUIT_WORDS[season].name} 보기`}
        style={({ pressed }) => [
          styles.fruitTouchTarget,
          pressed && styles.fruitPressed,
        ]}
      >
        <Svg width={season === 'summer' ? 26 : 28} height={season === 'summer' ? 26 : 28} viewBox="0 0 26 26">
          <FruitShape season={season} variant={position.variant} colors={Colors} />
        </Svg>
      </Pressable>
    </Animated.View>
  );
}

/**
 * enabled가 아니면 기본 색 (새싹은 계절과 상관없이 초록).
 * 위젯 그림(forceLight)은 화면 모드와 상관없이 밝은 색을 쓴다.
 */
function useSeasonColors(season: Season, enabled: boolean, forceLight: boolean) {
  const current = useColors();
  const isDarkScheme = useColorScheme() === 'dark';
  const base = forceLight ? LightColors : current;
  return enabled ? seasonColors(base, season, isDarkScheme && !forceLight) : base;
}

function TreeStageArtwork({
  stage,
  season,
  compact,
}: {
  stage: TreeStage;
  season: Season;
  compact: boolean;
}) {
  const Colors = useSeasonColors(season, stage >= 3, compact);
  switch (stage) {
    case 1:
      return (
        <G>
          {/* 부드러운 흙더미 */}
          <Ellipse cx={160} cy={234} rx={58} ry={14} fill={Colors.soilLight} />
          <Path
            d="M114 234 Q160 206 206 234 Z"
            fill={Colors.soil}
          />
          {/* 씨앗 */}
          <G transform="translate(160, 212)">
            <Path
              d="M0 -13 C7 -5, 9 4, 0 10 C-9 4, -7 -5, 0 -13 Z"
              fill={Colors.accentGoldDark}
            />
            <Path
              d="M-2 -8 C1 -4, 2 1, -1 5"
              stroke={Colors.accentGold}
              strokeWidth={1.8}
              strokeLinecap="round"
              fill="none"
            />
          </G>
          {/* 따스한 기운 반짝임 */}
          <Circle cx={142} cy={188} r={2.4} fill={Colors.accentGold} opacity={0.85} />
          <Circle cx={180} cy={184} r={1.8} fill={Colors.accentCoral} opacity={0.65} />
          <Circle cx={160} cy={176} r={2.8} fill={Colors.accentGold} opacity={0.9} />
        </G>
      );

    case 2:
      return (
        <G>
          {/* 흙더미 */}
          <Ellipse cx={160} cy={235} rx={62} ry={14} fill={Colors.soilLight} />
          <Path d="M112 235 Q160 212 208 235 Z" fill={Colors.soil} />
          {/* 연한 줄기 */}
          <Path
            d="M160 226 Q158 198 160 174"
            stroke={Colors.primary}
            strokeWidth={5.5}
            strokeLinecap="round"
            fill="none"
          />
          {/* 왼쪽 떡잎 */}
          <Path
            d="M159 194 C132 192, 118 172, 134 158 C149 154, 158 174, 159 194 Z"
            fill={Colors.leafMid}
          />
          <Path
            d="M156 189 Q142 178 135 167"
            stroke={Colors.primarySoft}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
          {/* 오른쪽 떡잎 */}
          <Path
            d="M161 188 C188 186, 202 164, 186 152 C171 148, 162 168, 161 188 Z"
            fill={Colors.leafLight}
          />
          <Path
            d="M164 183 Q178 171 185 161"
            stroke={Colors.primarySoft}
            strokeWidth={1.5}
            strokeLinecap="round"
            fill="none"
          />
          {/* 새싹 끝 작은 잎 */}
          <Path
            d="M160 176 C152 160, 160 144, 168 156 C172 164, 165 173, 160 176 Z"
            fill={Colors.primary}
          />
        </G>
      );

    case 3:
      return (
        <G>
          {/* 그림자 & 흙 */}
          <Ellipse cx={160} cy={238} rx={66} ry={13} fill="rgba(74,124,89,0.12)" />
          <Ellipse cx={160} cy={236} rx={42} ry={9} fill={Colors.soil} />
          {/* 어린 묘목 줄기 */}
          <Path
            d="M154 234 Q157 195 156 156 L164 156 Q163 195 166 234 Z"
            fill="url(#trunkGrad)"
          />
          {/* 작은 가지 */}
          <Path
            d="M158 178 Q144 166 135 154"
            stroke={Colors.trunk}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M162 172 Q176 160 185 150"
            stroke={Colors.trunk}
            strokeWidth={4}
            strokeLinecap="round"
            fill="none"
          />
          {/* 풍성해지기 시작한 수관 */}
          <Circle cx={132} cy={146} r={34} fill={Colors.leafDark} />
          <Circle cx={188} cy={146} r={34} fill={Colors.leafDark} />
          <Circle cx={160} cy={126} r={42} fill={Colors.leafMid} />
          <Circle cx={142} cy={136} r={28} fill={Colors.leafMid} />
          <Circle cx={178} cy={136} r={28} fill={Colors.leafMid} />
          <Circle cx={160} cy={116} r={28} fill={Colors.leafLight} opacity={0.85} />
        </G>
      );

    case 4:
      return (
        <G>
          {/* 바닥 그림자 */}
          <Ellipse cx={160} cy={240} rx={84} ry={15} fill="rgba(74,124,89,0.13)" />
          <Ellipse cx={160} cy={236} rx={48} ry={10} fill={Colors.soil} />
          {/* 단단한 줄기와 뿌리 */}
          <Path
            d="M144 236 Q152 204 152 152 L168 152 Q168 204 176 236 Z"
            fill="url(#trunkGrad)"
          />
          <Path
            d="M156 176 Q134 160 120 144"
            stroke={Colors.trunk}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M164 172 Q186 156 200 142"
            stroke={Colors.trunk}
            strokeWidth={6}
            strokeLinecap="round"
            fill="none"
          />
          {/* 풍성한 다층 수관 */}
          <Circle cx={108} cy={144} r={38} fill={Colors.leafDark} />
          <Circle cx={212} cy={144} r={38} fill={Colors.leafDark} />
          <Circle cx={160} cy={142} r={54} fill={Colors.leafDark} />
          <Circle cx={126} cy={112} r={42} fill={Colors.leafMid} />
          <Circle cx={194} cy={112} r={42} fill={Colors.leafMid} />
          <Circle cx={160} cy={96} r={48} fill={Colors.leafMid} />
          <Circle cx={142} cy={126} r={34} fill={Colors.leafLight} opacity={0.78} />
          <Circle cx={182} cy={124} r={32} fill={Colors.leafLight} opacity={0.75} />
          <Circle cx={160} cy={86} r={32} fill={Colors.leafLight} opacity={0.85} />
        </G>
      );

    case 5:
    default:
      return (
        <G>
          {/* 바닥 그림자 & 뿌리 */}
          <Ellipse cx={160} cy={242} rx={102} ry={16} fill="rgba(74,124,89,0.14)" />
          <Ellipse cx={160} cy={237} rx={58} ry={11} fill={Colors.soil} />
          {/* 웅장한 나무 기둥 */}
          <Path
            d="M136 238 Q150 206 149 144 L171 144 Q170 206 184 238 Z"
            fill="url(#trunkGrad)"
          />
          <Path
            d="M153 176 Q124 156 106 138"
            stroke={Colors.trunk}
            strokeWidth={7.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M167 174 Q196 154 214 136"
            stroke={Colors.trunk}
            strokeWidth={7.5}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M160 156 L160 118"
            stroke={Colors.trunkDark}
            strokeWidth={6}
            strokeLinecap="round"
          />
          {/* 큰 나무의 5겹 수관 */}
          <Circle cx={94} cy={142} r={44} fill={Colors.leafDark} />
          <Circle cx={226} cy={142} r={44} fill={Colors.leafDark} />
          <Circle cx={160} cy={138} r={66} fill={Colors.leafDark} />

          <Circle cx={112} cy={104} r={48} fill={Colors.leafMid} />
          <Circle cx={208} cy={104} r={48} fill={Colors.leafMid} />
          <Circle cx={160} cy={82} r={54} fill={Colors.leafMid} />
          <Circle cx={90} cy={130} r={34} fill={Colors.leafMid} />
          <Circle cx={230} cy={130} r={34} fill={Colors.leafMid} />

          <Circle cx={132} cy={112} r={38} fill={Colors.leafLight} opacity={0.78} />
          <Circle cx={188} cy={112} r={38} fill={Colors.leafLight} opacity={0.78} />
          <Circle cx={160} cy={72} r={38} fill={Colors.leafLight} opacity={0.86} />

          {/* 은혜의 빛 반짝임 */}
          <Circle cx={72} cy={78} r={2.8} fill={Colors.accentGold} opacity={0.85} />
          <Circle cx={248} cy={74} r={2.4} fill={Colors.accentGold} opacity={0.85} />
          <Circle cx={160} cy={26} r={2.2} fill={Colors.accentGold} opacity={0.75} />
        </G>
      );
  }
}

export function TreeCanvas({
  entries,
  onSelectEntry,
  highlightedEntryId,
  compact = false,
  season: seasonProp,
}: TreeCanvasProps) {
  const season = seasonProp ?? getSeason();
  const Colors = useSeasonColors(season, true, compact);
  const styles = useStyles();
  const isDark = useColorScheme() === 'dark' && !compact;
  const totalFruits = entries.length;
  const stageInfo = useMemo(() => getTreeStageInfo(totalFruits), [totalFruits]);

  // 최신순 entries 중 최대 MAX_VISIBLE_FRUITS개를 나무 위에 표시
  const visibleEntries = useMemo(
    () => entries.slice(0, MAX_VISIBLE_FRUITS),
    [entries],
  );

  const fruitPositions = useMemo(
    () => getFruitPositions(stageInfo.stage, visibleEntries.length),
    [stageInfo.stage, visibleEntries.length],
  );

  const overflowCount = Math.max(0, totalFruits - MAX_VISIBLE_FRUITS);

  return (
    <View style={[styles.wrapper, compact && styles.wrapperCompact]}>
      <View
        style={[
          styles.canvasBox,
          compact && styles.canvasBoxCompact,
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          // compact(위젯)는 정사각 칸을 채우도록 좌우를 잘라낸다.
          viewBox={
            compact
              ? `${(TREE_VIEWBOX_WIDTH - TREE_VIEWBOX_HEIGHT) / 2} 0 ${TREE_VIEWBOX_HEIGHT} ${TREE_VIEWBOX_HEIGHT}`
              : `0 0 ${TREE_VIEWBOX_WIDTH} ${TREE_VIEWBOX_HEIGHT}`
          }
        >
          <Defs>
            <LinearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor={Colors.trunkDark} />
              <Stop offset="55%" stopColor={Colors.trunk} />
              <Stop offset="100%" stopColor="#8E694E" />
            </LinearGradient>
            <LinearGradient id="meadowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={Colors.meadowTop} />
              <Stop offset="100%" stopColor={Colors.meadowBottom} />
            </LinearGradient>
          </Defs>

          {/* 계절 배경 */}
          <SeasonBackground season={season} isDark={isDark} />

          {/* 부드러운 언덕 배경 */}
          <Path
            d="M0 236 Q85 216 160 226 Q240 236 320 220 L320 280 L0 280 Z"
            fill="url(#meadowGrad)"
          />

          {/* 잔디 디테일 */}
          <Path
            d="M44 236 Q42 228 38 225 M48 236 Q50 227 54 224"
            stroke={Colors.leafMid}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={0.55}
            fill="none"
          />
          <Path
            d="M270 234 Q268 226 264 223 M275 234 Q277 225 282 222"
            stroke={Colors.leafMid}
            strokeWidth={1.8}
            strokeLinecap="round"
            opacity={0.55}
            fill="none"
          />

          {/* 성장 단계별 나무 */}
          <SummerShade season={season} stage={stageInfo.stage} />
          <TreeStageArtwork stage={stageInfo.stage} season={season} compact={compact} />
          <SeasonDecor season={season} stage={stageInfo.stage} />

          {/* compact 모드(위젯 그림·미리보기)에서는 SVG 안에 직접 그린다 */}
          {compact &&
            fruitPositions.map((pos, idx) => (
              <G
                key={`compact-fruit-${idx}`}
                transform={`translate(${pos.x}, ${pos.y}) scale(${(season === 'summer' ? 0.65 : 0.72) * pos.scale}) translate(-13, -13)`}
              >
                <FruitShape season={season} variant={pos.variant} colors={Colors} />
              </G>
            ))}
        </Svg>

        {!compact && <SeasonParticles season={season} />}

        {/* 인터랙티브 열매 오버레이 (홈 화면용) */}
        {!compact &&
          visibleEntries.map((entry, idx) => {
            const pos = fruitPositions[idx];
            if (!pos) return null;
            return (
              <InteractiveFruit
                key={entry.id}
                entry={entry}
                position={pos}
                isHighlighted={highlightedEntryId === entry.id}
                onPress={() => onSelectEntry?.(entry)}
              />
            );
          })}

        {/* 열매 개수 초과 배지 */}
        {!compact && overflowCount > 0 && (
          <View style={styles.overflowBadge}>
            <Text style={styles.overflowBadgeText}>
              총 {FRUIT_WORDS[season].name} {totalFruits}{FRUIT_WORDS[season].unit} (+{overflowCount})
            </Text>
          </View>
        )}
      </View>

      {!compact && (
        <View style={styles.metaContainer}>
          <Text style={styles.stageTitle}>
            {getStageName(stageInfo.stage, season)} · {FRUIT_WORDS[season].name} {totalFruits}{FRUIT_WORDS[season].unit}
          </Text>
          <Text style={styles.stageDescription}>
            {totalFruits > 0
              ? `${FRUIT_WORDS[season].object} 누르면 그날의 묵상이 보여요`
              : stageInfo.description}
          </Text>
          {stageInfo.remainingForNext > 0 && (
            <Text style={styles.nextStageHint}>
              다음 단계까지 {stageInfo.remainingForNext}개
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((Colors, Typography) => ({
  wrapper: {
    alignItems: 'center',
    width: '100%',
  },
  wrapperCompact: {
    flex: 1,
    justifyContent: 'center',
  },
  canvasBox: {
    width: '100%',
    maxWidth: 340,
    aspectRatio: TREE_VIEWBOX_WIDTH / TREE_VIEWBOX_HEIGHT,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: Radius.lg,
    backgroundColor: Colors.canvas,
  },
  canvasBoxCompact: {
    overflow: 'hidden',
    maxWidth: undefined,
    aspectRatio: 1,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  fruitAnchor: {
    position: 'absolute',
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fruitHalo: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: Radius.full,
  },
  fruitTouchTarget: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fruitPressed: {
    transform: [{ scale: 1.18 }],
  },
  overflowBadge: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    backgroundColor: Colors.accentCoralSoft,
    borderColor: Colors.accentCoral,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  overflowBadgeText: {
    ...Typography.badge,
    color: Colors.accentCoralDark,
  },
  metaContainer: {
    alignItems: 'center',
    marginTop: Spacing.md,
    gap: 5,
  },
  stageTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  stageDescription: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  nextStageHint: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500',
  },
}));
