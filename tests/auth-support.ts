/** Test API keys. They exist only in these tests. */
export const AUTH_ENV = {
  MCP_API_KEYS: 'test-api-key-1,test-api-key-2',
}

/** The header that carries a valid API key. */
export async function authHeaders(_baseUrl: string): Promise<Record<string, string>> {
  return { 'x-api-key': 'test-api-key-1' }
}
