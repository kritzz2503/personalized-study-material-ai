import { supabase } from "./supabaseClient";

async function callApi(payload) {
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
  return result;
}

export async function generateText(payload) {
  const result = await callApi(payload);
  return {
    text: result.text || "",
    demo: Boolean(result.demo),
    truncated: Boolean(result.truncated),
  };
}

function isValidQuestion(q) {
  if (!q || typeof q.question !== "string") return false;
  switch (q.type) {
    case "mcq":
      return (
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(q.correct_index) &&
        q.correct_index >= 0 &&
        q.correct_index < 4
      );
    case "true_false":
      return typeof q.correct_answer === "boolean";
    case "fill_blank":
      return Array.isArray(q.accepted_answers) && q.accepted_answers.length > 0 && q.question.includes("_____");
    case "short_answer":
      return typeof q.model_answer === "string" && Array.isArray(q.key_points) && q.key_points.length >= 2;
    default:
      return false;
  }
}

export async function generateQuiz(payload) {
  const result = await callApi({ task: "quiz", ...payload });
  const quiz = result.quiz;

  const valid =
    quiz && Array.isArray(quiz.questions) && quiz.questions.length > 0 && quiz.questions.every(isValidQuestion);
  if (!valid) throw new Error("The quiz came back in the wrong format. Please try again.");

  return {
    title: quiz.title,
    question_type: quiz.question_type || payload.question_type || "mcq",
    questions: quiz.questions,
    requested: result.requested ?? quiz.questions.length,
    demo: Boolean(result.demo),
  };
}