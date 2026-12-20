// Small helper for the AI endpoints on the Node API in /server.
// Database reads and writes go straight to Supabase (see src/lib/db.ts).
// Local dev default is http://localhost:4000/api. For a deployed site set VITE_API_URL
// (for example in .env.production).
import { supabase } from './supabase'

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:4000/api').replace(/\/+$/, '')

async function authHeader(): Promise<Record<string, string>> {
  try {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Something went wrong. Please try again.')
  return data as T
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const auth = await authHeader()
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...auth },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the server. Check your internet and try again.')
  }
  return readJson<T>(res)
}

/** POST a multipart form (for example an uploaded video). The browser sets the boundary header. */
export async function apiForm<T>(path: string, form: FormData, signal?: AbortSignal): Promise<T> {
  const auth = await authHeader()
  let res: Response
  try {
    res = await fetch(BASE + path, {
      method: 'POST',
      headers: auth,
      body: form,
      signal,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new Error('Cannot reach the server. Check your internet and try again.')
  }
  return readJson<T>(res)
}

export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.')
