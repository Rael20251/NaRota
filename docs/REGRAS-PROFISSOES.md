# NaRota: cuidados por profissão (08/12/2026)

Análise das 29 categorias do /ofereco (src/lib/catalogo.ts). Só análise, nada foi mudado no site. Não é parecer jurídico: os pontos marcados com "conferir" pedem confirmação de advogado ou do órgão.

## Prioridade (o que fazer primeiro)

1. **Advogado: virar "só lista".** O Tribunal de Ética da OAB/SP (20/03/2025) decidiu que plataforma que faz "conexões personalizadas, recomendações ou encaminhamentos" de advogados é captação indevida. Lista onde o advogado só aparece e o cliente toma a iniciativa é permitida. Hoje o NaRota daria a um advogado: selo e destaque grátis de Fundador, destaque pago, "Indicado por clientes", pedido do modo concierge e "Mais procuradas". Tudo isso deve ficar DESLIGADO para advogado. Exigir nº da OAB e conferir no Cadastro Nacional (cna.oab.org.br) antes de aprovar.
2. **"Portaria e segurança": tirar a segurança.** O Estatuto da Segurança Privada (Lei 14.967/2024, regulado pelo Decreto 13.012/2026) proíbe segurança privada prestada por pessoa física/autônomo; só empresa autorizada pela Polícia Federal. Renomear para "Portaria e zeladoria" e bloquear anúncios com vigilante, segurança, escolta, armado.
3. **Campo "registro no conselho" obrigatório** para profissões regulamentadas (tabela abaixo). O /admin confere no site público do conselho e o perfil ganha a marca "Registro conferido".
4. **Cuidador de idosos e babá: regras mais duras.** 18 anos ou mais, selo nível 2 obrigatório e certidão de antecedentes (Polícia Federal e TJDFT, grátis pela internet). O TST (IRR Tema 1) considera legítimo pedir antecedentes justamente para quem cuida de crianças, idosos e pessoas com deficiência e para domésticos. Guardar só "conferido em DD/MM", apagar o arquivo depois (LGPD, mínimo necessário).
5. **Lista de palavras proibidas e de alerta** no texto do anúncio (ver final), com o anúncio indo para revisão manual.
6. **Dicas de segurança por categoria** no perfil e no botão Chamar (ex.: "não pague tudo adiantado").

## Tabela

Risco: 🔴 alto (agir antes de aprovar o 1º perfil) · 🟠 médio · 🟢 baixo

| Profissão | Risco | O que validar / exigir | Texto de política (sugestão) |
|---|---|---|---|
| Advogado(a) | 🔴 | Nº OAB + seccional, conferido no CNA. Sem destaque, Fundador, concierge, "Indicado por", preço ou "promoção" | "Advogados aparecem só como lista informativa, conforme o Provimento 205/2021 da OAB. O NaRota não indica nem encaminha clientes a advogados." |
| Portaria e segurança | 🔴 | Só portaria/zeladoria/vigia sem arma. Segurança, vigilante, escolta: proibido (só empresa autorizada pela PF) | "Serviços de segurança privada só podem ser oferecidos por empresas autorizadas pela Polícia Federal e não são aceitos no NaRota." |
| Cuidador de idosos | 🔴 | 18+, selo nível 2, antecedentes. "Técnico de enfermagem" só com COREN; sem COREN, não oferecer medicação injetável, curativo, sonda | "Cuidadores passam por conferência de documentos e antecedentes. Procedimentos de enfermagem só com registro no COREN." |
| Babá | 🔴 | 18+, selo nível 2, antecedentes, referências | "Babás passam por conferência de documentos e antecedentes. Sempre peça referências e faça uma conversa antes." |
| Personal trainer e saúde | 🔴 | Por serviço: personal → CREF (Lei 9.696/98); nutricionista → CRN; fisioterapeuta → CREFITO. Massagem sem promessa de tratamento ou cura | "Profissões de saúde e educação física só publicam com registro no conselho, conferido pelo NaRota." |
| Contador e MEI | 🟠 | "Contador" só com CRC. Quem só ajuda com MEI se apresenta como "assistente de MEI", sem dizer que é contador. Avisar que abrir MEI é grátis no gov.br | "Abrir o MEI é gratuito no gov.br. Só quem tem CRC pode se apresentar como contador." |
| Despachante e documentos | 🟠 | Se disser "credenciado Detran", conferir (conferir regra atual do Detran-DF). Proibir "CNH sem prova", "tirar pontos/multas", "limpar nome" | "É proibido prometer resultado em órgão público, como CNH sem exame ou cancelamento de multas." |
| Motorista e entregas | 🟠 | CNH com EAR. Motoboy: Lei 12.009/2009 (21 anos, 2 anos de CNH A, curso). Sem "lotação" ou transporte pirata | "Transporte de pessoas e entregas exigem CNH com atividade remunerada (EAR)." |
| Fretes e mudanças | 🟠 | CNH compatível com o veículo; RNTRC da ANTT para frete remunerado (conferir se vale para carreto dentro do DF). Golpe comum: pagamento adiantado | "Combine o valor antes e evite pagar tudo adiantado. Confira a placa do veículo." |
| Eletricista | 🟠 | Sem registro obrigatório para serviço residencial simples. Projeto, laudo ou ART só com CREA ou CFT | "Projetos e laudos elétricos (ART/TRT) só por profissional com CREA ou CFT." |
| Beleza e estética | 🟠 | Proibir botox, preenchimento, harmonização, microagulhamento por esteticista (TJDFT, 2025) | "Procedimentos invasivos, como toxina botulínica e preenchimento, não podem ser anunciados aqui." |
| Pedreiro e obras | 🟠 | Obra estrutural ou reforma em condomínio pede responsável técnico (ART, NBR 16.280) | "Reformas que mexem em estrutura precisam de engenheiro ou arquiteto responsável." |
| Diarista e limpeza | 🟠 | 18+ (trabalho doméstico é proibido para menores, Decreto 6.481/2008). Selo nível 2 recomendado. Avisar que 3 vezes ou mais por semana gera vínculo (LC 150/2015) | "Diaristas têm 18 anos ou mais. Quem trabalha 3 dias ou mais por semana na mesma casa é empregada doméstica, com direitos." |
| Aulas e reforço | 🟠 | Aula presencial para criança: antecedentes recomendados (selo opcional "Antecedentes conferidos") | "Em aulas para crianças, prefira que um adulto esteja em casa." |
| Reparos gerais | 🟢 | Entra na casa: selo nível 1 basta; dica de segurança | "Peça orçamento por escrito antes de começar." |
| Encanador, pintor, montador, marceneiro | 🟢 | Nada obrigatório. Dica: orçamento por escrito | idem |
| Serralheiro e vidraceiro | 🟢 | Guarda-corpo e vidro temperado seguem norma ABNT; sem exigência para anunciar | "Guarda-corpo e box precisam de vidro temperado ou laminado." |
| Ar-condicionado | 🟢 | PMOC (Lei 13.589/2018) só para prédio comercial, assinado por responsável técnico | — |
| Jardinagem e piscina | 🟢 | Poda de árvore em área pública no DF depende de autorização (conferir Novacap) | "Poda em área pública precisa de autorização do governo." |
| Eventos e gastronomia | 🟢 | Venda de comida: cuidados sanitários; proibido servir álcool a menores | "Bebida alcoólica não pode ser servida a menores de 18." |
| Fotografia e vídeo | 🟢 | Drone: registro na ANAC (SISANT) e voo autorizado pelo DECEA | "Fotos de crianças só com autorização dos pais." |
| Pets | 🟢 | Vacina, remédio, consulta: só veterinário com CRMV. Banho, tosa, passeio, adestramento: livre | "Vacinas e tratamentos só com veterinário registrado no CRMV." |
| Técnico de eletrônicos | 🟢 | Acesso a dados do cliente; golpe de "peça trocada" | "Faça backup e saia da sua conta antes de entregar o aparelho." |
| Mecânico e auto | 🟢 | Golpe de orçamento inflado | "Peça orçamento por escrito e as peças trocadas de volta." |
| Costura e ajustes | 🟢 | Nada | — |
| Outros serviços | 🟠 | Revisão manual sempre: é a porta de entrada de golpes e de profissões regulamentadas fora da lista | "Anúncios em 'Outros' passam por revisão antes de aparecer." |

