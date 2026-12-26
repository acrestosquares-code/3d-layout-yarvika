// The separately hosted private map uses worker.js for its authenticated proxy.
// Do not expose a service credential through an unprotected standalone deployment.
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  return res.status(410).json({error:'Use the privately hosted A2S Yarvika layout.'});
}
