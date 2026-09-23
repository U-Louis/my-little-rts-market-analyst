const STEAM_USER_AGENT =
  "RTS-Market-Analyst/1.0 (+https://github.com/U-Louis/my-little-rts-market-analyst)";

export async function steamGet(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { "User-Agent": STEAM_USER_AGENT },
  });

  if (!response.ok) {
    throw new Error(`Steam HTTP ${response.status} for ${url}`);
  }

  return response.json() as Promise<unknown>;
}
