import { createClient } from '@supabase/supabase-js'
import { loggingFetch } from './errorLog'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey, { global: { fetch: loggingFetch } })
