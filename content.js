/* ============================================================
   LE CONTENU DU JEU — tout ce qui se lit et se modifie facilement.
   Ajoute des lignes dans les listes, garde les guillemets et les virgules.
   ============================================================ */
/* g = "f" pour une fille, "m" pour un garçon : le tirage au sort respecte ce choix */
const PERSONAS = [
  { id: "reine", g: "f", name: "Reine des Neiges", tag: "Glaciale, au sens propre", art: 1 },
  { id: "lutin", g: "m", name: "Lutin Infernal", tag: "Ancien stagiaire du Père Noël", art: 1 },
  { id: "bonhomme", g: "m", name: "Bonhomme de Neige Fou", tag: "Fond au soleil, jamais en rancune", art: 1 },
  { id: "renne", g: "m", name: "Renne Possédé", tag: "A mangé les sept autres", art: 1 },
  { id: "sapin", g: "m", name: "Sapin Démoniaque", tag: "Perd ses aiguilles, pas ses nerfs", art: 1 },
  { id: "mere", g: "f", name: "Mère Noël Sanguinaire", tag: "Ce n'est pas de la confiture", art: 1 },
  { id: "veuve", g: "f", name: "La Veuve des Douze Cloches", tag: "Douze maris, douze cloches", art: 1 },
];

