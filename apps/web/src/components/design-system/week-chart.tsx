import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { formatDate } from '@repo/core';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

const WEEK = 7;

interface WeekChartProps {
  /** Fourteen days, oldest first: the week before, then the last seven days. */
  days: { date: string; count: number }[];
  labels: { current: string; previous: string };
}

/** The last seven days drawn over the seven before, day against day. */
export function WeekChart({ days, labels }: WeekChartProps) {
  const gradientId = useId();
  const points = days.slice(-WEEK).map((day, index) => ({
    day: formatDate(day.date, 'EEE'),
    current: day.count,
    previous: days[index]?.count ?? 0,
  }));
  return (
    <ChartContainer
      config={{
        current: { label: labels.current, color: 'var(--primary)' },
        previous: { label: labels.previous, color: 'var(--muted-foreground)' },
      }}
      className="aspect-auto h-64 w-full"
    >
      <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-current)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--color-current)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" />
        <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
        <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area
          dataKey="previous"
          type="monotone"
          stroke="var(--color-previous)"
          strokeDasharray="4 4"
          fill="none"
          isAnimationActive={false}
        />
        <Area
          dataKey="current"
          type="monotone"
          stroke="var(--color-current)"
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
