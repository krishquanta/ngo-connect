import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export const isSupabaseConfigured =
  Boolean(supabaseUrl) &&
  Boolean(supabaseAnonKey) &&
  !supabaseUrl.includes('placeholder')

const makeClient = () => createBrowserClient(supabaseUrl, supabaseAnonKey)
type BrowserSupabaseClient = ReturnType<typeof makeClient>

let browserClient: BrowserSupabaseClient | null = null

export function createClient(): BrowserSupabaseClient {
  if (!browserClient) {
    browserClient = makeClient()
  }
  return browserClient
}
