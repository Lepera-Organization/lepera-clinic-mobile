// Preview web: the bearer token stays in memory and disappears on reload.
let token: string | null = null;
export async function readToken() {
  return token;
}
export async function saveToken(value: string) {
  token = value;
}
export async function clearToken() {
  token = null;
}
