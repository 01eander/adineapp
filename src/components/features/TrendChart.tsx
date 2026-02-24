"use client"

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

const data = [
    {
        day: "Mon",
        visitors: 2400,
        sales: 4000,
    },
    {
        day: "Tue",
        visitors: 1398,
        sales: 3000,
    },
    {
        day: "Wed",
        visitors: 9800,
        sales: 2000,
    },
    {
        day: "Thu",
        visitors: 3908,
        sales: 2780,
    },
    {
        day: "Fri",
        visitors: 4800,
        sales: 1890,
    },
    {
        day: "Sat",
        visitors: 3800,
        sales: 2390,
    },
    {
        day: "Sun",
        visitors: 4300,
        sales: 3490,
    },
]

export function TrendChart() {
    return (
        <ResponsiveContainer width="100%" height={350}>
            <LineChart data={data}>
                <XAxis
                    dataKey="day"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis
                    yAxisId="left"
                    stroke="#888888"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}`}
                />
                <Tooltip
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--card-foreground))' }}
                />
                <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="visitors"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    activeDot={{ r: 8 }}
                />
                <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="sales"
                    stroke="hsl(var(--destructive))"
                    strokeWidth={2}
                />
            </LineChart>
        </ResponsiveContainer>
    )
}
