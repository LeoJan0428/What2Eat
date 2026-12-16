import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useAppTheme } from '../../theme';
import type { RestaurantCardDTO } from '../../types/restaurant.dto';
import { AppBox } from '../primitives';

export interface ActiveWheelSpin {
  spinId: string;
  winnerId: string;
  durationMs: number;
}

export interface WheelCanvasProps {
  candidates: readonly RestaurantCardDTO[];
  centerLabel?: string;
  activeSpin?: ActiveWheelSpin | null;
  onSpinComplete?: (spinId: string, winner: RestaurantCardDTO) => void;
}

const WHEEL_SIZE = 276;
const RADIUS = WHEEL_SIZE / 2;
const CENTER = RADIUS;
const OUTER_RIM_RADIUS = RADIUS - 10;
const INNER_RIM_RADIUS = OUTER_RIM_RADIUS - 8;
const PIE_RADIUS = INNER_RIM_RADIUS - 2;
const HUB_RADIUS = 22;
const DIAL_TICK_COUNT = 36;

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

function formatWedgeName(name: string, sliceCount: number): string {
  const maxChars = sliceCount <= 6 ? 6 : 4;
  if (name.length <= maxChars) {
    return name;
  }
  return `${name.slice(0, maxChars - 1)}…`;
}

export function WheelCanvas({
  candidates,
  centerLabel = 'W2E',
  activeSpin = null,
  onSpinComplete,
}: WheelCanvasProps): React.ReactElement {
  const theme = useAppTheme();
  const spinAnim = useRef(new Animated.Value(0)).current;
  const totalRotationRef = useRef(0);
  const lastHandledSpinIdRef = useRef<string | null>(null);

  const slices = useMemo(() => candidates.slice(0, 20), [candidates]);
  const slicesRef = useRef(slices);
  slicesRef.current = slices;

  const onSpinCompleteRef = useRef(onSpinComplete);
  onSpinCompleteRef.current = onSpinComplete;

  const wedgeAngle = slices.length > 0 ? 360 / slices.length : 360;

  const sliceColors = useMemo(
    () => [
      theme.primaryGold,
      theme.peachAccent,
      theme.munchHeroPad,
      theme.slateSurface,
      theme.primary,
    ],
    [theme],
  );

  const dialTicks = useMemo(
    () =>
      Array.from({ length: DIAL_TICK_COUNT }, (_, idx) => {
        const angle = idx * (360 / DIAL_TICK_COUNT);
        const outer = polarToCartesian(CENTER, CENTER, OUTER_RIM_RADIUS - 1, angle);
        const inner = polarToCartesian(
          CENTER,
          CENTER,
          idx % 3 === 0 ? INNER_RIM_RADIUS - 1 : INNER_RIM_RADIUS + 2,
          angle,
        );
        return { idx, outer, inner };
      }),
    [],
  );

  const rotateInterpolate = spinAnim.interpolate({
    inputRange: [0, 360000],
    outputRange: ['0deg', '360000deg'],
  });

  const spinId = activeSpin?.spinId ?? null;
  const spinWinnerId = activeSpin?.winnerId ?? null;
  const spinDurationMs = activeSpin?.durationMs ?? 0;

  useEffect(() => {
    if (!spinId || !spinWinnerId) {
      return;
    }
    if (lastHandledSpinIdRef.current === spinId) {
      return;
    }
    const currentSlices = slicesRef.current;
    if (currentSlices.length === 0) {
      return;
    }

    lastHandledSpinIdRef.current = spinId;
    const foundIdx = currentSlices.findIndex(
      (item) => item.id === spinWinnerId,
    );
    const winnerIdx = foundIdx >= 0 ? foundIdx : 0;
    const winner = currentSlices[winnerIdx];
    const currentWedgeAngle = 360 / currentSlices.length;
    const wedgeCenterDeg = winnerIdx * currentWedgeAngle + currentWedgeAngle / 2;
    const alignModDeg = (360 - (wedgeCenterDeg % 360)) % 360;
    const currentMod = totalRotationRef.current % 360;
    const deltaAlign = (alignModDeg - currentMod + 360) % 360;
    const targetRotation = totalRotationRef.current + 360 * 5 + deltaAlign;

    totalRotationRef.current = targetRotation;
    Animated.timing(spinAnim, {
      toValue: targetRotation,
      duration: Math.max(400, spinDurationMs),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished && winner) {
        onSpinCompleteRef.current?.(spinId, winner);
      }
    });
  }, [spinId, spinWinnerId, spinDurationMs, spinAnim]);

  const showNames = slices.length <= 10;
  const labelFontSize = slices.length <= 6 ? 11 : 9.5;
  const badgeFontSize = slices.length <= 6 ? 8.5 : 8;

  return (
    <AppBox align="center">
      <AppBox style={{ marginBottom: -14, zIndex: 3 }}>
        <Svg width={28} height={24} viewBox="0 0 28 24">
          <Path
            d="M 4 3 L 24 3 L 14 21 Z"
            fill={theme.peachAccent}
            stroke={theme.ink}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
        </Svg>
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
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={OUTER_RIM_RADIUS}
              fill={theme.surfaceWarm}
              stroke={theme.ink}
              strokeWidth={3}
            />

            {dialTicks.map((tick) => (
              <Line
                key={tick.idx}
                x1={tick.outer.x}
                y1={tick.outer.y}
                x2={tick.inner.x}
                y2={tick.inner.y}
                stroke={theme.ink}
                strokeWidth={tick.idx % 3 === 0 ? 1.8 : 1.1}
              />
            ))}

            {slices.length === 1 ? (
              <G>
                <Circle
                  cx={CENTER}
                  cy={CENTER}
                  r={PIE_RADIUS}
                  fill={sliceColors[0]}
                  stroke={theme.ink}
                  strokeWidth={2.5}
                />
                <SvgText
                  x={CENTER}
                  y={CENTER - PIE_RADIUS * 0.48}
                  fill={theme.ink}
                  fontSize={13}
                  fontWeight="bold"
                  textAnchor="middle"
                  alignmentBaseline="middle"
                >
                  {formatWedgeName(slices[0].name, 1)}
                </SvgText>
              </G>
            ) : (
              slices.map((item, idx) => {
                const startDeg = idx * wedgeAngle;
                const endDeg = (idx + 1) * wedgeAngle;
                const midDeg = startDeg + wedgeAngle / 2;
                const numLabel = String(idx + 1).padStart(2, '0');
                const badgePos = polarToCartesian(
                  CENTER,
                  CENTER,
                  showNames ? PIE_RADIUS * 0.72 : PIE_RADIUS * 0.74,
                  midDeg,
                );
                const textPos = polarToCartesian(
                  CENTER,
                  CENTER,
                  PIE_RADIUS * 0.52,
                  midDeg,
                );

                return (
                  <G key={item.id}>
                    <Path
                      d={buildWedgePath(CENTER, CENTER, PIE_RADIUS, startDeg, endDeg)}
                      fill={sliceColors[idx % sliceColors.length]}
                      stroke={theme.ink}
                      strokeWidth={2}
                    />
                    {showNames ? (
                      <G transform={`rotate(${midDeg}, ${badgePos.x}, ${badgePos.y})`}>
                        <Rect
                          x={badgePos.x - 10}
                          y={badgePos.y - 6.5}
                          width={20}
                          height={13}
                          rx={6.5}
                          fill={theme.ink}
                        />
                        <SvgText
                          x={badgePos.x}
                          y={badgePos.y + 0.5}
                          fill={theme.card}
                          fontSize={badgeFontSize}
                          fontWeight="bold"
                          textAnchor="middle"
                          alignmentBaseline="middle"
                        >
                          {numLabel}
                        </SvgText>
                      </G>
                    ) : (
                      <SvgText
                        x={badgePos.x}
                        y={badgePos.y}
                        fill={theme.ink}
                        fontSize={9.5}
                        fontWeight="bold"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                        transform={`rotate(${midDeg}, ${badgePos.x}, ${badgePos.y})`}
                      >
                        {numLabel}
                      </SvgText>
                    )}

                    {showNames ? (
                      <SvgText
                        x={textPos.x}
                        y={textPos.y}
                        fill={theme.ink}
                        fontSize={labelFontSize}
                        fontWeight="bold"
                        textAnchor="middle"
                        alignmentBaseline="middle"
                        transform={`rotate(${midDeg}, ${textPos.x}, ${textPos.y})`}
                      >
                        {formatWedgeName(item.name, slices.length)}
                      </SvgText>
                    ) : null}
                  </G>
                );
              })
            )}

            <Circle
              cx={CENTER}
              cy={CENTER}
              r={PIE_RADIUS}
              fill="none"
              stroke={theme.ink}
              strokeWidth={2.5}
            />
            <Circle
              cx={CENTER}
              cy={CENTER}
              r={HUB_RADIUS}
              fill={theme.ink}
              stroke={theme.surfaceWarm}
              strokeWidth={2.5}
            />
            <SvgText
              x={CENTER}
              y={CENTER + 1}
              fill={theme.card}
              fontSize={11}
              fontWeight="bold"
              textAnchor="middle"
              alignmentBaseline="middle"
            >
              {centerLabel}
            </SvgText>
          </G>
        </Svg>
      </Animated.View>
    </AppBox>
  );
}
