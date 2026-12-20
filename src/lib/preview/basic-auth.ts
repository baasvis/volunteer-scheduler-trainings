// Compares every character, so the response time doesn't leak the password.
const sameText = (a: string, b: string) => {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
};

const hasAccess = (authorization: string | null, credentials: string) => {
  const match = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(authorization ?? "");
  if (!match) return false;

  try {
    const given = new TextDecoder().decode(
      Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0)),
    );
    return sameText(given, credentials);
  } catch {
    return false;
  }
};

export const gateDecision = (
  env: Record<string, string | undefined>,
  pathname: string,
  authorization: string | null,
) => {
  const password = env.PREVIEW_PASSWORD;
  if (env.PREVIEW_GATE !== "on" && !password) return "open";
  if (pathname.startsWith("/health/")) return "open";
  if (!password) return "locked";

  const user = env.PREVIEW_USER?.trim() || "desering";
  const passwords = [password, env.PREVIEW_VISITOR_PASSWORD].filter(
    (value): value is string => Boolean(value),
  );
  return passwords.some((value) => hasAccess(authorization, `${user}:${value}`))
    ? "allow"
    : "deny";
};
