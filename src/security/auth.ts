import { createHash, timingSafeEqual } from 'node:crypto'
import type { IncomingHttpHeaders } from 'node:http'
import type { ServerConfig } from '../config.js'

/**
 * API-key protection for the MCP endpoint. Callers send the key in the X-API-Key header.
 *
 * No key is stored in this repository: the accepted keys are read from MCP_API_KEYS (a
 * comma-separated list, so a key can be rotated without downtime), and the server refuses to
 * start without one.
 */
export interface AuthResult {
  ok: boolean
  subject?: string
  reason?: string
}

export interface TokenResponse {
  status: number
  body: Record<string, unknown>
}

export interface Auth {
  readonly type: 'API_KEY'
  /** The scheme named in the WWW-Authenticate header of a 401. */
  readonly scheme: 'ApiKey'
  readonly disabled: boolean
  authenticate(headers: IncomingHttpHeaders): AuthResult
  /** API-key servers have no token endpoint; declared so the shared server code compiles for both variants. */
  issueToken?(headers: IncomingHttpHeaders, form: URLSearchParams): TokenResponse
}

export function createAuth(
  config: ServerConfig,
  env: NodeJS.ProcessEnv = process.env,
): Auth {
  // Authentication can only be switched off explicitly, and only in DEVELOPMENT mode.
  const disabled =
    config.validationMode === 'DEVELOPMENT' && env.MCP_AUTH_DISABLED === 'true'
  if (disabled) {
    return {
      type: 'API_KEY',
      scheme: 'ApiKey',
      disabled: true,
      authenticate: () => ({ ok: true, subject: 'anonymous' }),
    }
  }

  const keys = (env.MCP_API_KEYS ?? '')
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean)
  if (keys.length === 0) {
    throw new Error(
      'Missing required environment variable: MCP_API_KEYS. ' +
        'Set it before starting the server (see .env.example).',
    )
  }
  const digests = keys.map(digest)

  return {
    type: 'API_KEY',
    scheme: 'ApiKey',
    disabled: false,
    authenticate(headers) {
      const value = headers['x-api-key']
      if (typeof value !== 'string' || value.length === 0) {
        return { ok: false, reason: 'missing API key' }
      }
      const candidate = digest(value)
      // Every stored key is compared so timing does not reveal which one matched.
      let matched = false
      for (const stored of digests) {
        if (timingSafeEqual(candidate, stored)) matched = true
      }
      return matched ? { ok: true, subject: 'api-key' } : { ok: false, reason: 'invalid API key' }
    },
  }
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value).digest()
}
