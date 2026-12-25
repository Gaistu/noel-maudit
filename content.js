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
  { id: "dessin", icon: "i2", name: "Dessin maudit", time: "7 min", rounds: 1, draw: 90,
    rules: ["Chacun reçoit un sujet absurde, rien que pour lui.", "Dessine-le au doigt, sans écrire de mots.", "Les dessins passent à la TV : retrouve le vrai sujet parmi des pièges très proches."],
    score: "Sujet trouvé : 2 points, et 1 de plus pour le premier. L'artiste gagne 1 point par joueur qui trouve, 3 au maximum." },
  { id: "qui", icon: "i3", name: "Qui de nous… ?", time: "4 min", rounds: 6,
    rules: ["La TV pose une question, comme « Qui s'endormira en premier ce soir ? »", "Sur ton téléphone, vote en secret pour l'un des joueurs autour de la table.", "Celui qui reçoit le plus de voix est désigné. Tu marques si tu avais voté pour lui."],
    score: "Il n'y a pas de bonne réponse : devine ce que les autres vont voter. Voter comme la majorité : 2 points." },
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
  { id: "bombe", icon: "i8", name: "La Bûche piégée", time: "6 min", rounds: 5,
    rules: ["Une bûche explosive passe de téléphone en téléphone.", "Si elle arrive chez toi, appuie vite pour la refiler à quelqu'un d'autre.", "La mèche dure entre 40 et 75 secondes. Personne ne sait quand ça explose."],
    score: "Explosion dans tes mains : 2 points de moins. Tous les autres : 1 point." },
  { id: "pref", icon: "i13", name: "Tu préfères ?", time: "6 min", rounds: 8, secs: 35,
    rules: ["La TV propose deux choix horribles.", "Choisis d'abord, en secret, celui que toi tu préfères.", "Devine ensuite lequel la majorité du groupe a choisi."],
    score: "Majorité devinée : 2 points. En cas d'égalité : 1 point pour tous ceux qui ont répondu." },
  { id: "coffre", icon: "i14", name: "Le Coffre du Krampus", time: "3 min", rounds: 5,
    rules: ["Le coffre s'ouvre à 1 point, et le chiffre monte, jusqu'à 10.", "Appuie sur « Je prends » quand tu veux : tu gagnes le chiffre affiché.", "Le Krampus peut refermer le coffre à tout moment. Trop tard, tu ne gagnes rien."],
    score: "De 1 à 10 points par coffre. Tu ne perds jamais les points que tu as déjà." },
  { id: "onde", icon: "i16", name: "Même longueur d'onde", time: "5 min", rounds: 6, secs: 40,
    rules: ["La TV donne un thème, par exemple « un légume ».", "Écris la réponse que les autres vont écrire aussi, sans rien vous dire.", "Le maître du jeu vérifie les réponses, puis elles s'affichent à la TV."],
    score: "1 point par autre joueur qui a écrit la même chose que toi, 4 au maximum." },
  { id: "seul", icon: "i17", name: "Le Seul au monde", time: "5 min", rounds: 6, secs: 40,
    rules: ["La TV donne un thème, par exemple « un fromage ».", "Écris une bonne réponse, mais que personne d'autre n'aura.", "Si vous êtes deux à l'avoir écrite, elle ne vaut plus rien."],
    score: "Réponse unique : 2 points. Si tu es le seul à réussir : 3 points. C'est le maître du jeu qui valide." },
  { id: "enchere", icon: "i18", name: "Les Enchères maudites", time: "6 min", rounds: 5, bid: 25, more: 10, secs: 30,
    rules: ["La TV donne un thème, par exemple « des fromages ».", "Combien peux-tu en citer en 30 secondes ? Monte les enchères sur ton téléphone.", "Le plus gourmand doit le prouver à voix haute. Le maître du jeu compte."],
    score: "Pari tenu : 4 points. Pari raté : 1 point pour tous les autres." },
  { id: "memoire", icon: "i19", name: "Mémoire maudite", time: "5 min", rounds: 3, look: 10, secs: 18,
    rules: ["Une scène pleine d'objets apparaît à la TV pendant 10 secondes.", "Elle disparaît. Interdit de prendre une photo !", "Trois questions tombent sur ce que tu as vu."],
    score: "Bonne réponse : 2 points." },
  { id: "mise", icon: "i15", name: "La Dernière Mise", time: "2 min", rounds: 1, bet: 45, secs: 30,
    rules: ["À garder pour la toute fin. La TV annonce seulement le thème de la question.", "Mise en secret une partie de tes points, ou tout.", "La question tombe. Bonne réponse, tu gagnes ta mise. Mauvaise réponse, tu la perds."],
    score: "Moins de 5 points ? Tu peux quand même en miser 5, et ton score ne passera pas sous zéro." },
];

