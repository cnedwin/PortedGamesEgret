import { passageFare, settle } from './sim/career.mjs';
import { commissionSilver } from './sim/commissions.mjs';
import { spoils } from './sim/wrecks.mjs';

// A signed order stops changing at landfall. Quote each choice once, even
// when the letter repaints on focus, an arriving portrait or a rotation.
const quotes = new WeakMap();

export function straitReceipt(log, order) {
  if (!order.strait || !order.action || order.paid) return null;
  const prior = quotes.get(order);
  if (prior) return prior;
  // Use the full ledger on isolated copies so discoveries, crew bonuses and
  // regional perks are included without spending a receipt or advancing time.
  const choices = [0, 1].map((choice) => settle(structuredClone(log), structuredClone(order), choice));
  if (choices.some((entry) => !entry)) return null;
  const fare = passageFare(order.route);
  const tow = spoils({ prizes: order.prizes });
  const salvage = spoils({ prizes: 0, salvaged: order.salvaged });
  const bonus = commissionSilver(order);
  const totals = choices.map((entry) => entry.purse);
  const extra = totals[1] - fare - tow - salvage - bonus;
  const receipt = { fare, tow, salvage, bonus, extra, totals };
  quotes.set(order, receipt);
  return receipt;
}
