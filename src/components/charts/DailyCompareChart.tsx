import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ChartTooltip from './ChartTooltip';
import { COLORS, axisProps, legendProps, yAxisProps } from './theme';

interface Props {
  data: ({ day: number } & Record<string, number | null>)[];
  series: { key: string; color: string; emphasis: boolean }[];
  monthLabel: string;
}

export default function DailyCompareChart({ data, series, monthLabel }: Props) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={COLORS.grid} />
        <XAxis dataKey="day" {...axisProps} interval={0} />
        <YAxis {...yAxisProps} />
        <Tooltip
          content={<ChartTooltip formatLabel={(d) => `${d} de ${monthLabel}`} />}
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
