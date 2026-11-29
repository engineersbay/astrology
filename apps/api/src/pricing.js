/** INR list rates per billable unit — adjust later when plans launch. */
export const USAGE_RATES_INR = {
  client_create: 2,
  chart_kundli: 15,
  chart_dosha: 12,
  chart_dasha: 12,
  chart_ashtakvarga: 12,
  chart_shodash: 12,
  chart_bhava: 10,
  match: 25,
  panchang: 5,
  muhurt: 8,
  transit: 10,
  gemstones: 10,
  numerology: 6,
  lalkitab: 12,
  kp_prashna: 15,
  kp_cusps: 12,
  kp_predictions: 15,
  biorhythm: 3,
  babynames: 4,
  agent_chat: 8,
};

export const USAGE_CURRENCY = "INR";

export function rateForEvent(eventType) {
  return Number(USAGE_RATES_INR[eventType] || 0);
}

export function costInr(eventType, units) {
  return rateForEvent(eventType) * (Number(units) || 0);
}

/** Calendar month bounds in UTC ISO (inclusive start, exclusive end). */
export function monthBounds(date = new Date()) {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const from = new Date(Date.UTC(year, month, 1)).toISOString();
  const to = new Date(Date.UTC(year, month + 1, 1)).toISOString();
  return { from, to, label: `${year}-${String(month + 1).padStart(2, "0")}` };
}

export function enrichUsageSummary(items, { from, to, label } = {}) {
  const rows = (items || []).map((item) => {
    const units = Number(item.units || 0);
    const rateInr = rateForEvent(item.eventType);
    const amountInr = costInr(item.eventType, units);
    return { ...item, units, rateInr, amountInr };
  });

  const byUser = new Map();
  for (const row of rows) {
    const prev = byUser.get(row.userId) || {
      userId: row.userId,
      email: row.email,
      name: row.name,
      units: 0,
      amountInr: 0,
      byEvent: {},
    };
    prev.units += row.units;
    prev.amountInr += row.amountInr;
    prev.byEvent[row.eventType] = (prev.byEvent[row.eventType] || 0) + row.units;
    byUser.set(row.userId, prev);
  }

  const users = [...byUser.values()].sort((a, b) => b.amountInr - a.amountInr);
  const totalAmountInr = users.reduce((sum, u) => sum + u.amountInr, 0);
  const totalUnits = users.reduce((sum, u) => sum + u.units, 0);

  return {
    currency: USAGE_CURRENCY,
    ratesInr: { ...USAGE_RATES_INR },
    period: { from: from || null, to: to || null, label: label || null },
    items: rows,
    users,
    totals: { units: totalUnits, amountInr: totalAmountInr },
  };
}
