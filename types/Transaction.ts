export type TransactionType =
  | "income"
  | "expense"
  | "transfer";

export type Transaction = {
  name: string;
  category: string;

  // Display-only date, e.g. "September 15"
  date: string;

  // Real date used for logic
  transactionDate: string;

  // Display-only amount, e.g. "+$2,500.00"
  amount: string;

  // Real numeric amount used for calculations
  amountValue: number;

  // Real transaction classification
  transactionType: TransactionType;
};