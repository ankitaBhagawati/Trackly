import { createClient } from '@supabase/supabase-js'

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

const supabaseUrl = rawUrl?.startsWith('https://') ? rawUrl : 'https://placeholder.supabase.co'
const supabaseAnonKey = rawKey?.length > 20 ? rawKey : 'placeholder_key_not_configured_xx'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
