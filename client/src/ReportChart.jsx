import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { slots, formatDate } from './model.js';
export default function ReportChart({ readings }) {
  if (!readings?.length)
    return (
      <div className="empty">
        <strong>No readings for this period yet.</strong>
        <span>Your readings will appear here once recorded.</span>
      </div>
    );
  const data = readings.map((r) => ({
    ...r,
    label: formatDate(r.date, { day: 'numeric', month: 'short' }),
    slotName: slots.find((s) => s.id === r.slot)?.label,
  }));
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={265}>
        <LineChart data={data} margin={{ top: 14, right: 16, left: -8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e6ebe7" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: '#65756b' }}
            minTickGap={28}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#65756b' }}
            axisLine={false}
            tickLine={false}
            domain={[0, 'auto']}
            width={48}
          />
          <Tooltip
            labelFormatter={(_, payload) =>
              payload?.[0]?.payload
                ? formatDate(payload[0].payload.date) + ' · ' + payload[0].payload.slotName
                : ''
            }
            formatter={(value) => [value + ' mg/dl', 'Glucose']}
            contentStyle={{ borderRadius: 12, border: '1px solid #dce5df' }}
          />
          <Line
            type="linear"
            dataKey="value"
            stroke="#178466"
            strokeWidth={2.5}
            dot={data.length <= 35 ? { r: 3, fill: '#178466', strokeWidth: 0 } : false}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
