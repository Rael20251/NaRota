import {
  Armchair, Baby, Car, ChefHat, Drill, Droplet, Flower2, GraduationCap, Hammer, HeartHandshake, LayoutGrid, Laptop,
  type LucideIcon, PaintRoller, Package, Scissors, ShieldCheck, Snowflake, Sparkles, SprayCan, Truck, Wrench, Zap, BrickWall, Dog,
  Scale, Calculator, FileText, Camera, Dumbbell,
} from "lucide-react";

/** Ícone e tom pastel de cada profissão. Os tons ajudam a reconhecer a profissão sem ler. */
export const visualProfissao: Record<string, { Icone: LucideIcon; tom: string }> = {
  diarista: { Icone: SprayCan, tom: "#E6F5BE" },
  reparos: { Icone: Hammer, tom: "#DCEBFA" },
  eletricista: { Icone: Zap, tom: "#FCE6D6" },
  encanador: { Icone: Droplet, tom: "#DDF3EC" },
  pedreiro: { Icone: BrickWall, tom: "#F4EADF" },
  pintor: { Icone: PaintRoller, tom: "#FFE1D9" },
  montador: { Icone: Drill, tom: "#E0F2F7" },
  marceneiro: { Icone: Armchair, tom: "#F4F1E6" },
  serralheiro: { Icone: Wrench, tom: "#E7EAF0" },
  "ar-condicionado": { Icone: Snowflake, tom: "#DCEBFA" },
  jardinagem: { Icone: Flower2, tom: "#E6F5BE" },
  eventos: { Icone: ChefHat, tom: "#FBE3EA" },
  cuidados: { Icone: HeartHandshake, tom: "#FFE1D9" },
  baba: { Icone: Baby, tom: "#FBE3EA" },
  beleza: { Icone: Sparkles, tom: "#FCE6D6" },
  costura: { Icone: Scissors, tom: "#F4EADF" },
  fretes: { Icone: Truck, tom: "#E0F2F7" },
  motorista: { Icone: Car, tom: "#E7EAF0" },
  mecanico: { Icone: Wrench, tom: "#F4F1E6" },
  tecnico: { Icone: Laptop, tom: "#DCEBFA" },
  aulas: { Icone: GraduationCap, tom: "#DDF3EC" },
  pets: { Icone: Dog, tom: "#FCE6D6" },
  seguranca: { Icone: ShieldCheck, tom: "#E7EAF0" },
  advogado: { Icone: Scale, tom: "#E7EAF0" },
  contador: { Icone: Calculator, tom: "#DDF3EC" },
  despachante: { Icone: FileText, tom: "#F4EADF" },
  fotografo: { Icone: Camera, tom: "#FBE3EA" },
  personal: { Icone: Dumbbell, tom: "#E6F5BE" },
  outros: { Icone: Package, tom: "#F4F1E6" },
};

export const visualTodas = { Icone: LayoutGrid, tom: "#F4F1E6" };

export function visual(slug: string) {
  return visualProfissao[slug] ?? visualProfissao.outros;
}

/** Quadradinho arredondado com o ícone da profissão no tom dela. */
export function IconeProfissao({ slug, tamanho = "md" }: { slug: string; tamanho?: "sm" | "md" | "lg" }) {
  const { Icone, tom } = visual(slug);
  const caixa = tamanho === "lg" ? "h-14 w-14 rounded-[20px]" : tamanho === "sm" ? "h-9 w-9 rounded-xl" : "h-12 w-12 rounded-2xl";
  const icone = tamanho === "lg" ? "h-7 w-7" : tamanho === "sm" ? "h-[18px] w-[18px]" : "h-6 w-6";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center ${caixa}`} style={{ background: tom }}>
      <Icone className={`${icone} text-grafite/80`} strokeWidth={1.9} />
    </span>
  );
}