/* ordre du menu · icon = image i1 à i8 · rounds = nombre de tours */
const GAMES = [
  { id: "faux", icon: "i1", name: "Le Faussaire", time: "8 min", rounds: 3,
    rules: ["La TV affiche une histoire vraie, avec un trou.", "Invente une fausse réponse crédible sur ton téléphone.", "Retrouve ensuite la vraie parmi les mensonges."],
    score: "Vraie réponse trouvée : 2 points. Chaque joueur piégé par ton mensonge : 1 point." },
  { id: "dessin", icon: "i2", name: "Dessin maudit", time: "7 min", rounds: 1, draw: 90,
    rules: ["Chacun reçoit un sujet absurde, rien que pour lui.", "Dessine-le au doigt, sans écrire de mots.", "Les dessins passent à la TV : retrouve le vrai sujet."],
    score: "Sujet trouvé : 2 points, et 1 de plus pour le premier. L'artiste gagne 1 point par joueur qui trouve, 3 au maximum." },
  { id: "qui", icon: "i3", name: "Qui de nous… ?", time: "4 min", rounds: 6,
    rules: ["La TV pose une question, comme « Qui s'endormira en premier ce soir ? »", "Sur ton téléphone, vote en secret pour l'un des joueurs autour de la table.", "Celui qui reçoit le plus de voix est désigné. Tu marques si tu avais voté pour lui."],
    score: "Il n'y a pas de bonne réponse : devine ce que les autres vont voter. Voter comme la majorité : 2 points." },
  { id: "impo", icon: "i4", name: "L'Imposteur du réveillon", time: "8 min", rounds: 2,
    rules: ["Tout le monde reçoit le même mot secret, sauf l'imposteur.", "Chacun donne un indice d'un seul mot, à voix haute, sur deux tours.", "Puis on vote pour démasquer l'intrus."],
    score: "Imposteur démasqué : 2 points pour ceux qui ont voté juste. Imposteur qui s'échappe : 4 points pour lui. S'il est pris mais devine le mot : 2 points." },
  { id: "zoom", icon: "i5", name: "Zoom maudit", time: "8 min", rounds: 8,
    rules: ["Un objet du quotidien apparaît, tellement zoomé qu'il est méconnaissable.", "L'image se dévoile peu à peu.", "Buzze dès que tu l'as reconnu, puis dis ce que c'est à voix haute."],
    score: "De 5 points au tout début à 2 points à la fin. Mauvaise réponse : tu es bloqué jusqu'à l'image suivante." },
  { id: "bon", icon: "i6", name: "Le Bon Chiffre", time: "7 min", rounds: 8,
    rules: ["La TV pose une question dont la réponse est un nombre.", "Tape ton estimation.", "Personne ne connaît la réponse : il suffit d'être le plus proche."],
    score: "Les trois plus proches : 3, 2 et 1 points. Réponse exacte : 2 points de plus." },
  { id: "vf", icon: "i9", name: "Vrai ou faux", time: "5 min", rounds: 10, secs: 30,
    rules: ["Une affirmation étrange apparaît à la TV.", "Tu as 30 secondes au plus pour choisir : vrai ou faux.", "Enchaîne les bonnes réponses, les séries rapportent plus."],
    score: "Bonne réponse : 1 point. À partir de la troisième d'affilée : 2 points à chaque fois." },
  { id: "blind", icon: "i11", name: "Blind test maudit", time: "3 min par joueur", rounds: 5,
    rules: ["Chacun son tour, un joueur choisit un style, une décennie, ou les deux.", "Il joue seul : la TV lui passe 5 extraits de 30 secondes.", "Il buzze, puis donne le chanteur. Pour un film, une série ou un animé, il donne son nom. Les autres se taisent !"],
    score: "Décennie sans style : 3 points par bonne réponse. Style sans décennie : 2 points. Décennie et style : 1 point. Un seul essai par morceau." },
  { id: "coul", icon: "i10", name: "Les Couleurs maudites", time: "5 min", rounds: 2, start: 3, max: 14,
    rules: ["La TV allume une suite de couleurs. Ne note rien.", "Retape la même suite, dans l'ordre, sur ton téléphone.", "À chaque tour, une couleur s'ajoute. Une seule erreur et tu es éliminé."],
    score: "Chaque suite réussie : 1 point. Dernier survivant : 3 points de plus. Tout le monde revient pour la deuxième manche." },
  { id: "pile", icon: "i12", name: "Pile à l'heure", time: "3 min", rounds: 5,
    rules: ["La TV annonce un temps à viser, par exemple 8 secondes.", "Après 3, 2, 1, le chrono démarre sur ton téléphone. Il se cache au bout de 2 secondes.", "Compte dans ta tête et appuie sur STOP pile au bon moment."],
    score: "Les trois plus proches : 3, 2 et 1 points. À moins d'un dixième de seconde : 2 points de plus." },
  { id: "mime", icon: "i7", name: "Mime express", time: "10 min", rounds: 1, act: 60,
    rules: ["Chacun son tour devant la TV.", "Le mot apparaît sur ton téléphone : mime-le, sans un son.", "Les autres crient leurs réponses. Enchaîne le plus de mots possible en 60 secondes."],
    score: "Celui qui trouve : 2 points. Celui qui mime : 1 point par mot trouvé." },
  { id: "bombe", icon: "i8", name: "La Bûche piégée", time: "5 min", rounds: 5,
    rules: ["Une bûche explosive passe de téléphone en téléphone.", "Si tu l'as, réponds au thème à voix haute, puis refile-la.", "Interdit de répéter une réponse. Personne ne sait quand ça explose."],
    score: "Explosion dans tes mains : 2 points de moins. Tous les autres : 1 point." },
];

/* ---------- LE KRAMPUS : défis éclair entre les épreuves ----------
   lancés par le maître du jeu quand il veut · aucun effet sur le score : ils ont leur propre mini classement · win = points du 1er, du 2e et du 3e */
