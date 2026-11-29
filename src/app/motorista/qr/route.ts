import QRCode from "qrcode";
import { NextResponse, type NextRequest } from "next/server";
import { statusMotorista } from "@/lib/contas";
import { linkMotorista, normalizarCodigo, qrSvg } from "@/lib/site";

/** Baixa o QR do motorista (PNG para imprimir em gráfica, SVG para ampliar sem perder qualidade). Só códigos aprovados. */
export async function GET(req: NextRequest) {
  const codigo = normalizarCodigo(req.nextUrl.searchParams.get("codigo") ?? undefined);
  if (!codigo || (await statusMotorista(codigo)) !== "ativo") return new NextResponse("Código não encontrado.", { status: 404 });
  const formato = req.nextUrl.searchParams.get("formato") === "svg" ? "svg" : "png";
  const nome = `narota-qr-${codigo.toLowerCase()}.${formato}`;
  const cabecalhos = { "Content-Disposition": `attachment; filename="${nome}"`, "Cache-Control": "private, max-age=300" };
  if (formato === "svg") {
    return new NextResponse(await qrSvg(linkMotorista(codigo)), { headers: { ...cabecalhos, "Content-Type": "image/svg+xml" } });
  }
  const png = await QRCode.toBuffer(linkMotorista(codigo), { type: "png", width: 1200, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0E0F12", light: "#FFFFFF" } });
  return new NextResponse(new Uint8Array(png), { headers: { ...cabecalhos, "Content-Type": "image/png" } });
}
