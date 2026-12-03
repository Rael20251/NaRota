import { describe, expect, it } from "vitest";
import { limparEtiqueta, origemDoReferer } from "@/lib/origem";

describe("origem", () => {
  it("limpa etiquetas", () => {
    expect(limparEtiqueta("Instagram Bio")).toBe("instagram-bio");
    expect(limparEtiqueta("Grupo_Águas.Claras")).toBe("grupo-aguas-claras");
    expect(limparEtiqueta("a")).toBeNull();
    expect(limparEtiqueta("<script>")).toBe("script");
  });
  it("reconhece sites", () => {
    expect(origemDoReferer("https://l.instagram.com/?u=x", "narota.com.br")).toBe("instagram");
    expect(origemDoReferer("https://m.facebook.com/", "narota.com.br")).toBe("facebook");
    expect(origemDoReferer("https://www.google.com/", "narota.com.br")).toBe("google");
    expect(origemDoReferer("https://blog.exemplo.com.br/post", "narota.com.br")).toBe("site-blog-exemplo-com-br");
    expect(origemDoReferer("https://narota.com.br/buscar", "narota.com.br")).toBeNull();
    expect(origemDoReferer("https://narota-theta.vercel.app/", "narota.com.br")).toBeNull();
    expect(origemDoReferer("lixo", "narota.com.br")).toBeNull();
  });
});
