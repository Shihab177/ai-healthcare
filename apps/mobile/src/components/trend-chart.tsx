import { useMemo, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { useAppTheme } from '@/hooks/use-app-theme';
import { spacing } from '@/theme';
import { useThemeMode } from '@/theme/theme-mode';

/** categorical slots 1 and 2 (blue, orange), stepped per mode; validated CVD-safe as an adjacent pair */
const SERIES = {
  light: ['#257de0', '#f47230'],
  dark: ['#338ced', '#e76624'],
};

export type ChartSeries = { label: string; values: number[] };

const H = 180;
const PAD = { top: 12, right: 44, bottom: 22, left: 36 };

function niceTicks(min: number, max: number, count = 4) {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const lo = Math.floor(min / step) * step;
  const hi = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1000) / 1000);
  return ticks;
}

/**
 * Line chart of readings over time, oldest -> newest (one shared time axis).
 * Touch or drag to read the values at a point; the list below the chart is the table view.
 */
export function TrendChart({
  times,
  series,
  band,
  format,
  dateLabel,
}: {
  /** ISO times, oldest first, one per point */
  times: string[];
  series: ChartSeries[];
  /** shaded "usual range" (light neutral), optional */
  band?: [number, number];
  format: (v: number) => string;
  dateLabel: (iso: string) => string;
}) {
  const { colors } = useAppTheme();
  const { scheme } = useThemeMode();
  const palette = SERIES[scheme === 'dark' ? 'dark' : 'light'];
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const n = times.length;

  const { ticks, y, x } = useMemo(() => {
    const all = series.flatMap((s) => s.values).concat(band ?? []);
    const t = niceTicks(Math.min(...all), Math.max(...all));
    const plotW = Math.max(1, width - PAD.left - PAD.right);
    const plotH = H - PAD.top - PAD.bottom;
    return {
      ticks: t,
      y: (v: number) => PAD.top + plotH - ((v - t[0]) / (t[t.length - 1] - t[0])) * plotH,
      x: (i: number) => PAD.left + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW),
    };
  }, [series, band, width, n]);

  const pick = (e: GestureResponderEvent) => {
    if (n === 0 || width === 0) return;
    const plotW = width - PAD.left - PAD.right;
    const i = n === 1 ? 0 : Math.round(((e.nativeEvent.locationX - PAD.left) / plotW) * (n - 1));
    setActive(Math.max(0, Math.min(n - 1, i)));
  };

  const shown = active ?? n - 1;
  const multi = series.length > 1;

  return (
    <View>
      {/* readout: values lead, labels follow; defaults to the latest point */}
      <View style={styles.readout} accessibilityLiveRegion="polite">
        <Text variant="labelMedium" style={{ color: colors.onSurfaceVariant }}>
          {active === null ? 'Latest' : dateLabel(times[shown])}
        </Text>
        <View style={styles.readoutValues}>
          {series.map((s, si) => (
            <View key={s.label} style={styles.readoutItem}>
              {multi ? <View style={[styles.key, { backgroundColor: palette[si] }]} /> : null}
              <Text variant="titleMedium" style={styles.bold}>
                {format(s.values[shown])}
              </Text>
              {multi ? (
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {s.label}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      </View>

      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        onResponderTerminationRequest={() => false}
        accessible
        accessibilityLabel={`Chart of ${n} readings. The list below has every value.`}>
        {width > 0 ? (
          <Svg width={width} height={H}>
            {band ? (
              <Rect
                x={PAD.left}
                y={y(band[1])}
                width={width - PAD.left - PAD.right}
                height={Math.max(0, y(band[0]) - y(band[1]))}
                fill={colors.surfaceVariant}
                opacity={0.7}
              />
            ) : null}

            {ticks.map((t) => (
              <Line key={t} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={colors.outlineVariant} strokeWidth={StyleSheet.hairlineWidth} />
            ))}
            {ticks.map((t) => (
              <SvgText key={`l${t}`} x={PAD.left - 6} y={y(t) + 4} fontSize={10} fill={colors.onSurfaceVariant} textAnchor="end">
                {format(t)}
              </SvgText>
            ))}

            <SvgText x={PAD.left} y={H - 6} fontSize={10} fill={colors.onSurfaceVariant}>
              {dateLabel(times[0])}
            </SvgText>
            {n > 1 ? (
              <SvgText x={width - PAD.right} y={H - 6} fontSize={10} fill={colors.onSurfaceVariant} textAnchor="end">
                {dateLabel(times[n - 1])}
              </SvgText>
            ) : null}

            {active !== null ? (
              <Line x1={x(shown)} x2={x(shown)} y1={PAD.top} y2={H - PAD.bottom} stroke={colors.outline} strokeWidth={1} />
            ) : null}

            {series.map((s, si) => (
              <Polyline
                key={s.label}
                points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
                fill="none"
                stroke={palette[si]}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}

            {series.map((s, si) => (
              // 2px surface ring keeps the marker readable where lines cross
              <Circle key={`d${s.label}`} cx={x(shown)} cy={y(s.values[shown])} r={4} fill={palette[si]} stroke={colors.surface} strokeWidth={2} />
            ))}

            {/* direct end labels name each line (text in text ink, the line carries the color) */}
            {multi
              ? series.map((s) => (
                  <SvgText key={`e${s.label}`} x={x(n - 1) + 8} y={y(s.values[n - 1]) + 4} fontSize={10} fill={colors.onSurfaceVariant}>
                    {s.label.slice(0, 3)}
                  </SvgText>
                ))
              : null}
          </Svg>
        ) : (
          <View style={{ height: H }} />
        )}
      </View>

      {band ? (
        <View style={styles.legendRow}>
          <View style={[styles.bandKey, { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant }]} />
          <Text variant="labelSmall" style={{ color: colors.onSurfaceVariant }}>
            Shaded area: usual range
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bold: { fontWeight: '700', fontVariant: ['tabular-nums'] },
  readout: { marginBottom: spacing.sm, gap: 2 },
  readoutValues: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  readoutItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  key: { width: 12, height: 2, borderRadius: 1 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  bandKey: { width: 14, height: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: 2 },
});
