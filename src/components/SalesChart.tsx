import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, { Rect, Defs, LinearGradient as SvgGradient, Stop, Line, Circle, Path } from 'react-native-svg';
import { SalesChartPoint } from '../types';
import { useTheme } from '../context/ThemeContext';
import { FONTS } from '../theme/theme';
import { formatPrice, formatCompactNumber, toPersianDigits } from '../utils/helpers';
import { BarChart3 } from 'lucide-react-native';

interface Props {
  points: SalesChartPoint[];
  currencySymbol?: string;
}

const CHART_HEIGHT = 150;
const PADDING_TOP = 16;
const PADDING_BOTTOM = 12;

export const SalesChart: React.FC<Props> = ({ points, currencySymbol = 'تومان' }) => {
  const { colors } = useTheme();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  // فقط آخرین ۱۰ تا ۱۴ نقطه برای خوانایی عالی در موبایل نمایش داده می‌شود
  const displayPoints = points.length > 12 ? points.slice(points.length - 12) : points;

  useEffect(() => {
    if (displayPoints.length > 0) {
      setSelectedIndex(displayPoints.length - 1);
    } else {
      setSelectedIndex(null);
    }
  }, [points]);

  if (!displayPoints || displayPoints.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={styles.header}>
          <BarChart3 size={18} color={colors.primary} />
          <Text style={[styles.title, { color: colors.text }]}>نمودار روند فروش</Text>
        </View>
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.textMuted }]}>
            داده فروشی برای نمایش نمودار در این بازه ثبت نشده است.
          </Text>
        </View>
      </View>
    );
  }

  const screenWidth = Dimensions.get('window').width;
  const chartWidth = screenWidth - 64;
  const maxSales = Math.max(...displayPoints.map((p) => p.sales), 1);
  const usableHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const slotWidth = chartWidth / displayPoints.length;
  const barWidth = Math.min(20, Math.max(8, slotWidth * 0.48));

  const activePoint = selectedIndex !== null && displayPoints[selectedIndex] ? displayPoints[selectedIndex] : null;

  // مسیر خط روند نرم روی بالای میله‌ها
  const linePath = displayPoints
    .map((p, idx) => {
      const cx = idx * slotWidth + slotWidth / 2;
      const barH = (p.sales / maxSales) * usableHeight;
      const cy = PADDING_TOP + (usableHeight - barH);
      return `${idx === 0 ? 'M' : 'L'} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
    })
    .join(' ');

  return (
    <View style={[styles.container, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
      <View style={styles.headerRow}>
        {activePoint ? (
          <View style={[styles.tooltipBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.tooltipValue, { color: colors.primaryText }]}>
              {formatPrice(activePoint.sales, currencySymbol)}
            </Text>
            <Text style={[styles.tooltipMeta, { color: colors.textMuted }]}>
              {activePoint.label} • {toPersianDigits(activePoint.orders)} سفارش
            </Text>
          </View>
        ) : null}

        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>روند فروش</Text>
          <BarChart3 size={18} color={colors.primary} style={{ marginLeft: 6 }} />
        </View>
      </View>

      <View style={styles.chartWrapper}>
        <Svg width={chartWidth} height={CHART_HEIGHT}>
          <Defs>
            <SvgGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.primary} stopOpacity="0.95" />
              <Stop offset="1" stopColor={colors.accent} stopOpacity="0.25" />
            </SvgGradient>
            <SvgGradient id="barGradActive" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.accent} stopOpacity="1" />
              <Stop offset="1" stopColor={colors.primary} stopOpacity="0.45" />
            </SvgGradient>
          </Defs>

          {/* خطوط افقی راهنما */}
          {[0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = PADDING_TOP + usableHeight * (1 - ratio);
            return (
              <Line
                key={i}
                x1={0}
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke={colors.divider}
                strokeDasharray="4,4"
                strokeWidth={1}
              />
            );
          })}

          {/* خط روند */}
          {displayPoints.length > 1 && (
            <Path d={linePath} fill="none" stroke={colors.accent} strokeWidth={2} strokeOpacity={0.7} />
          )}

          {/* میله‌ها */}
          {displayPoints.map((p, idx) => {
            const isSelected = idx === selectedIndex;
            const barH = Math.max(4, (p.sales / maxSales) * usableHeight);
            const x = idx * slotWidth + (slotWidth - barWidth) / 2;
            const y = PADDING_TOP + (usableHeight - barH);

            return (
              <React.Fragment key={p.dateKey}>
                <Rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barH}
                  rx={barWidth / 2}
                  fill={isSelected ? 'url(#barGradActive)' : 'url(#barGrad)'}
                  opacity={selectedIndex === null || isSelected ? 1 : 0.45}
                />
                {isSelected && (
                  <Circle
                    cx={idx * slotWidth + slotWidth / 2}
                    cy={y}
                    r={4.5}
                    fill={colors.surface}
                    stroke={colors.accent}
                    strokeWidth={2.5}
                  />
                )}
              </React.Fragment>
            );
          })}
        </Svg>

        {/* لایه لمس برای انتخاب دقیق هر روز */}
        <View style={[styles.touchLayer, { width: chartWidth, height: CHART_HEIGHT }]}>
          {displayPoints.map((p, idx) => (
            <TouchableOpacity
              key={p.dateKey}
              style={{ flex: 1, height: CHART_HEIGHT }}
              activeOpacity={1}
              onPress={() => setSelectedIndex(idx)}
            />
          ))}
        </View>
      </View>

      {/* برچسب‌های محور افقی */}
      <View style={styles.xLabelsRow}>
        <Text style={[styles.xLabel, { color: colors.textMuted }]}>{displayPoints[0]?.label}</Text>
        <Text style={[styles.xLabel, { color: colors.textMuted }]}>
          سقف: {formatCompactNumber(maxSales)}
        </Text>
        <Text style={[styles.xLabel, { color: colors.textMuted }]}>
          {displayPoints[displayPoints.length - 1]?.label}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    ...FONTS.bold,
    fontSize: 15,
  },
  tooltipBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    alignItems: 'flex-start',
  },
  tooltipValue: {
    ...FONTS.bold,
    fontSize: 12,
  },
  tooltipMeta: {
    ...FONTS.regular,
    fontSize: 10,
    marginTop: 1,
  },
  chartWrapper: {
    position: 'relative',
    alignItems: 'center',
  },
  touchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    flexDirection: 'row',
  },
  xLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  xLabel: {
    ...FONTS.regular,
    fontSize: 10,
  },
  emptyBox: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  emptyText: {
    ...FONTS.regular,
    fontSize: 12,
    textAlign: 'center',
  },
});
