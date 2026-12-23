/* ============================================================
   BLIND TEST MAUDIT — décennie, puis style
   Une ligne = "Titre|Artiste". Ajoute ou retire ce que tu veux (garde au moins 5 titres par style).
   La TV cherche elle-même un extrait de 30 secondes (iTunes, puis Deezer).
   ============================================================ */
const STYLES = { rock: "Rock", pop: "Pop", fr: "Chanson française", rap: "Rap", soul: "Soul et R&B", disco: "Disco et funk", electro: "Électro et dance", latino: "Latino" };
const MUSIC = {
  a60: { name: "Années 60", styles: {
    rock: ["(I Can't Get No) Satisfaction|The Rolling Stones", "Paint It, Black|The Rolling Stones", "Twist and Shout|The Beatles", "You Really Got Me|The Kinks", "My Generation|The Who", "Born to Be Wild|Steppenwolf", "Light My Fire|The Doors", "All Along the Watchtower|Jimi Hendrix", "Proud Mary|Creedence Clearwater Revival"],
    pop: ["Yesterday|The Beatles", "Hey Jude|The Beatles", "Good Vibrations|The Beach Boys", "Oh, Pretty Woman|Roy Orbison", "These Boots Are Made for Walkin'|Nancy Sinatra", "Mrs. Robinson|Simon & Garfunkel", "California Dreamin'|The Mamas & the Papas", "Sugar, Sugar|The Archies", "Can't Take My Eyes Off You|Frankie Valli"],
    fr: ["Comme d'habitude|Claude François", "Les Champs-Élysées|Joe Dassin", "La Bohème|Charles Aznavour", "Aline|Christophe", "Tous les garçons et les filles|Françoise Hardy", "Non, je ne regrette rien|Édith Piaf", "Et maintenant|Gilbert Bécaud", "Que je t'aime|Johnny Hallyday", "Poupée de cire, poupée de son|France Gall", "La Javanaise|Serge Gainsbourg"],
    soul: ["Respect|Aretha Franklin", "Stand by Me|Ben E. King", "My Girl|The Temptations", "I Got You (I Feel Good)|James Brown", "Ain't No Mountain High Enough|Marvin Gaye", "I Heard It Through the Grapevine|Marvin Gaye", "(Sittin' On) The Dock of the Bay|Otis Redding", "Hit the Road Jack|Ray Charles", "Be My Baby|The Ronettes", "I Want You Back|The Jackson 5"] } },
  a70: { name: "Années 70", styles: {
    rock: ["Bohemian Rhapsody|Queen", "We Will Rock You|Queen", "Hotel California|Eagles", "Smoke on the Water|Deep Purple", "Highway to Hell|AC/DC", "Another Brick in the Wall|Pink Floyd", "Stairway to Heaven|Led Zeppelin", "Walk This Way|Aerosmith", "Message in a Bottle|The Police", "Heroes|David Bowie"],
    pop: ["Dancing Queen|ABBA", "Gimme! Gimme! Gimme!|ABBA", "Waterloo|ABBA", "Imagine|John Lennon", "Your Song|Elton John", "Go Your Own Way|Fleetwood Mac", "You're the One That I Want|John Travolta", "Heart of Glass|Blondie", "Wuthering Heights|Kate Bush"],
    disco: ["Stayin' Alive|Bee Gees", "I Will Survive|Gloria Gaynor", "Y.M.C.A.|Village People", "Don't Stop 'Til You Get Enough|Michael Jackson", "September|Earth, Wind & Fire", "Born to Be Alive|Patrick Hernandez", "Le Freak|Chic", "Daddy Cool|Boney M.", "Rasputin|Boney M.", "Ring My Bell|Anita Ward", "Hot Stuff|Donna Summer", "We Are Family|Sister Sledge", "Superstition|Stevie Wonder", "Play That Funky Music|Wild Cherry"],
    fr: ["Alexandrie Alexandra|Claude François", "Magnolias for Ever|Claude François", "Cette année-là|Claude François", "L'été indien|Joe Dassin", "Je l'aime à mourir|Francis Cabrel", "Petite Marie|Francis Cabrel", "Laissez-moi danser|Dalida", "La maladie d'amour|Michel Sardou", "Le Sud|Nino Ferrer", "Gabrielle|Johnny Hallyday"] } },
  a80: { name: "Années 80", styles: {
    rock: ["Livin' on a Prayer|Bon Jovi", "The Final Countdown|Europe", "Sweet Child O' Mine|Guns N' Roses", "Back in Black|AC/DC", "I Love Rock 'n' Roll|Joan Jett", "Should I Stay or Should I Go|The Clash", "Antisocial|Trust", "Un autre monde|Téléphone", "L'Aventurier|Indochine", "With or Without You|U2", "Another One Bites the Dust|Queen", "Eye of the Tiger|Survivor"],
    pop: ["Billie Jean|Michael Jackson", "Thriller|Michael Jackson", "Take On Me|a-ha", "Sweet Dreams (Are Made of This)|Eurythmics", "Wake Me Up Before You Go-Go|Wham!", "Careless Whisper|George Michael", "Girls Just Want to Have Fun|Cyndi Lauper", "Like a Virgin|Madonna", "Africa|Toto", "Never Gonna Give You Up|Rick Astley", "I Wanna Dance with Somebody|Whitney Houston", "Tainted Love|Soft Cell"],
    fr: ["Les démons de minuit|Images", "Voyage voyage|Desireless", "Nuit de folie|Début de Soirée", "Femme libérée|Cookie Dingler", "Résiste|France Gall", "La groupie du pianiste|Michel Berger", "Quand la musique est bonne|Jean-Jacques Goldman", "Les lacs du Connemara|Michel Sardou", "Mistral gagnant|Renaud", "On va s'aimer|Gilbert Montagné", "Joe le taxi|Vanessa Paradis", "Libertine|Mylène Farmer"],
    disco: ["Celebration|Kool & The Gang", "Get Down On It|Kool & The Gang", "Funkytown|Lipps Inc.", "It's Raining Men|The Weather Girls", "I'm So Excited|The Pointer Sisters", "Upside Down|Diana Ross", "Let's Groove|Earth, Wind & Fire", "Give Me the Night|George Benson", "Flashdance... What a Feeling|Irene Cara", "Relax|Frankie Goes to Hollywood"] } },
  a90: { name: "Années 90", styles: {
    rap: ["Je danse le mia|IAM", "Ma Benz|Suprême NTM", "California Love|2Pac", "Juicy|The Notorious B.I.G.", "Gangsta's Paradise|Coolio", "Caroline|MC Solaar", "Bouge de là|MC Solaar", "La tribu de Dana|Manau", "Still D.R.E.|Dr. Dre", "U Can't Touch This|MC Hammer", "Angela|Saïan Supa Crew"],
    rock: ["Smells Like Teen Spirit|Nirvana", "Zombie|The Cranberries", "Wonderwall|Oasis", "Enter Sandman|Metallica", "Losing My Religion|R.E.M.", "Creep|Radiohead", "Song 2|Blur", "Under the Bridge|Red Hot Chili Peppers", "Killing in the Name|Rage Against the Machine", "Basket Case|Green Day"],
    pop: ["Wannabe|Spice Girls", "...Baby One More Time|Britney Spears", "Barbie Girl|Aqua", "I Want It That Way|Backstreet Boys", "My Heart Will Go On|Céline Dion", "Believe|Cher", "Vogue|Madonna", "Torn|Natalie Imbruglia", "Livin' la Vida Loca|Ricky Martin", "Macarena|Los del Río"],
    electro: ["What Is Love|Haddaway", "Rhythm Is a Dancer|Snap!", "Freed from Desire|Gala", "Around the World|Daft Punk", "Children|Robert Miles", "Insomnia|Faithless", "Blue (Da Ba Dee)|Eiffel 65", "Music Sounds Better with You|Stardust", "Sandstorm|Darude", "Mr. Vain|Culture Beat", "The Rhythm of the Night|Corona"],
    fr: ["Désenchantée|Mylène Farmer", "Foule sentimentale|Alain Souchon", "Pour que tu m'aimes encore|Céline Dion", "Tomber la chemise|Zebda", "Allumer le feu|Johnny Hallyday", "Savoir aimer|Florent Pagny", "Partir un jour|2Be3", "Aïcha|Khaled", "Je t'aime|Lara Fabian", "J't'emmène au vent|Louise Attaque"],
    soul: ["No Scrubs|TLC", "Waterfalls|TLC", "Killing Me Softly With His Song|Fugees", "Say My Name|Destiny's Child", "I Will Always Love You|Whitney Houston", "Un-Break My Heart|Toni Braxton", "I'll Be Missing You|Puff Daddy", "End of the Road|Boyz II Men", "Gettin' Jiggy Wit It|Will Smith"] } },
  a00: { name: "Années 2000", styles: {
    rap: ["Lose Yourself|Eminem", "Without Me|Eminem", "In da Club|50 Cent", "La boulette|Diam's", "Jeune demoiselle|Diam's", "Hey Ya!|Outkast", "Drop It Like It's Hot|Snoop Dogg", "Stronger|Kanye West", "Gold Digger|Kanye West", "Empire State of Mind|JAY-Z"],
    rock: ["Seven Nation Army|The White Stripes", "In the End|Linkin Park", "Mr. Brightside|The Killers", "American Idiot|Green Day", "Can't Stop|Red Hot Chili Peppers", "Bring Me to Life|Evanescence", "Sex on Fire|Kings of Leon", "J'ai demandé à la lune|Indochine", "Viva la Vida|Coldplay", "Take Me Out|Franz Ferdinand"],
    pop: ["Toxic|Britney Spears", "Oops!... I Did It Again|Britney Spears", "Umbrella|Rihanna", "I Gotta Feeling|The Black Eyed Peas", "Poker Face|Lady Gaga", "Bad Romance|Lady Gaga", "Hung Up|Madonna", "Can't Get You Out of My Head|Kylie Minogue", "Hips Don't Lie|Shakira", "Single Ladies|Beyoncé", "Hot N Cold|Katy Perry"],
    electro: ["One More Time|Daft Punk", "Harder, Better, Faster, Stronger|Daft Punk", "Satisfaction|Benny Benassi", "D.A.N.C.E.|Justice", "Love Generation|Bob Sinclar", "World, Hold On|Bob Sinclar", "Lady (Hear Me Tonight)|Modjo", "Call on Me|Eric Prydz", "Murder on the Dancefloor|Sophie Ellis-Bextor", "Love Is Gone|David Guetta"],
    fr: ["Respire|Mickey 3D", "Ça m'énerve|Helmut Fritz", "Moi... Lolita|Alizée", "Ma philosophie|Amel Bent", "Femme Like U|K.Maro", "Double je|Christophe Willem", "Comme des enfants|Cœur de pirate", "Alors on danse|Stromae", "Le Dîner|Bénabar", "Caravane|Raphael"],
    soul: ["Crazy in Love|Beyoncé", "Halo|Beyoncé", "Irreplaceable|Beyoncé", "Fallin'|Alicia Keys", "If I Ain't Got You|Alicia Keys", "Yeah!|USHER", "Rehab|Amy Winehouse", "Crazy|Gnarls Barkley", "Family Affair|Mary J. Blige", "Hot in Herre|Nelly"] } },
  a10: { name: "Années 2010", styles: {
    rap: ["Basique|Orelsan", "HUMBLE.|Kendrick Lamar", "Au DD|PNL", "God's Plan|Drake", "Tchikita|Jul", "Sapés comme jamais|Maître Gims", "Love the Way You Lie|Eminem", "Old Town Road|Lil Nas X", "Réseaux|Niska", "Can't Hold Us|Macklemore", "Désolé|Sexion d'Assaut", "On verra|Nekfeu"],
    rock: ["Do I Wanna Know?|Arctic Monkeys", "Radioactive|Imagine Dragons", "Believer|Imagine Dragons", "Take Me to Church|Hozier", "Lonely Boy|The Black Keys", "Stressed Out|Twenty One Pilots", "Paradise|Coldplay", "Somebody That I Used to Know|Gotye", "Feel It Still|Portugal. The Man", "Ho Hey|The Lumineers"],
    pop: ["Uptown Funk|Mark Ronson", "Happy|Pharrell Williams", "Rolling in the Deep|Adele", "Shape of You|Ed Sheeran", "Gangnam Style|PSY", "Shake It Off|Taylor Swift", "Call Me Maybe|Carly Rae Jepsen", "Roar|Katy Perry", "bad guy|Billie Eilish", "Shallow|Lady Gaga", "Can't Stop the Feeling|Justin Timberlake", "Sorry|Justin Bieber", "Blinding Lights|The Weeknd"],
    electro: ["Get Lucky|Daft Punk", "Wake Me Up|Avicii", "Levels|Avicii", "Lean On|Major Lazer", "Titanium|David Guetta", "Animals|Martin Garrix", "Party Rock Anthem|LMFAO", "This Girl|Kungs", "Prayer in C|Lilly Wood", "Faded|Alan Walker"],
    fr: ["Papaoutai|Stromae", "Formidable|Stromae", "Dernière danse|Indila", "Balance ton quoi|Angèle", "Je veux|Zaz", "Andalouse|Kendji Girac", "Christine|Christine and the Queens", "Avenir|Louane", "Djadja|Aya Nakamura", "Est-ce que tu m'aimes ?|Maître Gims", "Sur ma route|Black M"],
    latino: ["Despacito|Luis Fonsi", "Bailando|Enrique Iglesias", "Waka Waka|Shakira", "Mi Gente|J Balvin", "Danza Kuduro|Don Omar", "Havana|Camila Cabello", "Taki Taki|DJ Snake"] } },
  a20: { name: "Années 2020", styles: {
    rap: ["Bande organisée|13'Organisé", "Not Like Us|Kendrick Lamar", "INDUSTRY BABY|Lil Nas X", "Meuda|Tiakola", "SPIDER|GIMS", "Paint The Town Red|Doja Cat", "L'odeur de l'essence|Orelsan", "Jour meilleur|Orelsan", "DIE|Gazo", "First Class|Jack Harlow"],
    pop: ["Save Your Tears|The Weeknd", "Levitating|Dua Lipa", "As It Was|Harry Styles", "Flowers|Miley Cyrus", "good 4 u|Olivia Rodrigo", "Espresso|Sabrina Carpenter", "Anti-Hero|Taylor Swift", "Bad Habits|Ed Sheeran", "Easy on Me|Adele", "BIRDS OF A FEATHER|Billie Eilish", "APT.|ROSÉ", "Dynamite|BTS", "Beautiful Things|Benson Boone"],
    electro: ["I'm Good (Blue)|David Guetta", "Cold Heart|Elton John", "Head & Heart|Joel Corry", "Padam Padam|Kylie Minogue", "Houdini|Dua Lipa", "Pepas|Farruko", "The Business|Tiësto", "Prada|cassö"],
    fr: ["L'enfer|Stromae", "Santé|Stromae", "Bruxelles je t'aime|Angèle", "Mon amour|Slimane", "Voilà|Barbara Pravi", "La Quête|Orelsan", "Suavemente|Soolking", "Ceux qu'on était|Pierre Garnier", "Respire encore|Clara Luciani", "La Fièvre|Julien Doré"] } },
};
/* thèmes hors décennies */
const EXTRA = {
  noel: { name: "Noël", list: ["All I Want for Christmas Is You|Mariah Carey", "Last Christmas|Wham!", "Petit papa Noël|Tino Rossi", "Jingle Bell Rock|Bobby Helms", "Rockin' Around the Christmas Tree|Brenda Lee", "Let It Snow|Dean Martin", "Feliz Navidad|José Feliciano", "Happy Xmas (War Is Over)|John Lennon", "Santa Tell Me|Ariana Grande", "White Christmas|Bing Crosby", "Driving Home for Christmas|Chris Rea", "Santa Claus Is Comin' to Town|The Jackson 5", "Do They Know It's Christmas?|Band Aid", "Merry Christmas Everyone|Shakin' Stevens"] },
  film: { name: "Films", list: ["Ghostbusters|Ray Parker Jr.", "(I've Had) The Time of My Life|Bill Medley", "Skyfall|Adele", "I Don't Want to Miss a Thing|Aerosmith", "Footloose|Kenny Loggins", "The Power of Love|Huey Lewis", "Don't You (Forget About Me)|Simple Minds", "Danger Zone|Kenny Loggins", "Let It Go|Idina Menzel", "Libérée, délivrée|Anaïs Delva"] },
  reggae: { name: "Reggae et soleil", list: ["Could You Be Loved|Bob Marley", "Three Little Birds|Bob Marley", "Is This Love|Bob Marley", "Red Red Wine|UB40", "Sunshine Reggae|Laid Back", "Sweat (A La La La La Long)|Inner Circle", "I Can See Clearly Now|Jimmy Cliff", "Bamboléo|Gipsy Kings", "Lambada|Kaoma", "La Camisa Negra|Juanes", "Zouk la sé sel médikaman nou ni|Kassav'"] },
  mix: { name: "Au hasard", list: null },
};
/* identifiants : "a90-rap" (une case), "a90" (toute la décennie), "noel"… */
const inDecade = (d) => Object.values(MUSIC[d].styles).flat();
const ALLSONGS = [...new Set(Object.keys(MUSIC).flatMap(inDecade).concat(Object.values(EXTRA).flatMap((x) => x.list || [])))];
function SONGS(id) {
  const [d, s] = String(id).split("-");
  if (EXTRA[d]) return EXTRA[d].list || ALLSONGS;
  if (!MUSIC[d]) return null;
  return s ? MUSIC[d].styles[s] || null : inDecade(d);
}
function themeName(id) {
  const [d, s] = String(id || "").split("-");
  return EXTRA[d] ? EXTRA[d].name : MUSIC[d] ? (s ? STYLES[s] + " " + MUSIC[d].name.toLowerCase() : MUSIC[d].name) : "";
}
