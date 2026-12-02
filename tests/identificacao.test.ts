import { describe, expect, it, vi } from "vitest";
import { cnpjValido, cpfValido, formatarCnpj, formatarCpf, mascararCpf } from "@/lib/documento";

vi.mock("server-only", () => ({}));

describe("CPF e CNPJ", () => {
  it("confere os dígitos do CPF", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("123")).toBe(false);
  });
  it("confere os dígitos do CNPJ", () => {
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11.222.333/0001-80")).toBe(false);
    expect(cnpjValido("00000000000000")).toBe(false);
  });
  it("formata enquanto digita e esconde o meio do CPF", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
    expect(formatarCpf("5299")).toBe("529.9");
    expect(formatarCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(mascararCpf("52998224725")).toBe("529.***.***-25");
  });
});

describe("prepararIdentificacao", async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const { prepararIdentificacao } = await import("@/lib/identificacao");
  const resposta = (status: number, corpo: unknown = {}) => (async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch;

  it("sem o campo não mexe; 'nenhum' apaga", async () => {
    expect(await prepararIdentificacao(undefined)).toBeUndefined();
    expect(await prepararIdentificacao({ tipo: "nenhum" })).toBeNull();
  });
  it("CPF válido vai só com números e sem consulta", async () => {
    const l = await prepararIdentificacao({ tipo: "cpf", numero: "529.982.247-25" });
    expect(l).toMatchObject({ tipo: "cpf", cpf: "52998224725", cnpj: null });
  });
  it("recusa CPF ou CNPJ com número errado", async () => {
    await expect(prepararIdentificacao({ tipo: "cpf", numero: "529.982.247-24" })).rejects.toThrow(/CPF/);
    await expect(prepararIdentificacao({ tipo: "mei", numero: "11.222.333/0001-80" })).rejects.toThrow(/CNPJ/);
  });
  it("MEI ativo na Receita fica conferido", async () => {
    const l = await prepararIdentificacao(
      { tipo: "mei", numero: "11.222.333/0001-81" },
      resposta(200, { descricao_situacao_cadastral: "ATIVA", opcao_pelo_mei: true, razao_social: "MARIA DA SILVA 52998224725" }),
    );
    expect(l).toMatchObject({ tipo: "mei", cnpj: "11222333000181", cnpj_ativo: true, cnpj_mei: true, razao_social: "MARIA DA SILVA 52998224725" });
    expect(l?.conferido_em).toBeTruthy();
  });
  it("CNPJ baixado ou inexistente é recusado", async () => {
    await expect(prepararIdentificacao({ tipo: "mei", numero: "11222333000181" }, resposta(200, { descricao_situacao_cadastral: "BAIXADA" }))).rejects.toThrow(/não está ativo/);
    await expect(prepararIdentificacao({ tipo: "mei", numero: "11222333000181" }, resposta(404))).rejects.toThrow(/Não achamos/);
  });
  it("se a consulta cair, aceita e marca como não conferido", async () => {
    const l = await prepararIdentificacao({ tipo: "mei", numero: "11222333000181" }, resposta(500));
    expect(l).toMatchObject({ cnpj_ativo: null, conferido_em: null });
  });
});
