import { randomUUID } from "node:crypto";

/**
 * DEMONSTRAÇÃO: pedidos ficam na memória do servidor e somem ao reiniciar.
 * Na versão com banco, isto vira um insert em `pedidos_contato`.
 */
export type Pedido = {
  id: string;
  perfilId?: string;
  oportunidadeId?: string;
  motorista?: string;
  criadoEm: string;
  perguntarEm: string;
  estado: "aberto" | "fechou" | "nao_fechou" | "sem_resposta";
};

const g = globalThis as unknown as { __pedidos?: Map<string, Pedido> };
const pedidos = (g.__pedidos ??= new Map());

export function criarPedido(dados: Pick<Pedido, "perfilId" | "oportunidadeId" | "motorista">): Pedido {
  const agora = new Date();
  const p: Pedido = {
    id: randomUUID().slice(0, 8),
    ...dados,
    criadoEm: agora.toISOString(),
    perguntarEm: new Date(agora.getTime() + 2 * 24 * 3600 * 1000).toISOString(),
    estado: "aberto",
  };
  pedidos.set(p.id, p);
  return p;
}

export function pedidoPorId(id: string) {
  return pedidos.get(id) ?? null;
}

export function responderPedido(id: string, estado: Pedido["estado"]) {
  const p = pedidos.get(id);
  if (p) p.estado = estado;
  return p ?? null;
}
