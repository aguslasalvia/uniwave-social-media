import { isAxiosError } from "axios";

// Message to show for a failed request, according to its HTTP status.
export function getErrorMessage(
  error: unknown,
  messages: Record<number, string>,
  fallback: string,
): string {
  if (!isAxiosError(error)) return fallback;
  if (!error.response) return "No pudimos conectarnos. Revisá tu conexión.";
  return messages[error.response.status] ?? fallback;
}
