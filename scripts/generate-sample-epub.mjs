import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const SAMPLE_BOOK_ID = 'sample-a-casa-das-mares';
const SAMPLE_BOOK_FILE_NAME = 'a-casa-das-mares.epub';
const BOOK_TITLE = 'A Casa das Marés';
const BOOK_AUTHOR = 'Clara Vasconcelos';
const BOOK_UID = 'urn:uuid:7c7a0c1b-3a95-4c6e-9b7a-1b4c8d9e2f01';

const chapters = [
  {
    id: 'ch1',
    file: 'chapter-1.xhtml',
    number: 1,
    title: 'O cais antigo',
    paragraphs: [
      'A vila acordava antes dos barcos. Da varanda de telhas gastas, via-se apenas a linha cinzenta onde o rio encontrava o oceano, desenhando uma curva quieta que mudava de tom a cada quarto de hora.',
      'Joaquim ajeitou o casaco de lã e desceu os degraus de pedra contando cada passo, como fazia desde menino quando o nevoeiro cobria o quintal e apagava o limite entre o jardim e a areia.',
      'No cais de madeira úmida, as cordas de cânhamo rangeavam contra os postes escuros. Um único lampião permanecia aceso perto da balança de peixe, lançando um círculo âmbar sobre as tábuas salpicadas de sal.',
      'Ele sentou-se no banco virado para a barra e abriu o caderno de bolso. Não anotava números nem datas de maré alta: apenas o horário exato em que o vento virava do norte para o leste, anunciando céu limpo antes do meio-dia.',
      'Aos poucos, as portas verdes das casas ao longo da rua começaram a ranger. O cheiro de café recém-coado se misturava ao sal do mar, lembrando a todos que o outono chegara mais cedo naquele ano.',
    ],
  },
  {
    id: 'ch2',
    file: 'chapter-2.xhtml',
    number: 2,
    title: 'Cartas sem selo',
    paragraphs: [
      'As cartas guardadas na gaveta de cedro ainda tinham cheiro de chuva. Nenhuma delas trazia carimbo do correio, apenas datas escritas a lápis no canto superior direito, com a letra inclinada de quem escreve apoiado na beirada da mesa.',
      'Maria Helena leu os três primeiros parágrafos em pé, junto à janela, antes de perceber que a chaleira já havia esfriado sobre o fogão. Na folha amarelada, o remetente descrevia a mesma estrada de cascalho que descia até o porto.',
      'Havia um cuidado singular em cada frase. Nada parecia apressado: os nomes das árvores, a altura das ondas em setembro, a cor exata da porta da antiga farmácia antes da reforma.',
      'Ao dobrar o papel de volta ao envelope, notou um pequeno mapa traçado no verso. Eram quatro ruas curtas, um arco de pedra e um ponto marcado com duas linhas cruzadas ao lado da palavra farol.',
      'Ela guardou o envelope no bolso do avental e saiu para o pátio. O céu estava alto e limpo, mas uma fina bruma ainda repousava sobre a ponta rochosa onde a torre branca resistia ao tempo.',
    ],
  },
  {
    id: 'ch3',
    file: 'chapter-3.xhtml',
    number: 3,
    title: 'Neblina no canal',
    paragraphs: [
      'Durante três dias seguidos, nenhuma embarcação cruzou a barra. Os sinos da igreja tocavam mais baixo, abafados pela umidade espessa que se estendia do rio até a linha invisível do horizonte.',
      'Na oficina do porto, os carpinteiros aproveitavam a pausa forçada para calafetar os cascos de peroba com estopa e breu quente. O ritmo regular dos martelos servia de relógio para toda a vizinhança.',
      'Do lado de dentro do armazém, as redes azuis descansavam penduradas nas vigas de madeira, pingando devagar sobre o chão de cimento. Era o tipo de silêncio que convidava às conversas longas em voz baixa.',
      'Um dos homens mais antigos aproximou-se da porta e respirou fundo. Segundo ele, a neblina demorava a sair apenas quando o mar guardava notícias importantes para a estação seguinte.',
      'Quando a tarde caiu, uma faixa fina de luz dourada cortou o cinza ao poente. Os pássaros voltavam em fila rente à água, e todos souberam que a travessia seria retomada na alvorada.',
    ],
  },
  {
    id: 'ch4',
    file: 'chapter-4.xhtml',
    number: 4,
    title: 'As águas de março',
    paragraphs: [
      'O cheiro de sal e madeira úmida entrava pela janela entreaberta antes mesmo que o sol tocasse o cais. Maria Helena apoiou os cotovelos no parapeito gasto e observou a maré recuar devagar, deixando à mostra as pedras escuras onde os pescadores amarravam os botes na noite anterior.',
      'Na mesa da cozinha, o caderno de capa azul permanecia aberto na mesma página desde outubro. Ela nunca tivera coragem de virar a folha, como se o simples gesto pudesse encerrar uma conversa interrompida no meio da tarde.',
      'Lá fora, um sino distante bateu sete vezes. O vento mudou de direção, trazendo o som abafado das ondas que quebravam no molhe de granito. Era hora de descer até a vila e buscar o pão ainda morno.',
      'No caminho, cumprimentou duas vizinhas que varriam a areia fina acumulada na soleira. Cada porta guardava um ritmo próprio, uma história repetida com variações mínimas a cada estação chuvosa.',
      'Quando retornou para casa, o sol já desenhava quadrados claros no ladrilho hidráulico. Ela finalmente respirou fundo, pegou a caneta e completou a frase que ficara pendente havia tantos meses.',
    ],
  },
  {
    id: 'ch5',
    file: 'chapter-5.xhtml',
    number: 5,
    title: 'O farol apagado',
    paragraphs: [
      'A lanterna no alto da ponta rochosa não girava desde o verão de noventa e dois, mas os moradores continuavam usando a torre branca como referência para medir a distância até a praia.',
      'Quando o vento sul soprava forte, a porta de ferro rangia como se alguém tentasse abri-la pelo lado de dentro. As crianças apostavam quem conseguia subir até a metade da trilha sem olhar para trás.',
      'No último sábado do mês, Maria Helena percorreu o caminho inteiro carregando o envelope sem selo. A cada curva, o vento se tornava mais nítido e o desenho das ondas se abria em leque sob o penhasco.',
      'Ao lado da base de pedra, encontrou exatamente o arco mencionado no verso da carta. Dentro do nicho protegido da chuva, repousava uma caixa de estanho pintada de azul desbotado.',
      'Ela não teve pressa em abri-la. Sentou-se diante do oceano largo, sentiu o calor manso do sol de fim de tarde e compreendeu que algumas respostas só chegam quando aprendemos a escutar a maré.',
    ],
  },
];

