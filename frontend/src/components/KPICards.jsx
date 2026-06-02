import { Card, SectionLabel, BigNum } from './UI'
import { C, fmtK } from '../constants'

const KPICard = ({ label, value, sub, color, icon, trend }) => (
  <Card style={{ flex: 1, minWidth: 160, position: 'relative', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', right: 16, top: 16, fontSize: 26, opacity: 0.1 }}>{icon}</div>
    <SectionLabel>{label}</SectionLabel>
    <BigNum value={value} color={color} />
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
      {trend !== undefined && (
        <span style={{ fontSize: 11, color: trend >= 0 ? C.success : C.rose, fontWeight: 600 }}>
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
        </span>
      )}
      <span style={{ fontSize: 11, color: C.muted }}>{sub}</span>
    </div>
  </Card>
)

export default function KPICards({ monthly }) {
  if (!monthly || monthly.length === 0) return null

  const last = monthly[monthly.length - 1]
  const prev = monthly.length > 1 ? monthly[monthly.length - 2] : null

  const trendCalc = (cur, pre, key) =>
    pre && pre[key] > 0 ? +((((cur[key] - pre[key]) / pre[key]) * 100).toFixed(1)) : 0

  const savRate = last.income > 0 ? +((last.savings / last.income * 100).toFixed(1)) : 0
  const prevSavRate = prev && prev.income > 0 ? +((prev.savings / prev.income * 100).toFixed(1)) : 0

  return (
    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
      <KPICard
        label="Total Income" value={fmtK(last.income)} icon="💰"
        color={C.gold} trend={trendCalc(last, prev, 'income')} sub="vs last month"
      />
      <KPICard
        label="Total Expense" value={fmtK(last.expense)} icon="📉"
        color={C.rose} trend={-trendCalc(last, prev, 'expense')} sub="vs last month"
      />
      <KPICard
        label="Net Savings" value={fmtK(last.savings)} icon="🏦"
        color={C.teal} trend={trendCalc(last, prev, 'savings')} sub="this month"
      />
      <KPICard
        label="Savings Rate" value={`${savRate}%`} icon="📈"
        color={C.success} trend={+(savRate - prevSavRate).toFixed(1)} sub="of income"
      />
    </div>
  )
}
