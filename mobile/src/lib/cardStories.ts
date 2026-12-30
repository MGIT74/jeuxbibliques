import { type Locale } from './i18n';
type Story = { title: string; virtue: string; story: string; reference: string };
type StoryCard = { id: string; name: string; description?: string | null };
const stories: Record<string, Record<Locale, Story>> = {
  "noe": {
    "fr": {
      "title": "Noé",
      "virtue": "Obéissance et confiance",
      "story": "Dieu avertit Noé du déluge et lui demande de construire une arche. Noé écoute Dieu et monte à bord avec sa famille et les animaux. Après le déluge, Dieu établit une alliance avec les êtres vivants : l’arc-en-ciel en est le signe. Son histoire nous invite à faire confiance à Dieu, même quand les autres ne comprennent pas notre choix.",
      "reference": "Genèse 6–9"
    },
    "en": {
      "title": "Noah",
      "virtue": "Obedience and trust",
      "story": "God warns Noah of the flood and asks him to build an ark. Noah obeys and goes aboard with his family and the animals. After the flood, God makes a covenant with living creatures, marked by the rainbow. His story invites us to trust God even when others do not understand our choices.",
      "reference": "Genesis 6–9"
    },
    "es": {
      "title": "Noé",
      "virtue": "Obediencia y confianza",
      "story": "Dios advierte a Noé del diluvio y le pide construir un arca. Noé obedece y entra con su familia y los animales. Después del diluvio, Dios establece una alianza con los seres vivos, cuyo signo es el arcoíris. Su historia nos invita a confiar en Dios aun cuando otros no entiendan nuestras decisiones.",
      "reference": "Génesis 6–9"
    },
    "pt": {
      "title": "Noé",
      "virtue": "Obediência e confiança",
      "story": "Deus avisa Noé sobre o dilúvio e pede que construa uma arca. Noé obedece e entra com sua família e os animais. Depois do dilúvio, Deus estabelece uma aliança com os seres vivos, cujo sinal é o arco-íris. Sua história nos convida a confiar em Deus, mesmo quando os outros não entendem nossas escolhas.",
      "reference": "Gênesis 6–9"
    },
    "de": {
      "title": "Noah",
      "virtue": "Gehorsam und Vertrauen",
      "story": "Gott warnt Noah vor der Flut und bittet ihn, eine Arche zu bauen. Noah gehorcht und geht mit seiner Familie und den Tieren an Bord. Nach der Flut schließt Gott einen Bund mit den Lebewesen; der Regenbogen ist sein Zeichen. Noahs Geschichte lädt uns ein, Gott zu vertrauen, auch wenn andere unsere Entscheidungen nicht verstehen.",
      "reference": "1. Mose 6–9"
    }
  },
  "david": {
    "fr": {
      "title": "David",
      "virtue": "Courage et foi",
      "story": "David est un jeune berger lorsque Samuel l’oint. Plus tard, le géant Goliath défie l’armée d’Israël. David refuse de se laisser dominer par la peur : il avance avec sa fronde et sa confiance en Dieu, et remporte la victoire. Il deviendra roi d’Israël. Son histoire nous rappelle que le courage vient de la foi, et pas seulement de la force.",
      "reference": "1 Samuel 16–17"
    },
    "en": {
      "title": "David",
      "virtue": "Courage and faith",
      "story": "David is a young shepherd when Samuel anoints him. Later, the giant Goliath challenges Israel’s army. David refuses to be ruled by fear: he advances with his sling and trust in God, and wins. He will become king of Israel. His story reminds us that courage comes from faith, not merely strength.",
      "reference": "1 Samuel 16–17"
    },
    "es": {
      "title": "David",
      "virtue": "Valor y fe",
      "story": "David es un joven pastor cuando Samuel lo unge. Más tarde, el gigante Goliat desafía al ejército de Israel. David no se deja dominar por el miedo: avanza con su honda y su confianza en Dios, y vence. Llegará a ser rey de Israel. Su historia recuerda que el valor nace de la fe, no solo de la fuerza.",
      "reference": "1 Samuel 16–17"
    },
    "pt": {
      "title": "Davi",
      "virtue": "Coragem e fé",
      "story": "Davi é um jovem pastor quando Samuel o unge. Mais tarde, o gigante Golias desafia o exército de Israel. Davi não se deixa dominar pelo medo: avança com sua funda e confiança em Deus, e vence. Ele se tornará rei de Israel. Sua história lembra que a coragem vem da fé, não apenas da força.",
      "reference": "1 Samuel 16–17"
    },
    "de": {
      "title": "David",
      "virtue": "Mut und Glaube",
      "story": "David ist ein junger Hirte, als Samuel ihn salbt. Später fordert der Riese Goliat Israels Heer heraus. David lässt sich nicht von Angst beherrschen: Mit seiner Schleuder und seinem Vertrauen auf Gott geht er voran und siegt. Er wird König von Israel. Seine Geschichte erinnert uns daran, dass Mut aus dem Glauben kommt, nicht allein aus Stärke.",
      "reference": "1. Samuel 16–17"
    }
  },
  "moise": {
    "fr": {
      "title": "Moïse",
      "virtue": "Confiance et obéissance",
      "story": "Dieu appelle Moïse depuis un buisson ardent pour libérer les Israélites de l’esclavage en Égypte. Moïse hésite, mais Dieu lui promet sa présence. Lorsque le peuple arrive devant la mer, Dieu ouvre un passage et les Israélites traversent à pied sec. Moïse nous apprend à répondre à l’appel de Dieu même lorsque la mission paraît impossible.",
      "reference": "Exode 3–4 ; 14"
    },
    "en": {
      "title": "Moses",
      "virtue": "Trust and obedience",
      "story": "God calls Moses from a burning bush to free the Israelites from slavery in Egypt. Moses hesitates, but God promises to be with him. When the people reach the sea, God opens a path and they cross on dry ground. Moses teaches us to answer God’s call even when the task seems impossible.",
      "reference": "Exodus 3–4; 14"
    },
    "es": {
      "title": "Moisés",
      "virtue": "Confianza y obediencia",
      "story": "Dios llama a Moisés desde una zarza ardiente para liberar a los israelitas de la esclavitud en Egipto. Moisés duda, pero Dios promete acompañarlo. Cuando el pueblo llega al mar, Dios abre un camino y todos cruzan en tierra seca. Moisés nos enseña a responder al llamado de Dios incluso si la tarea parece imposible.",
      "reference": "Éxodo 3–4; 14"
    },
    "pt": {
      "title": "Moisés",
      "virtue": "Confiança e obediência",
      "story": "Deus chama Moisés de uma sarça ardente para libertar os israelitas da escravidão no Egito. Moisés hesita, mas Deus promete estar com ele. Quando o povo chega ao mar, Deus abre um caminho e todos atravessam em terra seca. Moisés nos ensina a responder ao chamado de Deus mesmo quando a tarefa parece impossível.",
      "reference": "Êxodo 3–4; 14"
    },
    "de": {
      "title": "Mose",
      "virtue": "Vertrauen und Gehorsam",
      "story": "Gott ruft Mose aus einem brennenden Dornbusch, um die Israeliten aus der Sklaverei in Ägypten zu befreien. Mose zögert, doch Gott verspricht, bei ihm zu sein. Am Meer öffnet Gott einen Weg, und das Volk zieht trockenen Fußes hindurch. Mose lehrt uns, Gottes Ruf zu folgen, auch wenn die Aufgabe unmöglich erscheint.",
      "reference": "2. Mose 3–4; 14"
    }
  },
  "daniel": {
    "fr": {
      "title": "Daniel",
      "virtue": "Fidélité et prière",
      "story": "Daniel sert le roi avec honnêteté. Des hommes jaloux font adopter un décret interdisant de prier quiconque sauf le roi pendant trente jours. Daniel continue pourtant de prier Dieu. Jeté dans la fosse aux lions, il est protégé par Dieu, qui envoie son ange. Le lendemain, le roi le retrouve vivant. Daniel nous enseigne la fidélité à Dieu, même dans l’épreuve.",
      "reference": "Daniel 6"
    },
    "en": {
      "title": "Daniel",
      "virtue": "Faithfulness and prayer",
      "story": "Daniel serves the king honestly. Jealous men arrange a decree forbidding prayer to anyone but the king for thirty days. Daniel continues to pray to God. Thrown into the lions’ den, he is protected by God, who sends his angel. The king finds him alive the next morning. Daniel teaches faithfulness even in difficult times.",
      "reference": "Daniel 6"
    },
    "es": {
      "title": "Daniel",
      "virtue": "Fidelidad y oración",
      "story": "Daniel sirve al rey con honestidad. Unos hombres celosos consiguen un decreto que prohíbe orar a nadie salvo al rey durante treinta días. Daniel sigue orando a Dios. Al ser arrojado al foso de los leones, Dios lo protege enviando a su ángel. Al día siguiente el rey lo encuentra vivo. Daniel enseña fidelidad aun en las pruebas.",
      "reference": "Daniel 6"
    },
    "pt": {
      "title": "Daniel",
      "virtue": "Fidelidade e oração",
      "story": "Daniel serve ao rei com honestidade. Homens invejosos conseguem um decreto que proíbe orar a qualquer pessoa, exceto ao rei, por trinta dias. Daniel continua orando a Deus. Lançado na cova dos leões, é protegido por Deus, que envia seu anjo. No dia seguinte o rei o encontra vivo. Daniel ensina fidelidade mesmo nas dificuldades.",
      "reference": "Daniel 6"
    },
    "de": {
      "title": "Daniel",
      "virtue": "Treue und Gebet",
      "story": "Daniel dient dem König ehrlich. Neidische Männer erwirken einen Erlass, der dreißig Tage lang Gebete an jeden außer dem König verbietet. Daniel betet weiter zu Gott. In der Löwengrube wird er von Gott beschützt, der seinen Engel sendet. Am nächsten Morgen findet der König ihn lebend. Daniel lehrt uns Treue auch in schweren Zeiten.",
      "reference": "Daniel 6"
    }
  },
  "esther": {
    "fr": {
      "title": "Esther",
      "virtue": "Courage et sagesse",
      "story": "Esther devient reine de Perse. Lorsqu’un projet menace son peuple, son cousin Mardochée lui demande d’intervenir. Après avoir demandé un jeûne de trois jours, Esther se présente devant le roi malgré le danger. Elle révèle la menace et plaide pour son peuple. Son courage contribue à sauver les Juifs et nous rappelle l’importance de défendre les autres.",
      "reference": "Esther 4–8"
    },
    "en": {
      "title": "Esther",
      "virtue": "Courage and wisdom",
      "story": "Esther becomes queen of Persia. When a plot threatens her people, her cousin Mordecai asks her to intervene. After asking for a three-day fast, Esther approaches the king despite the danger. She reveals the threat and pleads for her people. Her courage helps save the Jews and reminds us to stand up for others.",
      "reference": "Esther 4–8"
    },
    "es": {
      "title": "Ester",
      "virtue": "Valor y sabiduría",
      "story": "Ester se convierte en reina de Persia. Cuando un plan amenaza a su pueblo, su primo Mardoqueo le pide intervenir. Tras pedir un ayuno de tres días, Ester se presenta ante el rey pese al peligro. Revela la amenaza y ruega por su pueblo. Su valor contribuye a salvar a los judíos y nos recuerda defender a los demás.",
      "reference": "Ester 4–8"
    },
    "pt": {
      "title": "Ester",
      "virtue": "Coragem e sabedoria",
      "story": "Ester se torna rainha da Pérsia. Quando um plano ameaça seu povo, seu primo Mardoqueu pede que intervenha. Depois de pedir um jejum de três dias, Ester se apresenta ao rei apesar do perigo. Revela a ameaça e suplica por seu povo. Sua coragem ajuda a salvar os judeus e nos lembra de defender os outros.",
      "reference": "Ester 4–8"
    },
    "de": {
      "title": "Ester",
      "virtue": "Mut und Weisheit",
      "story": "Ester wird Königin von Persien. Als ein Plan ihr Volk bedroht, bittet ihr Cousin Mordechai sie einzugreifen. Nach einem dreitägigen Fasten tritt Ester trotz der Gefahr vor den König. Sie offenbart die Bedrohung und bittet für ihr Volk. Ihr Mut trägt zur Rettung der Juden bei und erinnert uns daran, für andere einzustehen.",
      "reference": "Ester 4–8"
    }
  },
  "joseph": {
    "fr": {
      "title": "Joseph",
      "virtue": "Pardon et espérance",
      "story": "Joseph est vendu par ses frères et emmené en Égypte. Malgré les injustices, il reste fidèle à Dieu. Il interprète les rêves du pharaon et organise les réserves de nourriture avant la famine. Lorsque ses frères viennent chercher de l’aide, Joseph leur révèle son identité et leur pardonne. Son histoire nous montre que le pardon et l’espérance sont plus forts que la rancune.",
      "reference": "Genèse 37 ; 41–45 ; 50"
    },
    "en": {
      "title": "Joseph",
      "virtue": "Forgiveness and hope",
      "story": "Joseph is sold by his brothers and taken to Egypt. Despite injustice, he remains faithful to God. He interprets Pharaoh’s dreams and organizes food supplies before the famine. When his brothers come for help, Joseph reveals his identity and forgives them. His story shows that forgiveness and hope are stronger than resentment.",
      "reference": "Genesis 37; 41–45; 50"
    },
    "es": {
      "title": "José",
      "virtue": "Perdón y esperanza",
      "story": "José es vendido por sus hermanos y llevado a Egipto. A pesar de las injusticias, permanece fiel a Dios. Interpreta los sueños del faraón y organiza reservas de alimentos antes de la hambruna. Cuando sus hermanos llegan en busca de ayuda, José revela su identidad y los perdona. Su historia muestra que el perdón y la esperanza superan el resentimiento.",
      "reference": "Génesis 37; 41–45; 50"
    },
    "pt": {
      "title": "José",
      "virtue": "Perdão e esperança",
      "story": "José é vendido pelos irmãos e levado ao Egito. Apesar das injustiças, permanece fiel a Deus. Interpreta os sonhos do faraó e organiza reservas de alimentos antes da fome. Quando seus irmãos chegam em busca de ajuda, José revela sua identidade e os perdoa. Sua história mostra que o perdão e a esperança são mais fortes que o rancor.",
      "reference": "Gênesis 37; 41–45; 50"
    },
    "de": {
      "title": "Josef",
      "virtue": "Vergebung und Hoffnung",
      "story": "Josef wird von seinen Brüdern verkauft und nach Ägypten gebracht. Trotz Ungerechtigkeit bleibt er Gott treu. Er deutet die Träume des Pharaos und legt vor der Hungersnot Vorräte an. Als seine Brüder um Hilfe bitten, offenbart Josef seine Identität und vergibt ihnen. Seine Geschichte zeigt, dass Vergebung und Hoffnung stärker sind als Groll.",
      "reference": "1. Mose 37; 41–45; 50"
    }
  },
  "ruth": {
    "fr": {
      "title": "Ruth",
      "virtue": "Loyauté et bonté",
      "story": "Après la mort de leurs maris, Ruth accompagne sa belle-mère Naomi à Bethléhem au lieu de retourner dans sa famille. Elle glane des épis pour les nourrir. Boaz remarque sa fidélité et lui témoigne de la bonté. Ruth épouse Boaz et devient l’arrière-grand-mère de David. Son histoire nous apprend à aimer et à soutenir ceux qui nous entourent.",
      "reference": "Ruth 1–4"
    },
    "en": {
      "title": "Ruth",
      "virtue": "Loyalty and kindness",
      "story": "After their husbands die, Ruth accompanies her mother-in-law Naomi to Bethlehem instead of returning to her own family. She gathers grain to feed them. Boaz notices her loyalty and shows her kindness. Ruth marries Boaz and becomes David’s great-grandmother. Her story teaches us to love and support those around us.",
      "reference": "Ruth 1–4"
    },
    "es": {
      "title": "Rut",
      "virtue": "Lealtad y bondad",
      "story": "Tras la muerte de sus esposos, Rut acompaña a su suegra Noemí a Belén en vez de volver con su familia. Recoge espigas para alimentarlas. Booz observa su lealtad y le muestra bondad. Rut se casa con Booz y se convierte en bisabuela de David. Su historia nos enseña a amar y apoyar a quienes nos rodean.",
      "reference": "Rut 1–4"
    },
    "pt": {
      "title": "Rute",
      "virtue": "Lealdade e bondade",
      "story": "Após a morte de seus maridos, Rute acompanha sua sogra Noemi até Belém em vez de voltar para sua família. Ela recolhe espigas para alimentá-las. Boaz percebe sua lealdade e demonstra bondade. Rute casa-se com Boaz e se torna bisavó de Davi. Sua história ensina a amar e apoiar quem está ao nosso redor.",
      "reference": "Rute 1–4"
    },
    "de": {
      "title": "Rut",
      "virtue": "Treue und Güte",
      "story": "Nach dem Tod ihrer Männer begleitet Rut ihre Schwiegermutter Noomi nach Bethlehem, statt zu ihrer Familie zurückzukehren. Sie sammelt Ähren, um beide zu ernähren. Boas bemerkt ihre Treue und begegnet ihr mit Güte. Rut heiratet Boas und wird Davids Urgroßmutter. Ihre Geschichte lehrt uns, andere zu lieben und zu unterstützen.",
      "reference": "Rut 1–4"
    }
  },
  "josue": {
    "fr": {
      "title": "Josué",
      "virtue": "Courage et confiance",
      "story": "Après la mort de Moïse, Dieu confie à Josué la conduite des Israélites. Josué encourage le peuple à traverser le Jourdain. À Jéricho, il suit les instructions de Dieu : le peuple fait le tour de la ville et ses murailles s’écroulent. Son histoire nous invite à avancer avec courage, dans la confiance en Dieu.",
      "reference": "Josué 1 ; 3 ; 6"
    },
    "en": {
      "title": "Joshua",
      "virtue": "Courage and trust",
      "story": "After Moses dies, God entrusts Joshua with leading the Israelites. Joshua encourages the people to cross the Jordan. At Jericho, he follows God’s instructions: the people march around the city and its walls fall. His story invites us to go forward courageously, trusting God.",
      "reference": "Joshua 1; 3; 6"
    },
    "es": {
      "title": "Josué",
      "virtue": "Valor y confianza",
      "story": "Tras la muerte de Moisés, Dios confía a Josué la conducción de los israelitas. Josué anima al pueblo a cruzar el Jordán. En Jericó sigue las instrucciones de Dios: el pueblo rodea la ciudad y sus murallas caen. Su historia nos invita a avanzar con valor y confianza en Dios.",
      "reference": "Josué 1; 3; 6"
    },
    "pt": {
      "title": "Josué",
      "virtue": "Coragem e confiança",
      "story": "Após a morte de Moisés, Deus confia a Josué a liderança dos israelitas. Josué encoraja o povo a atravessar o Jordão. Em Jericó, segue as instruções de Deus: o povo marcha ao redor da cidade e suas muralhas caem. Sua história nos convida a avançar com coragem e confiança em Deus.",
      "reference": "Josué 1; 3; 6"
    },
    "de": {
      "title": "Josua",
      "virtue": "Mut und Vertrauen",
      "story": "Nach Moses Tod vertraut Gott Josua die Führung der Israeliten an. Josua ermutigt das Volk, den Jordan zu überqueren. In Jericho folgt er Gottes Anweisungen: Das Volk zieht um die Stadt und ihre Mauern fallen. Seine Geschichte lädt uns ein, mutig und im Vertrauen auf Gott voranzugehen.",
      "reference": "Josua 1; 3; 6"
    }
  }
};
const ids: Record<string, string> = {
  '60148bdf-f05a-43da-8e61-a5c342175b01':'moise',
  '60148bdf-f05a-43da-8e61-a5c342175b02':'daniel',
  '60148bdf-f05a-43da-8e61-a5c342175b03':'esther',
  '60148bdf-f05a-43da-8e61-a5c342175b04':'joseph',
  '60148bdf-f05a-43da-8e61-a5c342175b05':'ruth',
  '60148bdf-f05a-43da-8e61-a5c342175b06':'josue',
};
const labels = {
  fr: { info: 'Lire l’histoire biblique', reference: 'Dans la Bible', virtue: 'Ce que nous apprenons', close: 'Fermer', empty: 'L’histoire de cette carte sera bientôt disponible.' },
  en: { info: 'Read the Bible story', reference: 'In the Bible', virtue: 'What we learn', close: 'Close', empty: 'This card’s story will be available soon.' },
  es: { info: 'Leer la historia bíblica', reference: 'En la Biblia', virtue: 'Lo que aprendemos', close: 'Cerrar', empty: 'La historia de esta carta estará disponible pronto.' },
  pt: { info: 'Ler a história bíblica', reference: 'Na Bíblia', virtue: 'O que aprendemos', close: 'Fechar', empty: 'A história desta carta estará disponível em breve.' },
  de: { info: 'Biblische Geschichte lesen', reference: 'In der Bibel', virtue: 'Was wir lernen', close: 'Schließen', empty: 'Die Geschichte dieser Karte ist bald verfügbar.' },
};
export function getCardStoryLabels(locale: Locale) { return labels[locale] || labels.fr; }
export function getCardStory(card: StoryCard, locale: Locale): Story {
  const name = card.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').trim();
  const key = ids[card.id] || (name === 'noe' || name.endsWith('arche de noe') ? 'noe' : name);
  return stories[key]?.[locale] || { title: card.name, virtue: '', reference: '', story: card.description?.trim() || getCardStoryLabels(locale).empty };
}
