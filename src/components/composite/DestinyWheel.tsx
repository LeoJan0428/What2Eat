import React, { useMemo, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { spinScapegoatWheel } from '../../engine/decisionEngine';
import { spacing, useAppTheme } from '../../theme';
import type { RestaurantCardDTO } from '../../types/restaurant.dto';
import { AppBox, AppButton, AppCard, AppText } from '../primitives';

export interface DestinyWheelProps {
  candidates: readonly RestaurantCardDTO[];
  onWheelPicked: (chosen: RestaurantCardDTO, blameMessage: string) => void;
}

const WHEEL_SIZE = 264;
const RADIUS = WHEEL_SIZE / 2;
const CENTER = RADIUS;

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleDeg: number,
): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildWedgePath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polarToCartesian(cx, cy, r, endDeg);
  const end = polarToCartesian(cx, cy, r, startDeg);
  const largeArcFlag = endDeg - startDeg <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function formatWedgeLabel(name: string): string {
  return name.length > 6 ? `${name.slice(0, 5)}…` : name;
}

export function DestinyWheel({
  candidates,
  onWheelPicked,
}: DestinyWheelProps): React.ReactElement {
  const theme = useAppTheme();
  const spinAnim = useRef(new Animated.Value(0)).current;
  const totalRotationRef = useRef(0);
  const [spinning, setSpinning] = useState(false);
  const [landedName, setLandedName] = useState<string | null>(null);

  const slices = useMemo(() => candidates.slice(0, 5), [candidates]);
  const wedgeAngle = slices.length > 0 ? 360 / slices.length : 360;

  const sliceColors = useMemo(
    () => [
      theme.primaryGold,
      theme.slateSurface,
      theme.peachAccent,
      theme.card,
      theme.primaryLight,
    ],
    [theme],
  );

  const rotateInterpolate = spinAnim.interpolate({
    inputRange: [0, 36000],
    outputRange: ['0deg', '36000deg'],
  });

  const handleSpin = () => {
    if (spinning || slices.length === 0) {
      return;
    }
    const picked = spinScapegoatWheel(slices);
    if (!picked) {
      return;
    }

    const winnerIdx = Math.max(
      0,
      slices.findIndex((item) => item.id === picked.chosen.id),
    );
    const wedgeCenterDeg = winnerIdx * wedgeAngle + wedgeAngle / 2;
    const alignModDeg = (360 - (wedgeCenterDeg % 360)) % 360;
    const currentMod = totalRotationRef.current % 360;
    const deltaAlign = (alignModDeg - currentMod + 360) % 360;
    const targetRotation = totalRotationRef.current + 360 * 5 + deltaAlign;

    setSpinning(true);
    setLandedName(null);
    totalRotationRef.current = targetRotation;

    Animated.timing(spinAnim, {
      toValue: targetRotation,
      duration: 1450,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setLandedName(picked.chosen.name);
      setTimeout(() => {
        setSpinning(false);
        onWheelPicked(picked.chosen, picked.blameMessage);
      }, 420);
    });
  };

  return (
    <AppCard retro style={{ backgroundColor: theme.surfaceWarm }}>
      <AppBox
        row
        align="center"
        justify="space-between"
        style={{ marginBottom: spacing.md }}
      >
        <AppBox>
          <AppText variant="label" tone="muted" weight="bold">
            代罪羔羊命運輪盤
          </AppText>
          <AppText variant="h2" weight="bold">
            把今天交給 命運輪盤
          </AppText>
        </AppBox>
        <AppBox
          bg="primaryGold"
          borderColor="ink"
          borderWidth={1.5}
          radius={99}
          paddingH={12}
          paddingV={6}
        >
          <AppText variant="caption" weight="bold" tone="ink">
            {`${slices.length} 家候選`}
          </AppText>
        </AppBox>
      </AppBox>

      <AppBox align="center" style={{ marginBottom: spacing.md }}>
        <AppBox
          bg="primary"
          borderColor="ink"
          borderWidth={2}
          radius={99}
          paddingH={12}
          paddingV={3}
          style={{ marginBottom: -10, zIndex: 3 }}
        >
          <AppText variant="label" weight="bold" tone="inverse">
            ▼ 指針
          </AppText>
        </AppBox>

        <Animated.View
          style={{
            width: WHEEL_SIZE,
            height: WHEEL_SIZE,
            borderRadius: RADIUS,
            transform: [{ rotate: rotateInterpolate }],
          }}
        >
          <Svg width={WHEEL_SIZE} height={WHEEL_SIZE} viewBox={`0 0 ${WHEEL_SIZE} ${WHEEL_SIZE}`}>
            <G>
              {slices.length === 1 ? (
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={RADIUS - 4}
                  fill={sliceColors[0]}
                  stroke={theme.ink}
                  strokeWidth={3}
                />
              ) : (
                slices.map((item, idx) => {
                  const startDeg = idx * wedgeAngle;
                  const endDeg = (idx + 1) * wedgeAngle;
                  const midDeg = startDeg + wedgeAngle / 2;
                  const labelPos = polarToCartesian(
                    CENTER,
                    CENTER,
                    RADIUS * 0.62,
                    midDeg,
                  );
                  return (
                    <G key={item.id}>
                      <Path
                        d={buildWedgePath(CENTER, CENTER, RADIUS - 4, startDeg, endDeg)}
                        fill={sliceColors[idx % sliceColors.length]}
                        stroke={theme.ink}
                        strokeWidth={2.5}
                      />
                      <SvgText
                        x={labelPos.x}
                        y={labelPos.y}
                        fill={theme.ink}
                        fontSize={12}
                        fontWeight="bold"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                        transform={`rotate(${midDeg}, ${labelPos.x}, ${labelPos.y})`}
                      >
                        {formatWedgeLabel(item.name)}
                      </SvgText>
                    </G>
                  );
                })
              )}

              <Circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS - 4}
                fill="none"
                stroke={theme.ink}
                strokeWidth={4}
              />
              <Circle
                cx={CENTER}
                cy={CENTER}
                r={22}
                fill={theme.card}
                stroke={theme.ink}
                strokeWidth={3}
              />
              <SvgText
                x={CENTER}
                y={CENTER + 1}
                fill={theme.ink}
                fontSize={11}
                fontWeight="bold"
                textAnchor="middle"
                alignmentBaseline="middle"
              >
                吃
              </SvgText>
            </G>
          </Svg>
        </Animated.View>
      </AppBox>

      <AppBox row wrap justify="center" gap={6} style={{ marginBottom: spacing.md }}>
        {slices.map((item, idx) => (
          <AppBox
            key={item.id}
            bg="card"
            borderColor="border"
            borderWidth={1}
            radius={99}
            paddingH={8}
            paddingV={3}
          >
            <AppText variant="label" tone="muted" numberOfLines={1}>
              {`${idx + 1}. ${item.name}`}
            </AppText>
          </AppBox>
        ))}
      </AppBox>

      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1.5}
        radius={14}
        padding={spacing.sm + 4}
        style={{ marginBottom: spacing.md }}
      >
        <AppText variant="body" weight="bold" align="center">
          {landedName ? `停在：${landedName}！` : '你負責吃，演算法扛責。'}
        </AppText>
        <AppText variant="caption" tone="muted" align="center">
          指針停在哪，今天就吃哪一家。
        </AppText>
      </AppBox>

      <AppButton
        label={spinning ? '命運旋轉中...' : '轉動命運輪盤 →'}
        variant="gold"
        size="lg"
        fullWidth
        loading={spinning}
        disabled={slices.length === 0}
        onPress={handleSpin}
      />
    </AppCard>
  );
}
