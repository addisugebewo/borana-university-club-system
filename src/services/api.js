export const API_URL = "http://localhost/borana-api/api";

export async function getCurrentUser() {
  const response = await fetch(`${API_URL}/check-session.php`, {
    credentials: "include",
  });

  if (response.status === 401) return null;
  if (!response.ok) throw new Error("Could not check your session.");

  const data = await response.json();
  return data.student;
}
export async function sendAiMessage(message) {
  const res = await fetch("http://localhost/borana-api/api/ai-chat.php", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "AI request failed");
  }
  return data.reply;
}