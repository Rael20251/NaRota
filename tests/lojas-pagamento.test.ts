import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { aplicarPagamentoLoja } from "@/lib/lojasPagamento";

const ID = "33333333-3333-4333-8333-333333333333";
const linha = { id: ID, valor_centavos: 9900, provedor_id: "77" };
const pg = { id: 77, status: "approved", transaction_amount: 99, currency_id: "BRL", external_reference: `loja:${ID}` };

function banco(achada: typeof linha | null = linha) {
  const rpc = vi.fn(async () => ({ data: true, error: null }));
  const consulta = { select: () => consulta, eq: () => consulta, maybeSingle: async () => ({ data: achada, error: null }) };
  return { s: { from: () => consulta, rpc } as unknown as SupabaseClient, rpc };
}

describe("Pix da loja parceira", () => {
  it("só soma os dias quando é a cobrança criada, com o valor certo", async () => {
    const ok = banco();
    await aplicarPagamentoLoja(ok.s, pg);
    expect(ok.rpc).toHaveBeenCalledWith("ativar_pagamento_loja", { p_id: ID });
    for (const errado of [{ transaction_amount: 1 }, { id: 78 }, { currency_id: "ARS" }, { external_reference: "loja:x" }, { status: "pending" }]) {
      const b = banco();
      await aplicarPagamentoLoja(b.s, { ...pg, ...errado });
      expect(b.rpc, JSON.stringify(errado)).not.toHaveBeenCalled();
    }
    const some = banco(null);
    expect(await aplicarPagamentoLoja(some.s, pg)).toBeNull();
  });

  it("tira os dias quando o Pix é devolvido", async () => {
    const b = banco();
    await aplicarPagamentoLoja(b.s, { ...pg, status: "refunded" });
    expect(b.rpc).toHaveBeenCalledWith("estornar_pagamento_loja", { p_id: ID });
  });
});