## Regras para todas as categorias

- 18 anos ou mais para anunciar.
- O NaRota nunca cobra do cliente nem pede "taxa de cadastro": avisar isso no perfil (golpe comum usando nome de plataforma).
- Dica padrão no Chamar: "Não pague tudo adiantado. Combine por escrito."
- Nos Termos: o anunciante declara ter a habilitação exigida pela profissão e responde pelo que anuncia (reforça o papel de plataforma de anúncios).

## Palavras para bloquear ou mandar para revisão

Bloquear: vigilante, segurança armada, escolta, botox, toxina, preenchimento, harmonização, CNH sem prova, tirar pontos, limpar nome, empréstimo, agiota, remédio, receita, rifa, investimento, cripto, depósito antecipado.
Revisão manual: enfermagem, injeção, nutricionista, fisioterapia, psicólogo, terapia, laudo, ART, projeto, credenciado, garantido, 100%.

## Fontes

- [OAB, Provimento 205/2021](https://www.oab.org.br/leisnormas/legislacao/provimentos/205-2021)
- [TED OAB/SP: plataformas de conexão com advogados ferem o Código de Ética (Migalhas)](https://www.migalhas.com.br/quentes/428666/plataformas-de-conexao-entre-advogados-e-clientes-fere-codigo-de-etica)
- [OAB/RJ barra intermediação por plataformas (O Liberal, 2026)](https://www.oliberal.com/politica/oab-rj-barra-intermediacao-irregular-por-plataformas-digitais-na-contratacao-de-advogados-1.1196350)
- [Lei 14.967/2024, Estatuto da Segurança Privada](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2024/lei/L14967.htm) e [Decreto 13.012/2026](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D13012.htm)
- [Câmara: entra em vigor o Estatuto da Segurança Privada](https://www.camara.leg.br/noticias/1095496-ENTRA-EM-VIGOR-O-ESTATUTO-DA-SEGURANCA-PRIVADA,-NOVA-LEI-DE-REGULACAO-DO-SETOR)
- [TST, IRR Tema 1: certidão de antecedentes](https://tesesesumulas.com.br/tese/tst/1)
- [TJDFT: esteticista não pode aplicar botox (Conjur, 2025)](https://www.conjur.com.br/2025-jul-17/esteticista-nao-pode-aplicar-botox-e-fazer-microagulhamento-decide-tj-df//?print=1)
- [Lei 11.442/2007, transporte de cargas](https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/Lei/L11442.htm) e [ANTT, requisitos do RNTRC](https://www.gov.br/antt/pt-br/assuntos/cargas/rntrc-1/requisitos)
- [CFN: exercício ilegal da profissão](https://cfn.org.br/exercicio-ilegal-da-profissao/)
- [Instrução Detran-DF 1613/2025 (LegisWeb)](https://www.legisweb.com.br/legislacao/?id=495871)
