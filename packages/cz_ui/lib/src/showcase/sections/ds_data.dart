import 'package:flutter/widgets.dart';

import '../../charts/cz_trend_chart.dart';
import '../../components/cz_card.dart';
import '../../components/cz_date_range.dart';
import '../../components/cz_field.dart';
import '../../components/cz_filter_chips.dart';
import '../../components/cz_multi_select.dart';
import '../../components/cz_section_title.dart';
import '../../components/cz_segmented_control.dart';
import '../../components/cz_select.dart';
import '../../components/cz_text_area.dart';
import '../../components/cz_timeline.dart';
import '../../components/cz_totals_block.dart';
import '../../foundations/cz_skeleton.dart';
import '../../theme/cz_theme.dart';
import '../ds_parts.dart';

const _categories = ['Cotton Poplin', 'Voile', 'Linen Blend', 'Rayon', 'Grey Fabric', 'Shirting', 'Suiting'];

class DsData extends StatefulWidget {
  const DsData({super.key});

  @override
  State<DsData> createState() => _DsDataState();
}

class _DsDataState extends State<DsData> {
  String _width = '';
  String _state = '';
  String _category = '';
  String _colour = 'White';
  String? _customer;
  List<String> _fabrics = const [];
  String _from = '';
  String _to = '';

  @override
  Widget build(BuildContext context) {
    final t = context.cz;
    return DsSection(
      number: '11',
      title: 'Data & pickers',
      sub: const Text(
        'Production additions to the catalogue: filters, pickers, timelines, totals, charts and loading states, each shown in the active theme.',
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: t.space.gap,
        children: [
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: 14,
              children: [
                const CzSectionTitle('Filters'),
                CzFilterChips<String>(
                  scroll: true,
                  value: _width,
                  onChanged: (v) => setState(() => _width = v),
                  options: [
                    for (final v in ['', '44"', '58"', '63"']) CzSegment(v, v.isEmpty ? 'All widths' : v),
                  ],
                ),
                CzFilterChips<String>(
                  scroll: true,
                  variant: CzChipVariant.status,
                  value: _state,
                  onChanged: (v) => setState(() => _state = v),
                  options: [
                    for (final v in ['', 'Pending Approval', 'Approved', 'Dispatched'])
                      CzSegment(v, v.isEmpty ? 'All' : v),
                  ],
                ),
                CzFilterChips<String>(
                  scroll: true,
                  variant: CzChipVariant.category,
                  value: _category,
                  onChanged: (v) => setState(() => _category = v),
                  options: [
                    for (final v in ['', 'Cotton Poplin', 'Voile', 'Suiting']) CzSegment(v, v.isEmpty ? 'All' : v),
                  ],
                ),
                CzFilterChips<String>(
                  variant: CzChipVariant.option,
                  value: _colour,
                  onChanged: (v) => setState(() => _colour = v),
                  options: const [
                    CzSegment('White', 'White'),
                    CzSegment('Sky Blue', 'Sky Blue'),
                    CzSegment('Cream', 'Cream'),
                  ],
                ),
                CzField(
                  label: 'Select customer',
                  required: true,
                  child: CzSelect<String>(
                    value: _customer,
                    placeholder: 'Select customer',
                    onChanged: (v) => setState(() => _customer = v),
                    options: const [
                      CzSegment('C1', 'Sri Lakshmi Textiles — Erode'),
                      CzSegment('C2', 'Annapoorna Fabrics — Erode'),
                      CzSegment('C4', 'Murugan Textile Traders — Erode'),
                    ],
                  ),
                ),
                CzField(
                  label: 'Fabrics',
                  hint: 'Pick as many qualities as you need — search by name',
                  child: CzMultiSelect<String>(
                    value: _fabrics,
                    placeholder: 'Choose fabrics',
                    onChanged: (v) => setState(() => _fabrics = v),
                    options: [for (final c in _categories) CzSegment(c, c)],
                  ),
                ),
                CzDateRange(
                  from: _from,
                  to: _to,
                  onChanged: (from, to) => setState(() {
                    _from = from;
                    _to = to;
                  }),
                ),
                const CzField(
                  label: 'Notes',
                  child: CzTextArea(placeholder: 'Why the buyer needs this swatch'),
                ),
              ],
            ),
          ),
          CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const CzSectionTitle('Timeline'),
                CzTimeline(
                  steps: [
                    CzTimelineStep(
                      state: 'Pending Approval',
                      done: true,
                      current: false,
                      at: DateTime.utc(2026, 9, 20, 5, 10),
                    ),
                    CzTimelineStep(
                      state: 'Approved',
                      done: true,
                      current: false,
                      at: DateTime.utc(2026, 9, 21, 6, 40),
                      notes: const ['Approved with a partial line: Voile held for stock.'],
                    ),
                    CzTimelineStep(state: 'Packed', done: true, current: true, at: DateTime.utc(2026, 9, 24, 9, 5)),
                    const CzTimelineStep(state: 'Invoice Generated', done: false, current: false),
                    const CzTimelineStep(state: 'Dispatched', done: false, current: false),
                  ],
                ),
              ],
            ),
          ),
          const CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CzSectionTitle('Totals'),
                CzTotalsBlock(
                  subtotal: 177800,
                  discountPct: 3,
                  discount: 5334,
                  proformaPct: 5,
                  proformaDiscount: 8623,
                  taxable: 163843,
                  cgst: 7928,
                  sgst: 7928,
                  total: 179699,
                  showSlab: true,
                ),
              ],
            ),
          ),
          const CzCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                CzSectionTitle('Purchase trend'),
                CzTrendChart(
                  area: true,
                  height: 150,
                  points: [
                    CzTrendPoint('Apr', 182000),
                    CzTrendPoint('May', 214000),
                    CzTrendPoint('Jun', 198000),
                    CzTrendPoint('Jul', 262000),
                    CzTrendPoint('Aug', 241000),
                    CzTrendPoint('Sep', 305000),
                  ],
                ),
              ],
            ),
          ),
          const CzSkeletonCard(),
        ],
      ),
    );
  }
}
