export const feedbackMessageLimit = 2_000

export async function sendFeedback(endpoint: string, id: string, message: string,
  game?: { id: string, name: string }) {
  const signal = AbortSignal.timeout(15_000)
  const post = (gameId: string, text: string) => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({ game: gameId, message: text, id }),
    signal,
  })
  const response = await post(game?.id ?? '', message)
  // An older Worker rejects new catalogue IDs before delivery.
  if (response.status !== 400 || !game) return response
  const labeled = `[${game.name}]\n${message}`
  if (labeled.length > feedbackMessageLimit) return response
  return post('', labeled)
}