/* Épreuves et défis retirés : ils ne sont plus proposés, mais une partie commencée avec eux reste lisible.
   Pour en remettre un, déplacer sa ligne dans GAMES ou dans ATTACKS. */
const RETIRED = [
  { id: "faux", icon: "i1", name: "Le Faussaire", time: "8 min", rounds: 3,
    rules: ["La TV affiche une histoire vraie, avec un trou.", "Invente une fausse réponse crédible sur ton téléphone.", "Retrouve ensuite la vraie parmi les mensonges."],
    score: "Vraie réponse trouvée : 2 points. Chaque joueur piégé par ton mensonge : 1 point." },
  { id: "impo", icon: "i4", name: "L'Imposteur du réveillon", time: "8 min", rounds: 2,
    rules: ["Tout le monde reçoit le même mot secret, sauf l'imposteur.", "Chacun donne un indice d'un seul mot, à voix haute, sur deux tours.", "Puis on vote pour démasquer l'intrus."],
    score: "Imposteur démasqué : 2 points pour ceux qui ont voté juste. Imposteur qui s'échappe : 4 points pour lui. S'il est pris mais devine le mot : 2 points." },
];
const RETIRED_KR = [
  { id: "pet", name: "Qui a pété ?", rule: "Ça sent bizarre ici. Vote pour le coupable. Ceux qui accusent comme la majorité gagnent.", secs: 20 },
  { id: "dort", name: "Chut, il dort", rule: "Garde le doigt appuyé pour voler ses cadeaux. Dès que le Krampus ouvre un œil, lâche tout !", secs: 24 },
  { id: "dit", name: "Krampus a dit", rule: "Tape seulement si c'est le Krampus qui le dit. Si c'est quelqu'un d'autre, ne touche à rien !", secs: 17 },
  { id: "ordre", name: "Les Ordres idiots", rule: "Posez vos téléphones et regardez la TV. Le Krampus donne un ordre, et les plus rapides à obéir gagnent.", secs: 0 },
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
  { id: "dinde", name: "La Dinde en fuite", rule: "Une dinde s'échappe sur ton téléphone. Attrape-la 10 fois, le plus vite possible.", secs: 25 },
  { id: "piege", name: "Le Mot piégé", rule: "Un nom de couleur s'affiche, écrit dans une autre couleur. Touche la couleur de l'encre, pas le mot. Chaque erreur coûte 2 secondes.", secs: 30 },
  { id: "suite", name: "Dans l'ordre", rule: "Touche les nombres de 1 à 12, dans l'ordre, le plus vite possible. Chaque erreur coûte 1 seconde.", secs: 40 },
  { id: "pfc", name: "Pierre, feuille, ciseaux", rule: "Seul contre le Krampus. Choisis tes trois coups. Chaque coup gagné rapporte 1 point.", secs: 25 },
  { id: "jauge", name: "La Jauge", rule: "Lance la jauge, puis arrête-la le plus près possible du haut. Si elle déborde, tu es perdu.", secs: 20 },
];

/* Le Mot piégé : nom et couleur d'encre */
const INKS = [["ROUGE", "#ff3b4f"], ["BLEU", "#4a9bff"], ["VERT", "#4fe06a"], ["JAUNE", "#ffd23f"]];
const PFC = ["✊", "✋", "✌️"], PFCN = ["Pierre", "Feuille", "Ciseaux"];

