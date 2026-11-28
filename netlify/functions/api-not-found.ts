export default async function handler(): Promise<Response> {
  return new Response(JSON.stringify({
    code: 'API_NOT_FOUND',
    error: 'This game API endpoint does not exist. Confirm that the Netlify deployment includes its functions.',
  }), {
    status: 404,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
