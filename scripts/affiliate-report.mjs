// Monthly USD totals only. No individual identifiers or health records.
import { readFileSync } from 'node:fs';
const fields = [
  'activeUsers',
  'clicks',
  'orders',
  'repeatOrders',
  'salesCents',
  'commissionCents',
  'reversalsCents',
  'analysisCostCents',
  'otherCostCents',
];
const totals = JSON.parse(readFileSync(0, 'utf8'));
if (
  !totals ||
  Object.keys(totals).length !== fields.length ||
  fields.some((k) => !Number.isSafeInteger(totals[k]) || totals[k] < 0) ||
  totals.repeatOrders > totals.orders
)
  throw new Error(
    'Expected nonnegative aggregate totals for ' + fields.join(', '),
  );
const {
  activeUsers,
  clicks,
  orders,
  repeatOrders,
  salesCents,
  commissionCents,
  reversalsCents,
  analysisCostCents,
  otherCostCents,
} = totals;
const ratio = (n, d) => (d ? Number((n / d).toFixed(4)) : null);
const net = commissionCents - reversalsCents;
const costs = analysisCostCents + otherCostCents;
console.log(
  JSON.stringify(
    {
      activeUsers,
      clicks,
      orders,
      ordersPerClick: ratio(orders, clicks),
      repeatOrderShare: ratio(repeatOrders, orders),
      averageOrderUSD: ratio(salesCents, 100 * orders),
      netCommissionUSD: net / 100,
      netCommissionPerActiveUSD: ratio(net, 100 * activeUsers),
      costPerActiveUSD: ratio(costs, 100 * activeUsers),
      contributionUSD: (net - costs) / 100,
    },
    null,
    2,
  ),
);
