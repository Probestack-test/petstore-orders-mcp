import { describe, expect, it } from 'vitest'
import { loadServerConfig } from '../src/config.js'
import { createAuth } from '../src/security/auth.js'
import { AUTH_ENV } from './auth-support.js'

const config = await loadServerConfig()

describe('API key authentication', () => {
  const auth = createAuth(config, AUTH_ENV as NodeJS.ProcessEnv)

  it('accepts any of the configured keys', () => {
    expect(auth.authenticate({ 'x-api-key': 'test-api-key-1' }).ok).toBe(true)
    expect(auth.authenticate({ 'x-api-key': 'test-api-key-2' }).ok).toBe(true)
  })

  it('refuses a wrong or missing key', () => {
    expect(auth.authenticate({ 'x-api-key': 'wrong' }).ok).toBe(false)
    expect(auth.authenticate({ 'x-api-key': '' }).ok).toBe(false)
    expect(auth.authenticate({}).ok).toBe(false)
  })

  it('will not start without a key', () => {
    expect(() => createAuth(config, {} as NodeJS.ProcessEnv)).toThrow(/MCP_API_KEYS/)
  })

  it('can only be switched off explicitly, and only in development mode', () => {
    const env = { MCP_AUTH_DISABLED: 'true' } as NodeJS.ProcessEnv

    expect(() => createAuth({ ...config, validationMode: 'PRODUCTION' }, env)).toThrow()
    expect(createAuth({ ...config, validationMode: 'DEVELOPMENT' }, env).disabled).toBe(true)
  })
})
