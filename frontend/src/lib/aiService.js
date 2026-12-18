import { supabase } from "./supabaseClient";

export async function generateText(payload) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Please log in again.");

  let response;
  try {
    response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.");
  }

  let result = {};
  try {
    result = await response.json();
  } catch {
    // the server did not return JSON
  }

  if (!response.ok) {
    throw new Error(result.error || "Could not generate content. Please try again.");
  }
  return { text: result.text || "", demo: Boolean(result.demo) };
}