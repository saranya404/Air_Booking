// DRF field errors: { email: ["..."], password: ["..."] } -> { email: "...", password: "..." }
export function getFieldErrors(error) {
  const data = error.response?.data;
  if (!data || typeof data !== "object" || data.detail) return {};
  const errors = {};
  for (const [field, messages] of Object.entries(data)) {
    errors[field] = Array.isArray(messages) ? messages[0] : String(messages);
  }
  return errors;
}

// General message for banners
export function getErrorMessage(error) {
  if (!error.response) return "Cannot reach the server. Please check your connection and try again.";
  const detail = error.response.data?.detail;
  if (detail) return detail;
  return "Something went wrong. Please try again.";
}