/* Les Ordres idiots : les plus rapides gagnent, c'est le maître du jeu qui juge */
const ORDERS = ["Fais des bois de renne avec tes mains", "Touche quelque chose de rouge", "Imite une dinde, avec le bruit", "Tire la langue comme le Krampus", "Tiens-toi debout sur un pied", "Fais un cœur avec ton voisin",
  "Crie « Joyeux Noël »", "Mets une serviette sur ta tête", "Imite un bébé qui pleure", "Touche le sol avec une main", "Fais semblant de dormir", "Applaudis au-dessus de ta tête", "Fais la pire grimace possible", "Montre quelqu'un du doigt en criant « C'est lui ! »",
  "Fais le fantôme, avec le bruit", "Tope dans la main de deux personnes"];

const CONTENT = {
  // Même longueur d'onde
  onde: [
    "un truc qu'on trouve dans une cuisine", "un légume", "un animal de la ferme", "un personnage de conte de fées", "un parfum de glace",
    "un sport", "un métier dangereux", "une couleur de voiture", "un pays où il fait chaud", "un truc qu'on prend à la plage",
    "un plat du réveillon", "un super-héros", "un truc qui fait peur la nuit", "un cadeau nul", "un fruit",
    "un instrument de musique", "une ville de France", "un animal qui fait peur", "un truc qu'on perd tout le temps", "une excuse pour arriver en retard",
    "un film de Noël", "un truc qui pique", "un fromage", "un jeu de société", "un truc qu'on fait en cachette",
    "une boisson chaude", "un monstre célèbre", "un truc rouge", "un prénom de grand-mère", "un truc qu'on met dans un sapin",
  ],

  // Le Seul au monde
  seul: [
    "un fromage", "un pays d'Europe", "un animal qui a des plumes", "une marque de voiture", "un métier en uniforme",
    "un gâteau ou un dessert", "un film d'horreur", "une partie du corps", "un truc froid", "un légume vert",
    "une capitale", "un personnage de dessin animé", "un vêtement", "un truc qui fait du bruit", "un chanteur ou une chanteuse",
    "un animal marin", "un truc qu'on trouve dans une salle de bains", "un sport sans ballon", "un prénom qui commence par M", "une fleur ou un arbre",
    "un truc qui coûte cher", "un instrument de musique", "un méchant de film", "un outil", "un truc qu'on trouve dans une cave",
    "une épice ou une herbe", "un moyen de transport", "un truc qui brille", "une ville hors de France", "un truc qu'on offre à Noël",
  ],

  // Les Enchères maudites (« Combien de … »)
  enchere: [
    "fromages", "pays d'Europe", "films de Noël", "légumes", "marques de voiture",
    "prénoms qui commencent par M", "capitales", "desserts", "animaux de la ferme", "sports olympiques",
    "super-héros", "films d'animation", "choses rouges", "fruits", "villes de France",
    "instruments de musique", "poissons ou fruits de mer", "parties du corps", "chanteurs ou chanteuses français", "épices ou herbes",
    "marques de vêtements", "monstres", "jeux de société", "chaînes de télé", "fleurs",
    "objets de salle de bains", "films d'horreur", "boissons", "races de chiens", "séries télé",
  ],

  // Mémoire maudite : dessin, nom, pluriel, genre
  scene: [
    ["🎁", "cadeau", "cadeaux", "m"], ["🔔", "cloche", "cloches", "f"], ["🎄", "sapin", "sapins", "m"], ["🧦", "chaussette", "chaussettes", "f"], ["🍪", "biscuit", "biscuits", "m"],
    ["⛄", "bonhomme de neige", "bonshommes de neige", "m"], ["🎅", "Père Noël", "Pères Noël", "m"], ["💀", "crâne", "crânes", "m"], ["🦇", "chauve-souris", "chauves-souris", "f"], ["👻", "fantôme", "fantômes", "m"],
    ["🎃", "citrouille", "citrouilles", "f"], ["🔪", "couteau", "couteaux", "m"], ["🍷", "verre de vin", "verres de vin", "m"], ["🧸", "ours en peluche", "ours en peluche", "m"], ["🕯️", "bougie", "bougies", "f"],
    ["🍗", "cuisse de dinde", "cuisses de dinde", "f"],
  ],

  // Tu préfères ? : deux choix
  pref: [
    ["Avoir des guirlandes à la place des cheveux", "Avoir une boule de Noël à la place du nez"],
    ["Manger de la bûche à tous les repas pendant un an", "Ne plus jamais manger de dessert"],
    ["Dormir une nuit dans une crypte", "Dormir une nuit chez ta belle-famille, dans le lit parental"],
    ["Sentir la dinde en permanence", "Sentir le sapin moisi en permanence"],
    ["Chanter tout ce que tu dis", "Danser dès que quelqu'un parle"],
    ["Rire à tous les enterrements", "Pleurer à tous les anniversaires"],
    ["Être poursuivi par une oie géante", "Être poursuivi par cent petits lutins"],
    ["Porter un costume de renne au travail pendant un mois", "Porter des moufles pendant un an"],
    ["Que ta famille lise tous tes messages", "Que tes collègues voient toutes tes photos"],
    ["Avoir la voix du Père Noël", "Avoir le rire d'une sorcière"],
    ["Embrasser un crapaud", "Lécher une poignée de porte"],
    ["Partager ta chambre avec un fantôme bavard", "Partager ta chambre avec un zombie qui ronfle"],
    ["Avoir toujours froid aux pieds", "Avoir toujours une chaussette mouillée"],
    ["Recevoir un cadeau nul chaque jour", "Ne plus jamais recevoir de cadeau"],
    ["Faire la vaisselle de tous les réveillons", "Faire un discours à tous les réveillons"],
    ["Connaître la date de ta mort", "Connaître la cause de ta mort"],
    ["Manger une huître tiède", "Boire un verre de sauce de dinde"],
    ["Être coincé dans une cheminée pendant une heure", "Être coincé dans un ascenseur avec ton ex pendant une heure"],
    ["Te battre contre un bonhomme de neige géant", "Te battre contre dix dindes enragées"],
    ["Ne plus pouvoir mentir", "Ne plus jamais savoir quand on te ment"],
    ["Avoir des dents en pain d'épices", "Avoir des doigts en sucre d'orge"],
    ["Écouter « Petit Papa Noël » en boucle pendant une semaine", "Ne plus écouter de musique pendant un an"],
    ["Passer Noël avec le Krampus", "Passer Noël avec ton patron"],
    ["Éternuer des paillettes", "Transpirer du vin chaud"],
    ["Perdre ton téléphone pour toujours", "Perdre un orteil"],
    ["Vivre dans un film d'horreur", "Vivre dans un téléfilm de Noël"],
    ["Avoir un tatouage raté sur le front", "Porter une fausse barbe toute ta vie"],
    ["Marcher sur une brique de jeu pieds nus chaque matin", "Te cogner le petit orteil chaque soir"],
    ["Parler toutes les langues", "Parler avec les animaux"],
    ["Être invisible, mais seulement tout nu", "Voler, mais seulement à un mètre du sol"],
    ["Que ton miroir te critique chaque matin", "Que ton frigo te juge chaque nuit"],
    ["Avoir un sosie maléfique", "Avoir un jumeau qui réussit mieux que toi"],
  ],

  // La Dernière Mise : t = thème annoncé avant de miser, q = question, r = réponses (la première est la bonne, la TV les mélange), x = explication
  mise: [
    { t: "La musique de Noël", q: "Quelle chanson est le single le plus vendu au monde, selon le Guinness ?", r: ["White Christmas, de Bing Crosby", "Petit Papa Noël, de Tino Rossi", "Last Christmas, de Wham!", "All I Want for Christmas Is You, de Mariah Carey"], x: "" },
    { t: "L'espace", q: "Quelle est la planète la plus chaude du système solaire ?", r: ["Vénus", "Mercure", "Mars", "Jupiter"], x: "Son atmosphère très épaisse piège la chaleur, alors que Mercure est plus près du Soleil." },
    { t: "Les animaux", q: "Quel animal fait des crottes en forme de cube ?", r: ["Le wombat", "Le koala", "Le castor", "Le lama"], x: "C'est son intestin qui leur donne cette forme." },
    { t: "La géographie", q: "Quel pays possède le plus de fuseaux horaires ?", r: ["La France", "La Russie", "Les États-Unis", "Le Royaume-Uni"], x: "Douze, grâce à ses territoires d'outre-mer." },
    { t: "Le cinéma", q: "Combien d'Oscars le film Titanic a-t-il gagnés ?", r: ["11", "9", "10", "14"], x: "Il avait 14 nominations." },
    { t: "L'histoire", q: "Combien de temps a duré la guerre de Cent Ans ?", r: ["116 ans", "100 ans", "99 ans", "132 ans"], x: "De 1337 à 1453, avec de longues trêves." },
    { t: "La cuisine", q: "Dans quel pays la pizza hawaïenne a-t-elle été inventée ?", r: ["Au Canada", "Aux États-Unis", "En Australie", "En Italie"], x: "En 1962, dans un restaurant de l'Ontario." },
    { t: "Le corps humain", q: "Où se trouve le plus petit os du corps humain ?", r: ["Dans l'oreille", "Dans le nez", "Dans le petit orteil", "Dans le petit doigt"], x: "Il s'appelle l'étrier et mesure environ 3 millimètres." },
    { t: "Les traditions", q: "Quelle capitale reçoit chaque année un grand sapin offert par la ville d'Oslo ?", r: ["Londres", "Paris", "Berlin", "Madrid"], x: "Un merci pour l'aide reçue pendant la Seconde Guerre mondiale. Il est installé à Trafalgar Square." },
    { t: "Les montagnes", q: "Quelle est la plus haute montagne si on la mesure depuis sa base, sous la mer ?", r: ["Le Mauna Kea", "L'Everest", "Le Kilimandjaro", "Le K2"], x: "Ce volcan d'Hawaï dépasse 10 000 mètres, en grande partie sous l'eau." },
    { t: "La science", q: "Quel est l'élément le plus abondant de l'Univers ?", r: ["L'hydrogène", "L'hélium", "L'oxygène", "Le carbone"], x: "" },
    { t: "Les contes", q: "Qui a écrit La Petite Fille aux allumettes ?", r: ["Hans Christian Andersen", "Charles Perrault", "Les frères Grimm", "Charles Dickens"], x: "Le conte se passe un soir de la Saint-Sylvestre." },
    { t: "Les inventions", q: "En quelle année un sapin de Noël a-t-il reçu des ampoules électriques pour la première fois ?", r: ["1882", "1851", "1903", "1925"], x: "À New York, chez Edward Johnson, un associé de Thomas Edison." },
    { t: "La forêt", q: "Chez quel animal les femelles portent-elles aussi des bois ?", r: ["Le renne", "Le cerf", "L'élan", "Le chevreuil"], x: "C'est la seule espèce de cette famille où c'est normal." },
    { t: "Les monstres", q: "Qui a écrit Frankenstein ?", r: ["Mary Shelley", "Bram Stoker", "Edgar Allan Poe", "H. P. Lovecraft"], x: "Elle avait 18 ans quand elle a commencé le roman." },
    { t: "Les drapeaux", q: "Quel pays a un drapeau qui n'est ni un rectangle ni un carré ?", r: ["Le Népal", "La Suisse", "Le Bhoutan", "Le Qatar"], x: "Il est formé de deux triangles superposés." },
  ],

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

  // Dessin maudit : sujets
  dessin: [
    "Un sapin qui mange un enfant", "Le Père Noël coincé dans des toilettes", "Une dinde qui se venge du cuisinier", "Un lutin en prison", "Un bonhomme de neige à la plage",
    "Un renne chez le dentiste", "Mamie qui se bat avec un ours", "Une bûche zombie", "Un cadeau qui vomit", "Un vampire allergique à l'ail du gigot",
    "Un pingouin serveur", "Un fantôme qui fait du ski", "Une guirlande qui étrangle papy", "Un chat qui conduit le traîneau", "Un escargot au réveillon des escargots",
    "Le Père Noël à la muscu", "Un squelette qui déballe un pull", "Une huître amoureuse", "Un loup-garou déguisé en mouton de la crèche", "Un sapin chez le coiffeur",
    "Un homard qui commande un humain", "Une sorcière en panne de balai", "Un renne qui a bu trop de champagne", "Une dinde en parachute", "Un monstre sous la table du réveillon",
    "Un bonhomme en pain d'épices sans tête", "Papy qui ronfle dans la crèche", "Un crocodile en pantoufles", "Un yéti qui a froid", "Une chaussette qui mord",
    "Un lutin qui fait grève", "Le Père Noël arrêté par la police",
  ],

  // Dessin maudit : pour chaque sujet, 4 pièges très proches (3 sont tirés au sort)
  proches: {
    "Un sapin qui mange un enfant": ["Un sapin qui mange le Père Noël", "Un sapin qui avale un cadeau", "Un monstre vert qui mange un enfant", "Un enfant caché dans un sapin"],
    "Le Père Noël coincé dans des toilettes": ["Le Père Noël coincé dans une cheminée", "Le Père Noël coincé dans une machine à laver", "Un lutin coincé dans des toilettes", "Le Père Noël qui débouche des toilettes"],
    "Une dinde qui se venge du cuisinier": ["Une dinde qui fuit le cuisinier", "Un poulet qui apprend à cuisiner", "Une oie qui attaque le Père Noël", "Une dinde qui cuisine un humain"],
    "Un lutin en prison": ["Un lutin dans une cage à oiseau", "Le Père Noël en prison", "Un lutin coincé derrière une grille", "Un nain de jardin en prison"],
    "Un bonhomme de neige à la plage": ["Un bonhomme de neige dans le désert", "Un bonhomme de neige au sauna", "Un bonhomme de sable à la plage", "Un bonhomme de neige à la piscine"],
    "Un renne chez le dentiste": ["Un renne chez le coiffeur", "Un renne chez le vétérinaire", "Un cerf qui se brosse les dents", "Un renne chez l'opticien"],
    "Mamie qui se bat avec un ours": ["Mamie qui danse avec un ours", "Papy qui se bat avec un ours", "Mamie qui se bat avec un yéti", "Mamie qui fait un câlin à un ours"],
    "Une bûche zombie": ["Une bûche vampire", "Une bûche fantôme", "Un gâteau zombie", "Une bûche à moitié mangée"],
    "Un cadeau qui vomit": ["Un cadeau qui explose", "Un cadeau qui tire la langue", "Une chaussette qui vomit", "Un cadeau qui crache du feu"],
    "Un vampire allergique à l'ail du gigot": ["Un vampire dégoûté par la dinde", "Un vampire qui mange un gigot", "Un vampire enrhumé à table", "Un vampire qui a mal aux dents"],
    "Un pingouin serveur": ["Un pingouin cuisinier", "Un pingouin magicien", "Un corbeau serveur", "Un pingouin qui se marie"],
    "Un fantôme qui fait du ski": ["Un fantôme qui fait du surf", "Un fantôme qui fait de la luge", "Un squelette qui fait du ski", "Un fantôme qui fait du patin à glace"],
    "Une guirlande qui étrangle papy": ["Un serpent qui étrangle papy", "Papy qui s'électrocute avec une guirlande", "Une guirlande qui étrangle le Père Noël", "Papy emmêlé dans une guirlande"],
    "Un chat qui conduit le traîneau": ["Un chat qui tire le traîneau", "Un chien qui conduit le traîneau", "Un chat caché dans la hotte", "Un chat qui conduit une voiture"],
    "Un escargot au réveillon des escargots": ["Un escargot qui porte un bonnet de Noël", "Un escargot dans une assiette", "Une limace au réveillon des escargots", "Un escargot qui livre des cadeaux"],
    "Le Père Noël à la muscu": ["Le Père Noël au yoga", "Le Père Noël à la boxe", "Un lutin à la muscu", "Le Père Noël qui court sur un tapis"],
    "Un squelette qui déballe un pull": ["Un squelette qui déballe un os", "Un fantôme qui déballe un pull", "Un squelette qui tricote un pull", "Un squelette qui essaie un manteau"],
    "Une huître amoureuse": ["Une moule amoureuse", "Une huître qui pleure", "Une huître qui se marie", "Une huître qui a perdu sa perle"],
    "Un loup-garou déguisé en mouton de la crèche": ["Un loup-garou qui mange un mouton de la crèche", "Un mouton déguisé en loup-garou", "Un loup-garou déguisé en âne de la crèche", "Un loup-garou déguisé en berger"],
    "Un sapin chez le coiffeur": ["Un sapin chez le médecin", "Un sapin qui se maquille", "Un cactus chez le coiffeur", "Un sapin coupé par un bûcheron"],
    "Un homard qui commande un humain": ["Un homard qui pince un humain", "Un humain qui commande un homard", "Un crabe qui commande un humain", "Un homard qui cuisine un humain"],
    "Une sorcière en panne de balai": ["Une sorcière qui passe le balai", "Une sorcière tombée de son balai", "Une sorcière sur un aspirateur", "Le Père Noël en panne de traîneau"],
    "Un renne qui a bu trop de champagne": ["Un renne qui a bu trop de café", "Un renne qui sert le champagne", "Le Père Noël qui a bu trop de champagne", "Un renne qui a la grippe"],
    "Une dinde en parachute": ["Une dinde en montgolfière", "Un poulet en parachute", "Une dinde en deltaplane", "Le Père Noël en parachute"],
    "Un monstre sous la table du réveillon": ["Un monstre sous le lit", "Un monstre assis à la table du réveillon", "Un chien sous la table du réveillon", "Un monstre sous le sapin"],
    "Un bonhomme en pain d'épices sans tête": ["Un bonhomme en pain d'épices sans jambes", "Un bonhomme de neige sans tête", "Un bonhomme en pain d'épices qui cherche son bras", "Un fantôme en pain d'épices"],
    "Papy qui ronfle dans la crèche": ["Papy qui ronfle sous le sapin", "Mamie qui ronfle dans la crèche", "Papy qui ronfle dans le traîneau", "Le Père Noël qui ronfle dans la crèche"],
    "Un crocodile en pantoufles": ["Un crocodile en patins à glace", "Un dinosaure en pantoufles", "Un crocodile en talons hauts", "Un crocodile en pyjama"],
    "Un yéti qui a froid": ["Un yéti qui a trop chaud", "Un ours polaire qui a froid", "Un yéti qui a peur", "Un yéti qui prend une douche"],
    "Une chaussette qui mord": ["Une chaussette qui pue", "Un gant qui mord", "Une chaussette qui pleure", "Une pantoufle qui mord"],
    "Un lutin qui fait grève": ["Un lutin qui fait la sieste", "Un lutin qui fait la fête", "Des rennes qui font grève", "Un lutin qui fait la vaisselle"],
    "Le Père Noël arrêté par la police": ["Le Père Noël qui double une voiture de police", "Un lutin arrêté par la police", "Le Père Noël déguisé en policier", "Un cambrioleur déguisé en Père Noël"],
  },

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
};

