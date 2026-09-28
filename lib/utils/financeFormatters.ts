export function parseCurrencyString(value: string) {
  const numericValue = Number(
    value.replace(/[^0-9.]/g, ""),
  );

  return Number.isNaN(numericValue)
    ? 0
    : numericValue;
}

export function formatCurrency(
  value: number,
) {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatTransactionAmount(
  amount: number,
  category: string,
) {
  const formattedAmount = Math.abs(
    amount,
  ).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return category === "Income"
    ? `+$${formattedAmount}`
    : `-$${formattedAmount}`;
}

export function convertDisplayDateToInputDate(
  displayDate: string,
) {
  const currentYear =
    new Date().getFullYear();

  const parsedDate = new Date(
    `${displayDate}, ${currentYear}`,
  );

  if (
    Number.isNaN(
      parsedDate.getTime(),
    )
  ) {
    return "";
  }

  const year =
    parsedDate.getFullYear();

  const month = String(
    parsedDate.getMonth() + 1,
  ).padStart(2, "0");

  const day = String(
    parsedDate.getDate(),
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}