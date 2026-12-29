import { createClient } from '@supabase/supabase-js'

// A chave publicável pode ficar no código: quem protege os dados são as regras da tabela (supabase.sql).
export const supabase = createClient('https://jiiqkjklopntszvhakzn.supabase.co', 'sb_publishable_-0MWxa3etJg8MTQoMu06cw_LD4gep1N')
