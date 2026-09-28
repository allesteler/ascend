export type FinancialAccount = {
  name: string;
  type: "asset" | "debt";
  balance: number;
  change: string;
};

export function calculateNetWorth(
  accounts: FinancialAccount[],
): number {
  return accounts.reduce((total, account) => {
    if (account.type === "debt") {
      return total - account.balance;
    }

    return total + account.balance;
  }, 0);
}