function escapeXml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildChapterXhtml(chapter) {
  const bodyParagraphs = chapter.paragraphs
    .map((text) => `    <p>${escapeXml(text)}</p>`)
    .join('\n');

  return `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="pt-BR" lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>${escapeXml(chapter.title)}</title>
    <link rel="stylesheet" type="text/css" href="styles.css" />
  </head>
  <body>
    <header class="chapter-header">
      <p class="chapter-eyebrow">Capítulo ${chapter.number}</p>
      <h1>${escapeXml(chapter.title)}</h1>
    </header>
${bodyParagraphs}
  </body>
</html>
`;
}

const stylesCss = `body {
  margin: 0;
  padding: 0;
  line-height: 1.65;
}
.chapter-header {
  margin-bottom: 1.25em;
  padding-bottom: 0.75em;
  border-bottom: 1px solid rgba(138, 114, 107, 0.35);
}
.chapter-eyebrow {
  font-size: 0.75em;
  letter-spacing: 0.04em;
  margin: 0 0 0.25em 0;
  color: #953414;
}
h1 {
  font-size: 1.45em;
  line-height: 1.25;
  margin: 0;
  font-weight: 600;
}
p {
  margin: 0 0 1em 0;
  text-align: left;
}
`;

const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
`;

const manifestItems = chapters
  .map(
    (ch) =>
      `    <item id="${ch.id}" href="${ch.file}" media-type="application/xhtml+xml"/>`,
  )
  .join('\n');

const spineItems = chapters.map((ch) => `    <itemref idref="${ch.id}"/>`).join('\n');

const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="BookId" xml:lang="pt-BR">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="BookId">${BOOK_UID}</dc:identifier>
    <dc:title>${escapeXml(BOOK_TITLE)}</dc:title>
    <dc:creator>${escapeXml(BOOK_AUTHOR)}</dc:creator>
    <dc:language>pt-BR</dc:language>
    <meta property="dcterms:modified">2026-12-25T00:00:00Z</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="css" href="styles.css" media-type="text/css"/>
${manifestItems}
  </manifest>
  <spine toc="ncx">
${spineItems}
  </spine>
</package>
`;

const navLinks = chapters
  .map(
    (ch) =>
      `        <li><a href="${ch.file}">${ch.number}. ${escapeXml(ch.title)}</a></li>`,
  )
  .join('\n');

const navXhtml = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="pt-BR" lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <title>Sumário</title>
  </head>
  <body>
    <nav epub:type="toc" id="toc">
      <h1>Sumário</h1>
      <ol>
${navLinks}
      </ol>
    </nav>
  </body>
</html>
`;

const ncxPoints = chapters
  .map(
    (ch) => `    <navPoint id="navPoint-${ch.number}" playOrder="${ch.number}">
      <navLabel><text>${ch.number}. ${escapeXml(ch.title)}</text></navLabel>
      <content src="${ch.file}"/>
    </navPoint>`,
  )
  .join('\n');

const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${BOOK_UID}"/>
  </head>
  <docTitle><text>${escapeXml(BOOK_TITLE)}</text></docTitle>
  <navMap>
${ncxPoints}
  </navMap>
</ncx>
`;

async function generate() {
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', containerXml);
  zip.file('OEBPS/content.opf', contentOpf);
  zip.file('OEBPS/nav.xhtml', navXhtml);
  zip.file('OEBPS/toc.ncx', tocNcx);
  zip.file('OEBPS/styles.css', stylesCss);

  for (const ch of chapters) {
    zip.file(`OEBPS/${ch.file}`, buildChapterXhtml(ch));
  }

  const base64 = await zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });
  const outPath = resolve(rootDir, 'src/infrastructure/epub/sample-book-data.ts');
  mkdirSync(dirname(outPath), { recursive: true });

  const tsContent = `// Auto-generated by scripts/generate-sample-epub.mjs. Do not edit manually.
export const SAMPLE_BOOK_ID = ${JSON.stringify(SAMPLE_BOOK_ID)};
export const SAMPLE_BOOK_FILE_NAME = ${JSON.stringify(SAMPLE_BOOK_FILE_NAME)};
export const SAMPLE_EPUB_BASE64 = ${JSON.stringify(base64)};
`;

  writeFileSync(outPath, tsContent, 'utf8');
  console.log(`Generated ${outPath} (base64 length: ${base64.length})`);
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
