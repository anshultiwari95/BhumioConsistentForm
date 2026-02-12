import { useState, useRef } from "react";
import { submitFormWithRetry } from "../api/mockApi";

const INPUT_STYLE =
  "w-full px-4 py-3 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 disabled:bg-gray-100 disabled:cursor-not-allowed";

const BTN_PRIMARY =
  "w-full py-3 px-6 bg-emerald-500 text-white font-medium rounded-lg hover:bg-emerald-600 transition-colors";

const BTN_SECONDARY =
  "w-full py-3 px-6 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 transition-colors";

export default function Form() {
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState("idle");
  const [retryCount, setRetryCount] = useState(0);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const isSubmitting = useRef(false);
  const submittedKeys = useRef(new Set());

  function reset() {
    setStatus("idle");
    setRetryCount(0);
    setError("");
    setData(null);
    setEmail("");
    setAmount("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting.current) return;

    if (!email?.trim() || !amount) {
      setStatus("error");
      setError("All fields are required");
      return;
    }

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setStatus("error");
      setError("Amount must be positive");
      return;
    }

    const key = `${email.trim()}-${amountNum}`;
    if (submittedKeys.current.has(key)) {
      setStatus("error");
      setError("This submission was already completed. Use different email or amount.");
      return;
    }

    isSubmitting.current = true;
    setStatus("pending");
    setRetryCount(0);

    try {
      const result = await submitFormWithRetry(
        email,
        amountNum,
        crypto.randomUUID(),
        setRetryCount
      );

      if (result.status === 200) {
        submittedKeys.current.add(key);
        setData(result.data);
        setStatus("success");
        setEmail("");
        setAmount("");
      } else {
        setStatus("error");
        setError(result.error || "Submission failed");
      }
    } catch {
      setStatus("error");
      setError("Unexpected error occurred");
    } finally {
      isSubmitting.current = false;
    }
  }

  const pending = status === "pending";

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-xl shadow-xl">
      <h2 className="text-center text-gray-800 text-2xl font-semibold mb-8">
        Eventually Consistent Form
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="font-medium text-gray-600 text-sm">
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            disabled={pending}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="user@example.com"
            className={INPUT_STYLE}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="amount" className="font-medium text-gray-600 text-sm">
            Amount
          </label>
          <input
            id="amount"
            type="number"
            value={amount}
            disabled={pending}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min="0"
            step="0.01"
            className={INPUT_STYLE}
          />
        </div>

        {status === "idle" && (
          <button type="submit" className={BTN_PRIMARY}>
            Submit
          </button>
        )}

        {status === "pending" && (
          <button
            type="button"
            disabled
            className="w-full py-3 px-6 bg-amber-500 text-white font-medium rounded-lg cursor-not-allowed flex items-center justify-center gap-2 opacity-90"
          >
            <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            Processing...
            {retryCount > 0 && (
              <span className="text-sm">Retry {retryCount}/3</span>
            )}
          </button>
        )}

        {status === "success" && (
          <div className="text-center p-5 bg-emerald-50 rounded-lg border-2 border-emerald-500">
            <p className="text-emerald-800 font-medium text-lg mb-4">✓ Success</p>
            <pre className="text-left bg-white p-4 rounded-lg border border-gray-200 mb-4 overflow-x-auto text-sm">
              {JSON.stringify(data, null, 2)}
            </pre>
            <button type="button" onClick={reset} className={BTN_SECONDARY}>
              Submit Another
            </button>
          </div>
        )}

        {status === "error" && (
          <div className="text-center p-5 bg-red-50 rounded-lg border-2 border-red-500">
            <p className="text-red-800 font-medium mb-4">✗ {error}</p>
            <button type="button" onClick={reset} className={BTN_SECONDARY}>
              Try Again
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
