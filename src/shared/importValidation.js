function isValidPositiveAmount(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0;
}

function normalizeText(value) {
  return String(value ?? "").trim();
}

export function validateExpenseInput(category, amount, date, normalizeCategory) {
  const normalizedCategory = normalizeCategory(normalizeText(category));
  const numericAmount = Number(amount);
  const normalizedDate = normalizeText(date);

  if (!normalizedCategory || !isValidPositiveAmount(numericAmount) || !normalizedDate) {
    return { ok: false, error: "Expense category, amount, and date are required." };
  }

  return {
    ok: true,
    value: {
      category: normalizedCategory,
      amount: numericAmount,
      date: normalizedDate
    }
  };
}

export function validateIncomeInput(client, description, amount, date) {
  const normalizedClient = normalizeText(client);
  const normalizedDescription = normalizeText(description);
  const numericAmount = Number(amount);
  const normalizedDate = normalizeText(date);

  if (!normalizedClient || !normalizedDescription || !isValidPositiveAmount(numericAmount) || !normalizedDate) {
    return { ok: false, error: "Client, description, amount, and date are required." };
  }

  return {
    ok: true,
    value: {
      client: normalizedClient,
      description: normalizedDescription,
      amount: numericAmount,
      date: normalizedDate
    }
  };
}
