import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://kdwhfbgskqcxttpbnrlp.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imtkd2hmYmdza3FjeHR0cGJucmxwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgzMDIxMTMsImV4cCI6MjA3Mzg3ODExM30.5UQbBCxXcpT_w7l8mwV3YSUz5tw4an5tRJIT6yqtZLM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)