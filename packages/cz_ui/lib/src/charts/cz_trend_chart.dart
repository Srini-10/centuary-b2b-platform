import 'dart:math' as math;

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/widgets.dart';

import '../format/cz_format.dart';
import '../theme/cz_theme.dart';

class CzTrendPoint {
  const CzTrendPoint(this.label, this.value);

  final String label;
  final num value;
}

// Recharts picks "nice" steps for five ticks (0, ₹80k, ₹1.6L…); the same rule keeps both apps' axes identical.
double _niceStep(double rough, int correction) {
  if (rough <= 0) return 1;
  final digits = (math.log(rough) / math.ln10).floor() + 1;
  final scale = math.pow(10, digits).toDouble();
  final unit = digits != 1 ? 0.05 : 0.1;
  return ((rough / scale / unit).ceil() + correction) * unit * scale;
}

class CzTrendChart extends StatelessWidget {
  const CzTrendChart({super.key, required this.points, this.height = 200, this.money = true, this.area = false});

  final List<CzTrendPoint> points;
  final double height;
  final bool money;
  final bool area;

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    final c = t.color;
    final top = points.fold<double>(0, (m, p) => math.max(m, p.value.toDouble()));
    var correction = 0;
    var step = _niceStep(top / 4, correction);
    while (step * 4 < top) {
      step = _niceStep(top / 4, ++correction);
    }
    final axis = czTextStyle(size: 10.5, weight: 400, color: c.chartAxis);
    return SizedBox(
      height: height,
      child: Padding(
        padding: const EdgeInsets.only(top: 6, right: 8),
        child: LineChart(
          LineChartData(
            minY: 0,
            maxY: step * 4,
            borderData: FlBorderData(show: false),
            gridData: FlGridData(
              drawVerticalLine: false,
              horizontalInterval: step,
              getDrawingHorizontalLine: (_) => FlLine(color: c.chartGrid, strokeWidth: 1, dashArray: const [3, 4]),
            ),
            titlesData: FlTitlesData(
              topTitles: const AxisTitles(),
              rightTitles: const AxisTitles(),
              leftTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  interval: step,
                  reservedSize: money ? 44 : 30,
                  getTitlesWidget: (value, meta) => Text(money ? lakh(value) : value.toStringAsFixed(0), style: axis),
                ),
              ),
              bottomTitles: AxisTitles(
                sideTitles: SideTitles(
                  showTitles: true,
                  interval: 1,
                  reservedSize: 22,
                  getTitlesWidget: (value, meta) {
                    final i = value.round();
                    if (i < 0 || i >= points.length || value != i) return const SizedBox.shrink();
                    return Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Text(points[i].label, style: axis),
                    );
                  },
                ),
              ),
            ),
            lineTouchData: LineTouchData(
              touchTooltipData: LineTouchTooltipData(
                getTooltipColor: (_) => c.toastBg,
                tooltipBorderRadius: BorderRadius.circular(8),
                getTooltipItems: (spots) => [
                  for (final spot in spots)
                    LineTooltipItem(
                      money ? inr(spot.y) : spot.y.toStringAsFixed(0),
                      czTextStyle(size: 11.5, weight: 700, color: c.toastText),
                    ),
                ],
              ),
            ),
            lineBarsData: [
              LineChartBarData(
                spots: [for (final (i, p) in points.indexed) FlSpot(i.toDouble(), p.value.toDouble())],
                isCurved: true,
                preventCurveOverShooting: true,
                color: c.chartLine,
                barWidth: 2.4,
                dotData: FlDotData(
                  getDotPainter: (spot, percent, bar, index) =>
                      FlDotCirclePainter(radius: 2.6, color: c.chartLine, strokeWidth: 0),
                ),
                belowBarData: BarAreaData(show: area, color: c.chartFill.withValues(alpha: 0.7)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