const KRAMPUS = { win: [3, 2, 1] };
const ATTACKS = [
  { id: "reflexe", name: "Le Réflexe", rule: "Ton téléphone est rouge. Dès qu'il devient vert, tape ! Trop tôt, et tu es perdu.", secs: 6 },
  { id: "martele", name: "Le Martelage", rule: "Tape le plus de fois possible sur ton téléphone en 8 secondes.", secs: 8 },
  { id: "intrus", name: "L'Intrus", rule: "Une image est différente des autres sur ton téléphone. Touche-la vite. Chaque erreur coûte 2 secondes.", secs: 20,
    pairs: [["🎅", "🤶"], ["🎄", "🌲"], ["🦌", "🐂"], ["🎃", "🍊"], ["🧟‍♂️", "🧟‍♀️"], ["🌕", "🌝"], ["⛄", "☃️"], ["🔔", "🛎️"], ["🐺", "🦊"], ["💀", "👻"]] },
  { id: "compte", name: "La Hotte", rule: "Compte les cadeaux volés qui passent à la TV. Ils disparaissent au bout de 5 secondes.", secs: 22 },
  { id: "chrono", name: "Les Dix Secondes", rule: "Appuie sur Départ, compte dans ta tête, puis arrête-toi à exactement 10 secondes.", secs: 24 },
  { id: "pet", name: "Qui a pété ?", rule: "Ça sent bizarre ici. Vote pour le coupable. Ceux qui accusent comme la majorité gagnent.", secs: 20 },
  { id: "dinde", name: "La Dinde en fuite", rule: "Une dinde s'échappe sur ton téléphone. Attrape-la 10 fois, le plus vite possible.", secs: 25 },
  { id: "dort", name: "Chut, il dort", rule: "Garde le doigt appuyé pour voler ses cadeaux. Dès que le Krampus ouvre un œil, lâche tout !", secs: 24 },
  { id: "dit", name: "Krampus a dit", rule: "Tape seulement si c'est le Krampus qui le dit. Si c'est quelqu'un d'autre, ne touche à rien !", secs: 17 },
  { id: "ordre", name: "Les Ordres idiots", rule: "Posez vos téléphones et regardez la TV. Le Krampus donne un ordre, et les plus rapides à obéir gagnent.", secs: 0 },
];

/* Les Ordres idiots : les plus rapides gagnent, c'est le maître du jeu qui juge */
const ORDERS = ["Fais des bois de renne avec tes mains", "Touche quelque chose de rouge", "Imite une dinde, avec le bruit", "Tire la langue comme le Krampus", "Tiens-toi debout sur un pied", "Fais un cœur avec ton voisin",
  "Crie « Joyeux Noël »", "Mets une serviette sur ta tête", "Imite un bébé qui pleure", "Touche le sol avec une main", "Fais semblant de dormir", "Applaudis au-dessus de ta tête", "Fais la pire grimace possible", "Montre quelqu'un du doigt en criant « C'est lui ! »",
  "Fais le fantôme, avec le bruit", "Tope dans la main de deux personnes"];

