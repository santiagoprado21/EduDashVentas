import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ChartTooltip from './ChartTooltip';
import { COLORS, axisProps, legendProps, yAxisProps } from './theme';

interface Props {
  data: ({ day: number } & Record<string, number | null>)[];
  series: { key: string; color: string; emphasis: boolean }[];
  monthLabel: string;
  selectedDay: number | null;
  onSelectDay: (day: number) => void;
}

export default function DailyCompareChart({ data, series, monthLabel, selectedDay, onSelectDay }: Props) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart
        data={data}
        margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
        onClick={(e) => e?.activeLabel != null && onSelectDay(Number(e.activeLabel))}
        style={{ cursor: 'pointer' }}
      >
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        {selectedDay && <ReferenceLine x={selectedDay} stroke={COLORS.comparison} strokeDasharray="4 3" />}
        <XAxis dataKey="day" {...axisProps} interval={0} />
        <YAxis {...yAxisProps} />
        <Tooltip
          content={<ChartTooltip formatLabel={(d) => `${d} de ${monthLabel} · clic para ver el detalle`} />}
          cursor={{ stroke: COLORS.grid, strokeWidth: 2 }}
        />
        <Legend {...legendProps} />
        {series.map((s) => (
          <Line
            key={s.key}
            dataKey={s.key}
            name={s.key}
            stroke={s.color}
            strokeWidth={s.emphasis ? 2.5 : 1.5}
            dot={{ r: s.emphasis ? 2.5 : 1.5, strokeWidth: 0, fill: s.color }}
            activeDot={{ r: 4 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
