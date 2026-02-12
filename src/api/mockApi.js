const MAX_RETRIES = 3;
const DELAY_MIN = 5000;
const DELAY_MAX = 10000;

const processedKeys = new Set();

function randomResponse() {
  const n = Math.floor(Math.random() * 3);
  if (n === 0) return "success";
  if (n === 1) return "error";
  return "delayed";
}

function buildSuccess(id, email, amount) {
  return {
    status: 200,
    data: {
      id,
      email,
      amount,
      timestamp: new Date().toISOString(),
    },
  };
}

export async function submitForm(email, amount, idempotencyKey) {
  if (processedKeys.has(idempotencyKey)) {
    return buildSuccess(idempotencyKey, email, amount);
  }

  const response = randomResponse();

  if (response === "success") {
    processedKeys.add(idempotencyKey);
    return buildSuccess(idempotencyKey, email, amount);
  }

  if (response === "error") {
    return {
      status: 503,
      error: "Service temporarily unavailable",
    };
  }

  const delay =
    Math.floor(Math.random() * (DELAY_MAX - DELAY_MIN + 1)) + DELAY_MIN;
  await new Promise((resolve) => setTimeout(resolve, delay));

  processedKeys.add(idempotencyKey);
  return buildSuccess(idempotencyKey, email, amount);
}

export async function submitFormWithRetry(
  email,
  amount,
  idempotencyKey,
  onRetry
) {
  let attempt = 0;

  while (true) {
    const result = await submitForm(email, amount, idempotencyKey);

    if (result.status !== 503 || attempt >= MAX_RETRIES) {
      return result;
    }

    attempt++;
    onRetry(attempt);

    const wait = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}
