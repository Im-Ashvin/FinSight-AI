import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts'
import { Card, SectionLabel, CustomTooltip } from './UI'
import { C, CATEGORY_COLORS, fmtK } from '../constants'

// ── Cash Flow Area Chart ──────────────────────────────────────────────────
export function CashFlowChart({ data }) {
  const recent = data.slice(-18)
  return (
    <Card>
      <SectionLabel>Monthly Cash Flow — Income · Expense · Savings</SectionLabel>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={recent}>
          <defs>
            {[['inc', C.gold], ['exp', C.rose], ['sav', C.teal]].map(([id, color]) => (
              <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0}   />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmtK} tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="income"  name="Income"  stroke={C.gold} fill="url(#inc)" strokeWidth={2} dot={false} />
          <Area type="monotone" dataKey="expense" name="Expense" stroke={C.rose} fill="url(#exp)" strokeWidth={2} dot={false} />
          <Area type="monotone" dataKey="savings" name="Savings" stroke={C.teal} fill="url(#sav)" strokeWidth={2} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  )
}

// ── Category Donut ────────────────────────────────────────────────────────
export function CategoryDonut({ data }) {
  const top8 = data.slice(0, 8)
  return (
    <Card>
      <SectionLabel>Spending by Category</SectionLabel>
      <ResponsiveContainer width="100%" height={180}>
        <PieChart>
          <Pie data={top8} cx="50%" cy="50%" innerRadius={50} outerRadius={78}
            paddingAngle={3} dataKey="value" nameKey="name">
            {top8.map((e) => (
              <Cell key={e.name} fill={CATEGORY_COLORS[e.name] || C.muted} stroke="none" />
            ))}
          </Pie>
          <Tooltip
            formatter={(v) => [`₹${v.toLocaleString('en-IN')}`, '']}
            contentStyle={{ background: C.bgg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px' }}>
        {top8.map((d) => (
          <div key={d.name} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: CATEGORY_COLORS[d.name] || C.muted }} />
            <span style={{ fontSize: 11, color: C.muted }}>{d.name}</span>
          </div>
        ))}
      </div>
    </Card>
  )
}

// ── Monthly Bar Chart ─────────────────────────────────────────────────────
export function MonthlyBarChart({ data }) {
  const recent = data.slice(-12)
  return (
    <Card>
      <SectionLabel>Monthly Income vs Expense vs Savings</SectionLabel>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={recent} barGap={3} barCategoryGap="25%">
          <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmtK} tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} width={60} />
          <Tooltip content={<CustomTooltip />} />
          <Bar dataKey="income"  name="Income"  fill={C.gold}    radius={[4,4,0,0]} />
          <Bar dataKey="expense" name="Expense" fill={C.rose}    radius={[4,4,0,0]} />
          <Bar dataKey="savings" name="Savings" fill={C.teal}    radius={[4,4,0,0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  )
}

// ── Radar / Spending DNA ──────────────────────────────────────────────────
export function SpendingRadar({ data }) {
  const radarData = data.slice(0, 8).map((d) => ({
    category: d.name.length > 10 ? d.name.slice(0, 8) + '…' : d.name,
    amount:   d.avg,
  }))
  return (
    <Card>
      <SectionLabel>Spending DNA — Average per Category</SectionLabel>
      <ResponsiveContainer width="100%" height={260}>
        <RadarChart data={radarData}>
          <PolarGrid stroke={C.border} />
          <PolarAngleAxis dataKey="category" tick={{ fill: C.muted, fontSize: 10 }} />
          <PolarRadiusAxis tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickFormatter={fmtK} />
          <Radar dataKey="amount" name="Avg Spend" stroke={C.gold} fill={C.gold} fillOpacity={0.2} strokeWidth={2} />
          <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Avg']}
            contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
        </RadarChart>
      </ResponsiveContainer>
    </Card>
  )
}

// ── Savings Trajectory ────────────────────────────────────────────────────
export function SavingsTrajectory({ data }) {
  return (
    <Card>
      <SectionLabel>Cumulative Savings Trajectory</SectionLabel>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={C.teal} stopOpacity={0.3} />
              <stop offset="95%" stopColor={C.teal} stopOpacity={0}   />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
          <XAxis dataKey="period" tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} interval={2} />
          <YAxis tickFormatter={fmtK} tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} width={65} />
          <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, '']}
            contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
          <Area type="monotone" dataKey="cumulative" name="Cumulative Savings"
            stroke={C.teal} fill="url(#savGrad)" strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="monthly" name="Monthly Savings"
            stroke={C.gold} strokeWidth={1.5} dot={false} strokeDasharray="4 4" />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  )
}

// ── Payment Mode Bar ──────────────────────────────────────────────────────
export function PaymentModeChart({ data }) {
  const colors = { UPI: C.teal, Cash: C.amber, Card: C.violet, 'Net Banking': C.sky }
  return (
    <Card>
      <SectionLabel>Spending by Payment Mode</SectionLabel>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} layout="vertical" barCategoryGap="25%">
          <CartesianGrid stroke={C.border} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={fmtK} tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} width={80} />
          <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Total']}
            contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
          <Bar dataKey="value" name="Amount" radius={[0,4,4,0]}>
            {data.map((d) => <Cell key={d.name} fill={colors[d.name] || C.gold} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  )
}

// ── Location Bar ──────────────────────────────────────────────────────────
export function LocationChart({ data }) {
  const locColors = ['#D4A843','#2DD4BF','#8B5CF6','#F43F5E','#38BDF8','#10B981']
  return (
    <Card>
      <SectionLabel>Spending by Location</SectionLabel>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={data} layout="vertical" barCategoryGap="25%">
          <CartesianGrid stroke={C.border} strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tickFormatter={fmtK} tick={{ fill: C.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ fill: C.text, fontSize: 12 }} axisLine={false} tickLine={false} width={80} />
          <Tooltip formatter={(v) => [`₹${Number(v).toLocaleString('en-IN')}`, 'Total']}
            contentStyle={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12 }} />
          <Bar dataKey="value" name="Amount" radius={[0,4,4,0]}>
            {data.map((d, i) => <Cell key={d.name} fill={locColors[i % locColors.length]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Card>
  )
}
