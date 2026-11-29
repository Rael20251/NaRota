import { describe, expect, it } from "vitest";
import { ehSegunda, hojeBrasilia, semanaDoAno, somarDias } from "@/lib/dias";
import { tipoDaImagem } from "@/lib/fotos";
import { dicasDoAnuncio } from "@/lib/desempenho";
import { ordenarCandidatos } from "@/lib/orcamentos";
import { textoEmail, textoWhatsapp } from "@/lib/avisos";
import { ladoDoPapel } from "@/lib/lembretes";

describe("datas em Brasília", () => {
  it("vira o dia à meia-noite de Brasília, não de Londres", () => {
    expect(hojeBrasilia(new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-30");
    expect(hojeBrasilia(new Date("2026-12-01T03:30:00Z"))).toBe("2026-12-01");
  });
  it("soma dias atravessando mês e ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("calcula a semana ISO e a segunda-feira", () => {
    expect(semanaDoAno("2026-11-30")).toBe("2026-W49");
    expect(semanaDoAno("2027-01-01")).toBe("2026-W53");
    expect(semanaDoAno("2027-01-04")).toBe("2027-W01");
    expect(ehSegunda("2026-11-30")).toBe(true);
    expect(ehSegunda("2026-12-01")).toBe(false);
  });
});

describe("fotos", () => {
  it("aceita só JPEG e WebP de verdade, pelos primeiros bytes", () => {
    expect(tipoDaImagem(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0]))).toBe("image/jpeg");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(tipoDaImagem(webp)).toBe("image/webp");
    expect(tipoDaImagem(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(tipoDaImagem(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull();
  });
});

describe("meu desempenho", () => {
  it("anúncio completo não recebe dicas", () => {
    expect(dicasDoAnuncio({ fotos: 4, temPreco: true, dias: 5, descricao: "x".repeat(200), nivel: 1, avaliacoes: 5 })).toEqual([]);
  });
  it("aponta o que falta", () => {
    const d = dicasDoAnuncio({ fotos: 0, temPreco: false, dias: 0, descricao: "curta", nivel: 0, avaliacoes: 0 });
    expect(d).toHaveLength(6);
    expect(d[0]).toMatch(/fotos/);
  });
});

describe("pedido de orçamento", () => {
  const c = (id: string, extra: Partial<{ destaque: boolean; recebidos: number; nivel: number; nota: number }>) => ({ id, usuario_id: id, nome: id, destaque: false, recebidos: 0, nivel: 0, nota: 0, ...extra });
  it("destaque primeiro, depois quem recebeu menos pedidos, depois selo e nota", () => {
    const ordem = ordenarCandidatos([c("a", { recebidos: 3, nota: 5 }), c("b", { recebidos: 0 }), c("c", { destaque: true, recebidos: 9 }), c("d", { recebidos: 0, nivel: 1 })]);
    expect(ordem.map((x) => x.id)).toEqual(["c", "d", "b", "a"]);
  });
});

describe("avisos", () => {
  it("texto do WhatsApp sai numa linha só", () => {
    expect(textoWhatsapp("Olá\n\nmundo   lindo")).toBe("Olá mundo lindo");
  });
  it("e-mail traz o link e como desligar", () => {
    const t = textoEmail({ chave: "x", assunto: "a", texto: "Seu anúncio foi aprovado.", caminho: "/profissional/1" }, "https://narota.com.br");
    expect(t).toContain("https://narota.com.br/profissional/1");
    expect(t).toContain("https://narota.com.br/conta");
  });
  it("sabe quem é profissional e quem é contratante em cada contato", () => {
    // No perfil, o dono é o profissional; na vaga, o dono é o contratante.
    expect(ladoDoPapel({ perfil_id: "p" }, "profissional")).toBe("dono");
    expect(ladoDoPapel({ perfil_id: "p" }, "contratante")).toBe("clicou");
    expect(ladoDoPapel({ perfil_id: null }, "profissional")).toBe("clicou");
    expect(ladoDoPapel({ perfil_id: null }, "contratante")).toBe("dono");
  });
});
