// An unknown API must never fall through to the game's HTML SPA shell.
export function onRequest(): Response {
  return new Response(JSON.stringify({
    code: 'API_NOT_FOUND', error: 'This game API endpoint does not exist.',
  }), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
