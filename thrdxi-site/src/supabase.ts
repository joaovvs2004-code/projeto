import { createClient } from "@supabase/supabase-js";

// Endereço e chave PÚBLICA do Supabase (feita para ficar no navegador).
// O que protege as aulas são as regras de acesso (RLS) no banco, não esta chave.
export const supabase = createClient(
  "https://ykikldiycaykmlhznygr.supabase.co",
  "sb_publishable_4lxRnoq02nlRr0QNDtBsTw_owzOwe0R"
);
