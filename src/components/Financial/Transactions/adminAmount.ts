import type { PointLedgerType } from "../../../dto/response/points/pointsResponse";

/**
 * How an entry's amount reads to Amuze staff, as opposed to the customer's wallet view (+/−).
 * Only a paid credit is money (1 point = 1 MMK), so it alone carries a sign. Spends, extensions,
 * refunds and bonuses only move points between a wallet and its ads, so they are unsigned:
 * signing them would count the same money twice next to the purchase that paid for it.
 */
export const isMoneyIn = (type: PointLedgerType) => type === "purchase" || type === "admin_paid";

const num = (v: number) => Math.abs(v).toLocaleString("en-US");

export function adminAmount(type: PointLedgerType, amount: number): { text: string; money: boolean } {
    if (isMoneyIn(type)) return { text: `+${num(amount)} MMK`, money: true };
    switch (type) {
        case "admin_bonus": return { text: `${num(amount)} pts bonus`, money: false };
        case "refund": return { text: `${num(amount)} pts returned`, money: false };
        default: return { text: `${num(amount)} pts used`, money: false };
    }
}
