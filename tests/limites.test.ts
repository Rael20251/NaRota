import { describe, expect, it } from "vitest";
import { cronAutorizado } from "@/lib/cron";
import { ipDoPedido } from "@/lib/antispam";

describe("segredo do cron", () => {
  it("aceita só o Bearer certo", () => {
    expect(cronAutorizado("Bearer abc123", "abc123")).toBe(true);
    expect(cronAutorizado("Bearer abc124", "abc123")).toBe(false);
    expect(cronAutorizado("abc123", "abc123")).toBe(false);
    expect(cronAutorizado(null, "abc123")).toBe(false);
    expect(cronAutorizado("Bearer ", "")).toBe(false);
    expect(cronAutorizado("Bearer x", undefined)).toBe(false);
  });
});

describe("IP do pedido", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("prefere o x-real-ip (posto pela Vercel) ao x-forwarded-for (que o visitante pode inventar)", () => {
    expect(ipDoPedido(h({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "9.9.9.9, 1.1.1.1" }))).toBe("1.1.1.1");
    expect(ipDoPedido(h({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" }))).toBe("2.2.2.2");
    expect(ipDoPedido(h({}))).toBe("sem-ip");
  });
});
