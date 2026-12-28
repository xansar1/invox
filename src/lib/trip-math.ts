/** Splits an amount into equal parts. The first people carry the paise that are left over. */
export const split = (amount: number, people: number) => Array.from({ length: people }, (_, n) => Math.floor(amount / people) + (n < amount % people ? 1 : 0));

export type Balance = { id: string; name: string; paid: number; share: number; sent: number; received: number; net: number };
export type Transfer = { fromId: string; from: string; toId: string; to: string; amount: number };

/** Few payments that clear everything: the largest debt goes to the largest claim first. */
export function transfers(balances: Balance[]): Transfer[] {
  const by = (sign: 1 | -1) => balances.filter((p) => p.net * sign > 0).map((p) => ({ ...p, open: Math.abs(p.net) })).sort((a, b) => b.open - a.open);
  const debtors = by(-1), creditors = by(1), result: Transfer[] = [];
  for (let d = 0, c = 0; d < debtors.length && c < creditors.length; ) {
    const amount = Math.min(debtors[d].open, creditors[c].open);
    result.push({ fromId: debtors[d].id, from: debtors[d].name, toId: creditors[c].id, to: creditors[c].name, amount });
    if (!(debtors[d].open -= amount)) d++;
    if (!(creditors[c].open -= amount)) c++;
  }
  return result;
}
