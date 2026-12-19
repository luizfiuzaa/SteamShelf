export function steamError(error: unknown): [number, string] {
  const status = (error as { status?: number } | null)?.status
  if (status === 403 || status === 401) {
    return [401, 'A Steam recusou a chave da API. Verifique a chave e tente de novo.']
  }
  if (status === 429) return [429, 'Muitas consultas à Steam. Aguarde um minuto e tente novamente.']
  if (status && status >= 500) return [502, 'A Steam está indisponível. Tente novamente em instantes.']

  // ofetch e fetch podem encapsular o erro de rede em níveis diferentes.
  // Não repasse o erro original, que pode conter dados da requisição.
  let cause = error
  for (let depth = 0; depth < 5 && cause && typeof cause === 'object'; depth++) {
    const current = cause as { code?: string, name?: string, cause?: unknown }
    if (current.code === 'EACCES' || current.code === 'EPERM') {
      return [503, 'O servidor não tem permissão para acessar a Steam. Reinicie o Nuxt em um ambiente com acesso à internet.']
    }
    if (current.code === 'ENOTFOUND' || current.code === 'EAI_AGAIN') {
      return [503, 'O servidor não conseguiu localizar api.steampowered.com. Verifique a conexão e o DNS do servidor.']
    }
    if (current.name === 'TimeoutError' || current.name === 'AbortError'
      || current.code === 'ETIMEDOUT' || current.code === 'UND_ERR_CONNECT_TIMEOUT') {
      return [504, 'A consulta à Steam demorou demais. Tente novamente.']
    }
    cause = current.cause
  }
  return [502, 'Não foi possível consultar a Steam. Verifique a conexão do servidor com api.steampowered.com.']
}
