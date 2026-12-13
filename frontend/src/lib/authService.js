const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function signIn({ email, password }) {
  await wait(800);
  if (password === "wrong") throw new Error("Invalid email or password.");
  return { ok: true };
}

export async function signUp({ email, password, role }) {
  await wait(800);
  return { ok: true, needsConfirmation: false };
}

export async function signOut() {
  await wait(200);
}