/* Zoom maudit : objets dont la TV peut chercher la photo sur Wikipédia ("page" ou "page=réponse") */
const OBJECTS = ["Fourchette", "Cuillère", "Passoire", "Fouet (cuisine)", "Râpe (cuisine)=Râpe", "Tire-bouchon", "Ouvre-boîte", "Casse-noix", "Grille-pain", "Théière", "Bouilloire", "Cafetière", "Peigne", "Brosse à dents", "Coton-tige", "Savon", "Sèche-cheveux", "Rasoir", "Lunettes", "Parapluie", "Montre", "Clé (serrure)=Clé", "Cadenas", "Tournevis", "Marteau (outil)=Marteau", "Vis (mécanique)=Vis", "Pince à linge", "Fer à repasser", "Balai", "Aspirateur", "Bougie", "Allumette", "Ampoule à incandescence=Ampoule", "Trombone (papeterie)=Trombone", "Agrafeuse", "Taille-crayon", "Ciseaux", "Crayon", "Stylo à bille", "Punaise (papeterie)=Punaise", "Calculatrice", "Clavier d'ordinateur", "Souris (informatique)=Souris d'ordinateur", "Télécommande", "Casque audio", "Fermeture à glissière=Fermeture éclair", "Épingle de sûreté=Épingle à nourrice", "Dé à coudre", "Rubik's Cube", "Dé", "Bretzel", "Biscotte", "Pop-corn", "Brocoli", "Ananas", "Gaufre", "Boule de Noël", "Gant", "Chaussette", "Tapette à souris", "Piège à souris", "Tamis", "Entonnoir", "Éventail"];