const CONTENT = {
  // Le Faussaire : q = phrase avec ____ · a = la vérité · f = mensonges de secours (utilisés si peu de réponses)
  faux: [
    { q: "Au Japon, le repas de Noël traditionnel de millions de familles, c'est ____.", a: "du poulet frit KFC", f: ["des sushis en forme de sapin", "une soupe de méduse"] },
    { q: "En Catalogne, les enfants obtiennent leurs cadeaux d'une bûche souriante en lui donnant ____.", a: "des coups de bâton", f: ["du vin chaud", "un prénom"] },
    { q: "À Caracas, au Venezuela, on se rend à la messe de l'aube avant Noël ____.", a: "en patins à roulettes", f: ["à dos d'âne", "en pyjama"] },
    { q: "En Norvège, le soir de Noël, la tradition veut qu'on cache ____ pour éviter que les sorcières les volent.", a: "les balais", f: ["les chaussures", "les miroirs"] },
    { q: "En Ukraine, on décore traditionnellement le sapin avec de fausses ____.", a: "toiles d'araignée", f: ["dents de loup", "moustaches"] },
    { q: "En Islande, un chat géant dévore ceux qui, à Noël, n'ont pas reçu ____.", a: "de vêtements neufs", f: ["de poisson séché", "de bisou de leur grand-mère"] },
    { q: "À Gävle, en Suède, une chèvre géante en paille est installée chaque année, et elle finit très souvent ____.", a: "incendiée", f: ["élue maire", "mangée par des rennes"] },
    { q: "À Oaxaca, au Mexique, un concours célèbre avant Noël consiste à sculpter des ____.", a: "radis", f: ["savons", "fromages"] },
    { q: "Au pays de Galles, à la période de Noël, un groupe chante de porte en porte en promenant ____.", a: "un crâne de cheval", f: ["une oie déguisée", "un cercueil rempli de bonbons"] },
    { q: "Dans les crèches catalanes, on cache toujours un petit personnage en train de ____.", a: "faire caca", f: ["voler un mouton", "ronfler"] },
    { q: "En décembre 1965, deux astronautes ont joué « Jingle Bells » dans l'espace avec des clochettes et ____.", a: "un harmonica", f: ["un tube de dentifrice", "un kazoo en métal"] },
    { q: "En Islande, l'un des treize lutins de Noël est connu pour venir la nuit lécher ____.", a: "les cuillères", f: ["les fenêtres", "les orteils des dormeurs"] },
    { q: "Aux États-Unis, certaines familles cachent dans le sapin une décoration en forme de ____ : le premier qui la trouve gagne un cadeau.", a: "cornichon", f: ["dentier", "homard"] },
    { q: "Au Groenland, un plat de fête consiste à faire fermenter des petits oiseaux pendant des mois dans ____.", a: "une peau de phoque", f: ["une botte en cuir", "un tonneau de bière"] },
    { q: "En Finlande, le soir de Noël, avant le repas, toute la famille va ____.", a: "au sauna", f: ["compter les rennes", "se rouler dans la suie"] },
  ],

  // Dessin maudit : sujets (les mauvais choix sont tirés de la même liste)
  dessin: [
    "Un sapin qui mange un enfant", "Le Père Noël coincé dans des toilettes", "Une dinde qui se venge du cuisinier", "Un lutin en prison", "Un bonhomme de neige à la plage",
    "Un renne chez le dentiste", "Mamie qui se bat avec un ours", "Une bûche zombie", "Un cadeau qui vomit", "Un vampire allergique à l'ail du gigot",
    "Un pingouin serveur", "Un fantôme qui fait du ski", "Une guirlande qui étrangle papy", "Un chat qui conduit le traîneau", "Un escargot au réveillon des escargots",
    "Le Père Noël à la muscu", "Un squelette qui déballe un pull", "Une huître amoureuse", "Un loup-garou déguisé en mouton de la crèche", "Un sapin chez le coiffeur",
    "Un homard qui commande un humain", "Une sorcière en panne de balai", "Un renne qui a bu trop de champagne", "Une dinde en parachute", "Un monstre sous la table du réveillon",
    "Un bonhomme en pain d'épices sans tête", "Papy qui ronfle dans la crèche", "Un crocodile en pantoufles", "Un yéti qui a froid", "Une chaussette qui mord",
    "Un lutin qui fait grève", "Le Père Noël arrêté par la police",
  ],

  // Qui de nous… ?
  qui: [
    "Qui serait capable de brûler une salade ?", "Qui mourrait en premier dans un film d'horreur ?", "Qui oublierait un cadeau, puis improviserait ?", "Qui survivrait le plus longtemps à une invasion de zombies ?",
    "Qui s'endormira en premier ce soir ?", "Qui pourrait parler deux heures à une plante ?", "Qui a déjà recyclé un cadeau en espérant que personne ne le voie ?", "Qui finirait par devenir ami avec le monstre ?",
    "Qui mangerait la part de bûche du Père Noël ?", "Qui dirait « on se sépare, on ira plus vite » dans une maison hantée ?", "Qui pleure devant les téléfilms de Noël ?", "Qui triche sûrement aux jeux de société ?",
    "Qui serait le pire Père Noël de centre commercial ?", "Qui se perdrait avec un GPS ?", "Qui ferait la meilleure sorcière ?", "Qui négocierait avec un démon, et gagnerait ?",
    "Qui répond « j'arrive » en étant encore sous la douche ?", "Qui chanterait en premier au karaoké ?", "Qui a la valise la plus lourde pour un week-end ?", "Qui ouvrirait la porte marquée « Ne pas ouvrir » ?",
    "Qui garderait son calme si le sapin prenait feu ?", "Qui ferait fuir un vampire rien qu'en parlant ?",
  ],

  // L'Imposteur : mots secrets
  impo: ["Cheminée", "Foie gras", "Traîneau", "Guirlande", "Vampire", "Raclette", "Bonhomme de neige", "Cimetière", "Champagne", "Pyjama", "Huître", "Karaoké", "Calendrier de l'Avent", "Fantôme",
    "Ski", "Marron", "Belle-mère", "Papier cadeau", "Sorcière", "Chocolat", "Crèche", "Tronçonneuse", "Chaussette", "Feu d'artifice"],

  // Le Bon Chiffre : u = unité affichée
  bon: [
    { q: "Dans la chanson anglaise « The Twelve Days of Christmas », combien de cadeaux sont offerts au total ?", a: 364, u: "cadeaux" },
    { q: "En quelle année a été imprimée la première carte de Noël commerciale ?", a: 1843, u: "" },
    { q: "En quelle année est sorti « Maman, j'ai raté l'avion » aux États-Unis ?", a: 1990, u: "" },
    { q: "Quelle distance sépare Paris du pôle Nord, à vol de renne ?", a: 4575, u: "km" },
    { q: "Combien de secondes s'écoulent entre le 1er décembre à minuit et le 25 décembre à minuit ?", a: 2073600, u: "secondes" },
    { q: "En quelle année est sortie « All I Want for Christmas Is You » ?", a: 1994, u: "" },
    { q: "En quelle année est sorti le film « Gremlins » ?", a: 1984, u: "" },
    { q: "Combien d'os compte le squelette d'un adulte ?", a: 206, u: "os" },
    { q: "Combien de lutins farceurs viennent embêter les Islandais à Noël ?", a: 13, u: "lutins" },
    { q: "Combien de jours séparent Noël 2026 de Pâques 2027 ?", a: 93, u: "jours" },
    { q: "Combien de marches mènent du sol au sommet de la tour Eiffel ?", a: 1665, u: "marches" },
    { q: "Combien de touches compte un piano classique ?", a: 88, u: "touches" },
    { q: "En quelle année le premier film « Harry Potter » est-il sorti au cinéma ?", a: 2001, u: "" },
    { q: "Combien d'heures dure une année de 365 jours ?", a: 8760, u: "heures" },
    { q: "Combien y a-t-il d'habitants dans le monde en 2026 ?", a: 8.3, u: "milliards" },
    { q: "Combien y a-t-il d'habitants en France au 1er janvier 2026 ?", a: 69.1, u: "millions" },
    { q: "Combien de communes compte la France, à peu près ?", a: 34875, u: "communes" },
    { q: "À quelle vitesse va la lumière ?", a: 299792, u: "km par seconde" },
    { q: "Quelle distance sépare la Terre de la Lune ?", a: 384400, u: "km" },
    { q: "Quelle distance sépare la Terre du Soleil ?", a: 150, u: "millions de km" },
    { q: "Quelle est la circonférence de la Terre à l'équateur ?", a: 40075, u: "km" },
    { q: "Quelle est l'altitude de l'Everest ?", a: 8849, u: "mètres" },
    { q: "Quelle hauteur fait la plus haute tour du monde, le Burj Khalifa ?", a: 828, u: "mètres" },
    { q: "Quelle hauteur fait la tour Eiffel, antennes comprises ?", a: 330, u: "mètres" },
    { q: "Quelle est la profondeur de la fosse des Mariannes, à peu près ?", a: 10935, u: "mètres" },
    { q: "Combien de pays sont membres de l'ONU ?", a: 193, u: "pays" },
    { q: "Combien de pays utilisent l'euro dans la zone euro en 2026 ?", a: 21, u: "pays" },
    { q: "Combien de langues sont parlées dans le monde, à peu près ?", a: 7000, u: "langues" },
    { q: "Combien d'îles compte la Suède, à peu près ?", a: 267570, u: "îles" },
    { q: "Combien de jours terrestres dure une année sur Mars ?", a: 687, u: "jours" },
    { q: "Quelle température fait-il à la surface du Soleil, à peu près ?", a: 5500, u: "°C" },
    { q: "À quelle vitesse se propage le son dans l'air ?", a: 1235, u: "km/h" },
    { q: "Combien de secondes y a-t-il dans une journée ?", a: 86400, u: "secondes" },
    { q: "À quel âge est morte Jeanne Calment, la doyenne de l'humanité ?", a: 122, u: "ans" },
    { q: "Combien d'années a duré le règne de Louis XIV ?", a: 72, u: "ans" },
    { q: "Combien de pièces compte le château de Versailles, à peu près ?", a: 2300, u: "pièces" },
    { q: "Quelle est la longueur de la Grande Muraille de Chine ?", a: 21196, u: "km" },
    { q: "Combien de mètres fait un marathon ?", a: 42195, u: "mètres" },
    { q: "Quelle est la hauteur de la Joconde ?", a: 77, u: "cm" },
    { q: "Combien de fois bat un cœur humain en une journée, à peu près ?", a: 100000, u: "battements" },
    { q: "Combien mesurait l'homme le plus grand de l'histoire ?", a: 272, u: "cm" },
    { q: "À quelle vitesse peut courir un guépard, à peu près ?", a: 110, u: "km/h" },
    { q: "Combien de passagers au maximum peut transporter un Airbus A380 ?", a: 853, u: "passagers" },
    { q: "Quelle est la longueur du tunnel sous la Manche, à peu près ?", a: 50, u: "km" },
    { q: "Quelle distance sépare Paris de New York, à vol d'oiseau ?", a: 5840, u: "km" },
    { q: "Quelle hauteur fait la statue de la Liberté, socle compris ?", a: 93, u: "mètres" },
    { q: "De combien de façons peut-on assembler six briques Lego de 2 × 4 ?", a: 915, u: "millions de façons" },
    { q: "Combien de lettres contient un Scrabble français ?", a: 102, u: "lettres" },
    { q: "En quelle année le premier SMS a-t-il été envoyé ? Il disait « Joyeux Noël ».", a: 1992, u: "" },
    { q: "En quelle année est sorti le premier iPhone ?", a: 2007, u: "" },
    { q: "En quelle année YouTube a-t-il été créé ?", a: 2005, u: "" },
    { q: "Combien de médailles la France a-t-elle gagnées aux Jeux olympiques de Paris 2024 ?", a: 64, u: "médailles" },
  ],

  // Vrai ou faux : v = 1 si c'est vrai, 0 si c'est faux · x = l'explication affichée ensuite
  vf: [
    { q: "Pendant la Première Guerre mondiale, des soldats ennemis ont fraternisé à Noël.", v: 1, x: "C'était la trêve de Noël 1914, sur le front de l'Ouest." },
    { q: "Le Père Noël porte du rouge depuis une publicité Coca-Cola.", v: 0, x: "On le dessinait déjà en rouge bien avant. La marque l'a surtout popularisé." },
    { q: "L'armée américaine suit le trajet du Père Noël chaque 24 décembre.", v: 1, x: "C'est le NORAD, chargé de surveiller le ciel, qui s'en occupe." },
    { q: "Au XVIIe siècle, Noël a été interdit en Angleterre.", v: 1, x: "Les puritains trouvaient la fête bien trop joyeuse." },
    { q: "Il existe une île Christmas, célèbre pour ses millions de crabes rouges.", v: 1, x: "Elle se trouve dans l'océan Indien et appartient à l'Australie." },
    { q: "Les rennes mâles perdent leurs bois avant Noël.", v: 1, x: "Les femelles gardent les leurs en hiver : l'attelage est donc sans doute féminin." },
    { q: "Rudolphe, le renne au nez rouge, est aussi ancien que les autres rennes du Père Noël.", v: 0, x: "Il a été inventé en 1939 pour une chaîne de magasins américaine." },
    { q: "La dinde est originaire de Turquie.", v: 0, x: "Elle vient d'Amérique, malgré son nom anglais, « turkey »." },
    { q: "Les baies de gui se mangent sans danger.", v: 0, x: "Elles sont toxiques. On s'embrasse dessous, et c'est tout." },
    { q: "Noël et le jour de l'An suivant tombent toujours le même jour de la semaine.", v: 1, x: "Il y a exactement sept jours entre les deux." },
    { q: "La Bible précise que Jésus est né un 25 décembre.", v: 0, x: "Elle ne donne aucune date." },
    { q: "La Bible dit que les Rois mages étaient trois.", v: 0, x: "Elle parle de trois cadeaux, mais ne compte jamais les mages." },
    { q: "En anglais, les paroles de « Jingle Bells » ne parlent jamais de Noël.", v: 1, x: "Elles racontent seulement une balade en traîneau." },
    { q: "« Douce nuit » est un chant d'origine française.", v: 0, x: "Il est né en Autriche, en 1818." },
    { q: "Le film « Piège de cristal » se passe un soir de Noël.", v: 1, x: "D'où le débat éternel : est-ce un film de Noël ?" },
    { q: "On peut nourrir un Gremlin après minuit sans risque.", v: 0, x: "Surtout pas. Et ne le mouille pas non plus." },
    { q: "La légende du Krampus vient des Alpes.", v: 1, x: "Il y accompagne saint Nicolas, au début du mois de décembre." },
    { q: "La bûche de Noël était à l'origine un vrai morceau de bois.", v: 1, x: "On la brûlait dans la cheminée. Le dessert est venu bien plus tard." },
    { q: "Les premières lanternes d'Halloween étaient taillées dans des navets.", v: 1, x: "La citrouille est arrivée avec les émigrés irlandais en Amérique." },
    { q: "Un flocon de neige a en général huit branches.", v: 0, x: "Il en a six, à cause de la forme des cristaux de glace." },
    { q: "Les chauves-souris sont aveugles.", v: 0, x: "Elles voient. L'écholocation les aide surtout dans le noir." },
    { q: "On n'utilise que 10 % de son cerveau.", v: 0, x: "On l'utilise en entier, même après le troisième verre." },
    { q: "Une huître que l'on mange crue est normalement encore vivante.", v: 1, x: "Si elle ne réagit plus, mieux vaut ne pas la manger." },
    { q: "Le « Boxing Day » célèbre un combat de boxe.", v: 0, x: "Le nom vient des boîtes de cadeaux ou d'étrennes, le lendemain de Noël." },
    { q: "Les Espagnols mangent douze raisins à minuit pour le Nouvel An.", v: 1, x: "Un par coup de cloche. La Veuve approuve." },
    { q: "La peur des clowns s'appelle la coulrophobie.", v: 1, x: "Celle du Krampus s'appelle le bon sens." },
    { q: "Les araignées sont des insectes.", v: 0, x: "Ce sont des arachnides : huit pattes au lieu de six." },
    { q: "Frankenstein est le nom du monstre dans le roman.", v: 0, x: "C'est celui de son créateur, Victor. Le monstre n'a pas de nom." },
    { q: "Le secrétariat du Père Noël de La Poste répond vraiment aux lettres des enfants.", v: 1, x: "Il existe depuis 1962." },
    { q: "Une dinde est incapable de voler, même à l'état sauvage.", v: 0, x: "Les dindes sauvages volent, sur de courtes distances." },
  ],

  // Pile à l'heure : temps à viser, en secondes (la première manche est toujours à 8 secondes)
  pile: [5, 12, 7, 10, 15, 6.5, 9, 4, 11, 13.5],

  // Mime express
  mime: ["Ouvrir un cadeau nul", "Un zombie", "Décorer le sapin", "Se faire électrocuter par la guirlande", "Le Père Noël dans la cheminée", "Une huître", "Un vampire", "Manger trop de bûche", "Un pingouin", "Farcir une dinde",
    "Un loup-garou", "Patiner sur la glace", "Une sorcière", "Un bébé qui pleure", "Une momie", "Un selfie de famille", "Une boule à neige", "Le chat qui fait tomber le sapin", "Un fantôme", "Déboucher le champagne",
    "Un renne", "Un pull qui gratte", "Un robot", "Une bataille de boules de neige", "Un croque-mort", "Papy qui s'endort à table", "Un crabe", "Une tronçonneuse", "Faire du ski", "Embrasser sous le gui",
    "Un serveur maladroit", "Marcher sur un Lego", "Une araignée", "Se brûler avec la raclette", "Un karaoké", "Un monstre sous le lit", "Emballer un vélo", "Un squelette", "Un chef d'orchestre", "Chercher ses lunettes",
    "Une dinde", "Un magicien raté", "Ouvrir un cercueil", "Un lutin qui travaille", "Attraper un moustique", "Une statue", "Un film d'horreur", "Rater son créneau", "Un yéti", "Faire semblant d'aimer un cadeau",
    "Conduire un traîneau", "Un pirate", "Éternuer dans la farine", "Une ballerine", "Un gorille", "Jongler", "Faire la vaisselle", "Un astronaute", "Un tyrannosaure", "La statue de la Liberté"],

  // La Bûche piégée : thèmes
  bombe: ["un film de Noël", "un aliment du réveillon", "un monstre", "une chose qu'on trouve dans une cheminée", "un film d'horreur", "une excuse pour ne pas faire la vaisselle", "un chant de Noël", "un cadeau nul",
    "une chose froide", "un métier dangereux", "un fromage", "une décoration de sapin", "un animal qui vit dans la neige", "une chose qui fait peur la nuit", "un dessert", "un méchant de film", "une chose rouge", "un prénom de grand-parent",
    "un jeu de société", "une chose qu'on ne dit pas à sa belle-mère", "un vêtement d'hiver", "un pays où il fait froid", "une chose qui explose", "une série télé"],
};

