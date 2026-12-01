import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { motoristaDaOrigem } from "@/lib/repo";

// Banco de mentira: só a busca do motorista pelo código.
function banco(motorista: Record<string, unknown> | null) {
  const q = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: motorista, error: null }) };
  return { from: () => q } as unknown as SupabaseClient;
}

describe("atribuição ao motorista do QR", () => {
  const m = { id: "m1", usuario_id: "u-motorista" };
  it("conta quando o motorista não é parte", async () => {
    expect(await motoristaDaOrigem(banco(m), "ABC", ["u-cliente", "u-dono"])).toEqual({ id: "m1" });
  });
  it("não conta quando o próprio motorista chama ou é dono do anúncio", async () => {
    expect(await motoristaDaOrigem(banco(m), "ABC", ["u-motorista", "u-dono"])).toBeNull();
    expect(await motoristaDaOrigem(banco(m), "ABC", [null, "u-motorista"])).toBeNull();
  });
  it("sem código ou motorista inativo, não conta", async () => {
    expect(await motoristaDaOrigem(banco(m), undefined, [])).toBeNull();
    expect(await motoristaDaOrigem(banco(null), "ABC", [])).toBeNull();
  });
  it("motorista sem conta ligada continua contando", async () => {
    expect(await motoristaDaOrigem(banco({ id: "m2", usuario_id: null }), "ABC", [null, null])).toEqual({ id: "m2" });
  });
});