/* Zoom maudit : objets dont la TV peut chercher la photo sur Wikipédia ("page" ou "page=réponse") */
const OBJECTS = ["Fourchette", "Cuillère", "Passoire", "Fouet (cuisine)", "Râpe (cuisine)=Râpe", "Tire-bouchon", "Ouvre-boîte", "Casse-noix", "Grille-pain", "Théière", "Bouilloire", "Cafetière", "Peigne", "Brosse à dents", "Coton-tige", "Savon", "Sèche-cheveux", "Rasoir", "Lunettes", "Parapluie", "Montre", "Clé (serrure)=Clé", "Cadenas", "Tournevis", "Marteau (outil)=Marteau", "Vis (mécanique)=Vis", "Pince à linge", "Fer à repasser", "Balai", "Aspirateur", "Bougie", "Allumette", "Ampoule à incandescence=Ampoule", "Trombone (papeterie)=Trombone", "Agrafeuse", "Taille-crayon", "Ciseaux", "Crayon", "Stylo à bille", "Punaise (papeterie)=Punaise", "Calculatrice", "Clavier d'ordinateur", "Souris (informatique)=Souris d'ordinateur", "Télécommande", "Casque audio", "Fermeture à glissière=Fermeture éclair", "Épingle de sûreté=Épingle à nourrice", "Dé à coudre", "Rubik's Cube", "Dé", "Bretzel", "Biscotte", "Pop-corn", "Brocoli", "Ananas", "Gaufre", "Boule de Noël", "Gant", "Chaussette", "Tapette à souris", "Piège à souris", "Tamis", "Entonnoir", "Éventail"];
