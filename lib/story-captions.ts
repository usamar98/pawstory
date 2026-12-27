import { translated, type Locale, type Translations } from "./core";
import type { ConceptId } from "./occasion-films";

// One line per six-second beat, matching the recordings in public/teasers/voice.
const stories = {
  "cake": [
    "The cake was ready. Or so they thought.|I counted the candles twice.|Something important was missing.|I pressed my paw into a little ball of icing.|Now you knew who made your birthday cake.",
    "Die Torte war fertig. Dachten sie jedenfalls.|Ich zählte die Kerzen zweimal.|Etwas Wichtiges fehlte noch.|Ich drückte meine Pfote in eine Kugel aus Zuckerguss.|Jetzt wusstest du, wer deine Torte gebacken hatte.",
    "Le gâteau était prêt. Enfin, à les entendre.|J’ai compté les bougies deux fois.|Il manquait un détail important.|J’ai posé ma patte sur une boule de pâte à sucre.|Tu savais enfin qui avait fait ton gâteau.",
    "O bolo estava pronto. Pelo menos, era o que diziam.|Contei as velas duas vezes.|Faltava um detalhe importante.|Marquei uma bolinha de glacê com a pata.|Agora você sabia quem fez o seu bolo.",
    "El pastel estaba listo. O eso creían.|Conté las velas dos veces.|Faltaba un detalle importante.|Dejé mi huella en una bolita de azúcar.|Ahora ya sabías quién hizo tu pastel."
  ],
  "balloon": [
    "A balloon slipped out of your hand.|I chased its string around the corner.|Then I heard a very loud whisper.|Everyone was hiding behind the balloons!|I brought you back just in time for your surprise.",
    "Ein Ballon glitt dir aus der Hand.|Ich folgte der Schnur um die Ecke.|Da hörte ich ein ziemlich lautes Flüstern.|Alle versteckten sich hinter den Ballons!|Ich holte dich gerade noch rechtzeitig zur Überraschung.",
    "Un ballon a glissé de ta main.|J’ai suivi sa ficelle au coin de la rue.|J’ai entendu quelqu’un chuchoter très fort.|Tout le monde se cachait derrière les ballons !|Vite, je suis venu te chercher pour la surprise.",
    "Um balão escapou da sua mão.|Segui o barbante até a esquina.|Ouvi alguém cochichando bem alto.|Todo mundo se escondia atrás dos balões!|Corri para buscar você a tempo da surpresa.",
    "Se te escapó un globo.|Seguí el hilo hasta la esquina.|Oí un susurro demasiado fuerte.|¡Todos se escondían tras los globos!|Volví a buscarte justo a tiempo para la sorpresa."
  ],
  "gift": [
    "I wanted to give you my favorite toy.|The paper was easy. The bow was trouble.|One loop caught my paw. Then another.|You opened the box and laughed.|I’d wrapped myself up for you.",
    "Ich wollte dir mein Lieblingsspielzeug schenken.|Das Papier war leicht. Die Schleife war schwierig.|Erst hing eine Pfote fest. Dann die andere.|Du hast die Schachtel geöffnet und gelacht.|Ich hatte mich selbst für dich eingepackt.",
    "Je voulais t’offrir mon jouet préféré.|Le papier, facile. Le ruban, quelle histoire !|Une patte prise dans le nœud. Puis deux.|Tu as ouvert la boîte en riant.|Le cadeau, finalement, c’était moi.",
    "Queria dar meu brinquedo favorito para você.|O papel foi fácil. O laço deu trabalho.|Uma pata ficou presa. Depois a outra.|Você abriu a caixa e caiu na risada.|Acabei embrulhando a mim mesmo.",
    "Quería regalarte mi juguete favorito.|El papel fue fácil. El lazo, un desastre.|Se me enredó una pata. Luego la otra.|Abriste la caja y te reíste.|¡Al final el regalo era yo!"
  ],
  "candle": [
    "You made a wish with your eyes closed.|A tiny light slipped into the garden.|I followed it from flower to flower.|Suddenly the whole garden lit up.|There stood every friend you’d wished for.",
    "Du hast dir mit geschlossenen Augen etwas gewünscht.|Ein Licht huschte in den Garten.|Ich folgte ihm von Blüte zu Blüte.|Plötzlich leuchtete der ganze Garten.|Da waren alle Freunde, die du dir gewünscht hattest.",
    "Tu as fermé les yeux pour faire un vœu.|Une lueur a filé au jardin.|Je l’ai suivie de fleur en fleur.|Tout le jardin s’est illuminé.|Tes amis étaient là, comme tu l’avais souhaité.",
    "De olhos fechados, você fez um pedido.|Uma luzinha escapou para o jardim.|Fui atrás dela, de flor em flor.|De repente, o jardim inteiro se iluminou.|Seus amigos estavam ali, como você pediu.",
    "Cerraste los ojos para pedir un deseo.|Una lucecita escapó al jardín.|La seguí de flor en flor.|De pronto, todo el jardín se iluminó.|Allí estaban tus amigos, tal como habías deseado."
  ],
  "hat": [
    "They gave me a paper crown.|I could choose any seat at the party.|The best one was right beside the cake.|But my smallest friend couldn’t see.|My first royal order? A chair for two.",
    "Sie gaben mir eine Papierkrone.|Ich durfte mir einen Platz aussuchen.|Der beste war direkt neben der Torte.|Aber mein kleinster Freund sah nichts.|Mein erster Befehl? Ein Stuhl für zwei!",
    "On m’a offert une couronne en papier.|Je pouvais choisir ma place à la fête.|La meilleure était près du gâteau.|Mais mon petit copain ne voyait rien.|Mon premier décret ? Une chaise pour deux !",
    "Ganhei uma coroa de papel.|Podia escolher qualquer lugar na festa.|O melhor era ao lado do bolo.|Mas meu amiguinho não via nada.|Minha primeira ordem real? Uma cadeira para dois!",
    "Me dieron una corona de papel.|Podía elegir mi sitio en la fiesta.|El mejor estaba junto al pastel.|Pero mi amigo más pequeño no veía nada.|¿Mi primera orden real? ¡Una silla para dos!"
  ],
  "confetti": [
    "Pop! A shower of colors scared me.|One little piece stuck to my paw.|I shook it off with a funny step.|Everyone copied me, even Grandpa.|That’s how I led my first parade.",
    "Peng! Ein bunter Schauer erschreckte mich.|Ein Schnipsel klebte an meiner Pfote.|Ich schüttelte ihn mit einem Tanzschritt ab.|Alle machten mit, sogar Opa.|So führte ich meinen ersten Festzug an.",
    "Boum ! Une pluie de couleurs m’a fait peur.|Un confetti collait à ma patte.|J’ai fait un pas de danse pour l’enlever.|Tout le monde m’a imité, même papi.|Et voilà mon premier défilé !",
    "Pum! Uma chuva de cores me assustou.|Um confete grudou na minha pata.|Sacudi a pata num passo de dança.|Todo mundo imitou, até o vovô.|E assim puxei meu primeiro desfile.",
    "¡Pum! Me asustó una lluvia de colores.|Un papelito se pegó a mi pata.|Me lo quité con un paso de baile.|Todos me imitaron, hasta el abuelo.|Así empezó mi primer desfile."
  ],
  "butterfly": [
    "Remember our quiet path through the trees?|A golden butterfly kept waiting for me.|Each time I reached out, it flew ahead.|At the last flower, it waited for us both.|I walk that path with you on golden days.",
    "Weißt du noch, unser stiller Waldweg?|Ein goldener Schmetterling wartete auf mich.|Bei jeder Berührung flog er ein Stück weiter.|An der letzten Blume wartete er auf uns beide.|An goldenen Tagen gehe ich dort mit dir.",
    "Tu te souviens de notre petit sentier ?|Un papillon doré m’attendait.|À chaque approche, il repartait un peu plus loin.|À la dernière fleur, il nous a attendus tous les deux.|Les jours dorés, je marche encore avec toi.",
    "Lembra da nossa trilha entre as árvores?|Uma borboleta dourada me esperava.|Quando eu chegava perto, ela voava mais adiante.|Na última flor, esperou por nós dois.|Nos dias dourados, ainda caminho com você.",
    "¿Recuerdas nuestro sendero entre los árboles?|Una mariposa dorada me esperaba.|Al acercarme, volaba un poco más lejos.|En la última flor nos esperó a los dos.|En los días dorados aún camino contigo."
  ],
  "stars": [
    "That night you forgot your blanket.|I squeezed in close to keep you warm.|You counted stars. I counted your heartbeats.|We both fell asleep before a hundred.|Look up tonight. I saved you a star.",
    "An dem Abend hattest du deine Decke vergessen.|Ich kuschelte mich an dich, damit dir warm wurde.|Du zähltest Sterne. Ich zählte deine Herzschläge.|Vor hundert schliefen wir beide ein.|Schau heute hoch. Ein Stern ist für dich.",
    "Ce soir-là, tu avais oublié ta couverture.|Je me suis blotti contre toi pour te réchauffer.|Tu comptais les étoiles. Moi, les battements de ton cœur.|On s’est endormis avant cent.|Lève les yeux. Je t’ai gardé une étoile.",
    "Naquela noite, você esqueceu o cobertor.|Cheguei bem perto para aquecer você.|Você contou estrelas. Eu, as batidas do seu coração.|Dormimos antes de chegar a cem.|Olhe para cima. Guardei uma estrela para você.",
    "Esa noche olvidaste tu manta.|Me acurruqué a tu lado para darte calor.|Tú contabas estrellas. Yo, tus latidos.|Nos dormimos antes de llegar a cien.|Mira al cielo. Te guardé una estrella."
  ],
  "flower": [
    "We raced through the wildflowers after breakfast.|One little bloom caught in my fur.|I carried it all the way home.|You pressed it inside your favorite book.|Open that page. We can run again.",
    "Nach dem Frühstück rannten wir durch die Blumenwiese.|Eine kleine Blüte blieb in meinem Fell hängen.|Ich trug sie bis nach Hause.|Du hast sie in deinem Lieblingsbuch gepresst.|Schlag die Seite auf. Wir laufen wieder los.",
    "Après le petit déjeuner, on courait dans les fleurs.|Une petite fleur s’est accrochée à mon pelage.|Je l’ai portée jusqu’à la maison.|Tu l’as glissée dans ton livre préféré.|Ouvre cette page. On repart en courant.",
    "Depois do café, corremos entre as flores.|Uma florzinha ficou presa no meu pelo.|Levei a flor até em casa.|Você a guardou no seu livro favorito.|Abra aquela página. Vamos correr de novo.",
    "Después del desayuno corrimos entre las flores.|Una florecita se quedó en mi pelo.|La llevé hasta casa.|La guardaste en tu libro favorito.|Abre esa página. Volvamos a correr."
  ],
  "rainbow": [
    "Do you remember how hard it rained?|We hid together until the sky cleared.|You looked up to find the rainbow.|I found a second one in a puddle.|One for you, and one for me.",
    "Weißt du noch, wie sehr es geregnet hat?|Wir suchten Schutz, bis der Himmel aufklarte.|Du hast oben nach dem Regenbogen gesucht.|Ich fand einen zweiten in einer Pfütze.|Einen für dich und einen für mich.",
    "Tu te souviens de cette grosse averse ?|On s’est abrités en attendant l’éclaircie.|Tu cherchais un arc-en-ciel dans le ciel.|J’en ai trouvé un autre dans une flaque.|Un pour toi et un pour moi.",
    "Lembra daquela chuva forte?|Ficamos juntos até o céu abrir.|Você procurou o arco-íris lá em cima.|Achei outro numa poça de água.|Um para você e outro para mim.",
    "¿Recuerdas cuánto llovía?|Nos refugiamos hasta que se despejó el cielo.|Buscaste el arcoíris en lo alto.|Yo encontré otro en un charco.|Uno para ti y otro para mí."
  ],
  "sunset": [
    "You always saved me the warmest spot.|Right beside you, facing the last light.|One evening, you asked me to stay a little longer.|So we waited for the very first star.|That’s where I’ll meet you at sunset.",
    "Du hast mir immer den wärmsten Platz freigehalten.|Neben dir, im letzten Sonnenlicht.|Eines Abends sollte ich noch etwas bleiben.|Wir warteten auf den allerersten Stern.|Dort treffen wir uns, wenn die Sonne untergeht.",
    "Tu me gardais toujours la place la plus chaude.|Tout près de toi, face au soleil couchant.|Un soir, tu m’as demandé de rester encore un peu.|On a attendu la première étoile.|Au coucher du soleil, je t’y retrouve.",
    "Você sempre guardava o lugar mais quentinho.|Ao seu lado, nos últimos raios de sol.|Uma tarde, você pediu que eu ficasse mais um pouco.|Esperamos a primeira estrela aparecer.|É ali que encontro você ao pôr do sol.",
    "Siempre me guardabas el sitio más cálido.|A tu lado, bajo los últimos rayos de sol.|Una tarde me pediste que me quedara un poco más.|Esperamos hasta ver la primera estrella.|Allí te espero al atardecer."
  ],
  "heart": [
    "Every morning, you held out your hand.|I put my paw there before you even asked.|One day you brought some soft clay.|We pressed our prints side by side.|You can still hold my paw every morning.",
    "Jeden Morgen hast du mir die Hand gereicht.|Schon lag meine Pfote darin.|Eines Tages brachtest du weichen Ton mit.|Wir hinterließen zwei Abdrücke nebeneinander.|So kannst du meine Pfote jeden Morgen halten.",
    "Chaque matin, tu me tendais la main.|J’y posais ma patte sans attendre.|Un jour, tu as apporté de l’argile toute douce.|On y a laissé nos empreintes côte à côte.|Chaque matin, tu peux encore tenir ma patte.",
    "Toda manhã, você estendia a mão.|Eu já colocava a pata antes de você pedir.|Um dia você trouxe argila macia.|Deixamos nossas marcas lado a lado.|Ainda dá para segurar minha pata toda manhã.",
    "Cada mañana me tendías la mano.|Te daba la pata sin que me lo pidieras.|Un día trajiste arcilla blanda.|Dejamos nuestras huellas una junto a la otra.|Aún puedes darme la mano cada mañana."
  ],
  "home": [
    "On our first day, I kept my distance.|You sat down and let me decide.|I took one step. Then I stopped.|You waited through a whole afternoon.|By sunset, my chin was in your hand.",
    "Am ersten Tag hielt ich Abstand.|Du hast dich hingesetzt und mir die Wahl gelassen.|Ein Schritt. Dann blieb ich stehen.|Du hast den ganzen Nachmittag gewartet.|Am Abend lag mein Kinn in deiner Hand.",
    "Le premier jour, je gardais mes distances.|Tu m’as laissé le temps de choisir.|Un petit pas. Puis une pause.|Tu as attendu tout l’après-midi.|Le soir, mon menton reposait dans ta main.",
    "No primeiro dia, fiquei de longe.|Você se sentou e me deixou escolher.|Dei um passo. Depois parei.|Você esperou a tarde inteira.|Ao anoitecer, meu queixo descansava na sua mão.",
    "El primer día me quedé a distancia.|Te sentaste y me dejaste elegir.|Di un paso. Luego me detuve.|Esperaste toda la tarde.|Al anochecer ya apoyaba la cabeza en tu mano."
  ],
  "key": [
    "A little key jingled in your pocket.|Behind that door, everything smelled new.|I searched every corner for something familiar.|There was your old sweater, folded just for me.|Now I listen for that key every evening.",
    "Ein kleiner Schlüssel klimperte in deiner Tasche.|Hinter der Tür roch alles neu.|Ich suchte in jeder Ecke nach etwas Vertrautem.|Da lag dein alter Pulli, extra für mich.|Seitdem lausche ich jeden Abend auf den Schlüssel.",
    "Une clé tintait dans ta poche.|Derrière la porte, toutes les odeurs étaient nouvelles.|Je cherchais un parfum familier dans chaque recoin.|Ton vieux pull était là, plié pour moi.|Chaque soir, j’attends le bruit de ta clé.",
    "Uma chave tilintou no seu bolso.|Atrás da porta, tudo tinha cheiro de novo.|Procurei um cheiro conhecido em cada canto.|Lá estava sua blusa velha, dobrada para mim.|Toda noite, espero o som daquela chave.",
    "Una llave sonó en tu bolsillo.|Al abrir la puerta, todo olía a nuevo.|Busqué un olor familiar en cada rincón.|Allí estaba tu ropa, doblada para mí.|Ahora espero el sonido de esa llave cada noche."
  ],
  "ball": [
    "Neither of us knew how to say hello.|Then your ball rolled over to me.|I held it still for a moment.|One little push sent it back to you.|We’ve been saying hello like that ever since.",
    "Wir wussten beide nicht, wie man Hallo sagt.|Da rollte dein Ball zu mir.|Ich hielt ihn einen Moment fest.|Ein kleiner Schubs, und er war wieder bei dir.|Seitdem begrüßen wir uns immer so.",
    "On ne savait pas comment se dire bonjour.|Ta balle a roulé jusqu’à moi.|Je l’ai gardée un petit instant.|Une pichenette, et la voilà de retour chez toi.|Depuis, c’est notre façon de nous dire bonjour.",
    "A gente não sabia como dizer oi.|Sua bolinha rolou até mim.|Segurei a bola por um instante.|Com um toque, mandei a bola de volta.|Até hoje é assim que a gente diz oi.",
    "No sabíamos cómo saludarnos.|Tu pelota rodó hasta mí.|La sujeté un instante.|Con un empujoncito te la devolví.|Desde entonces nos saludamos así."
  ],
  "map": [
    "One year today since you took me home.|We went back to the place we met.|The leaves had covered every turn.|Then you whistled our little tune.|I could find my way to you anywhere.",
    "Heute vor einem Jahr kam ich zu dir.|Wir gingen zurück zu unserem ersten Treffpunkt.|Unter dem Laub war kein Weg zu sehen.|Da hast du unser Lied gepfiffen.|Zu dir finde ich überall den Weg.",
    "Il y a un an, tu m’as adopté.|On a retrouvé le lieu de notre rencontre.|Les feuilles cachaient tous les chemins.|Puis tu as sifflé notre petit air.|Je te retrouverais n’importe où.",
    "Hoje faz um ano que você me adotou.|Voltamos ao lugar onde nos conhecemos.|As folhas cobriam o caminho.|Aí você assobiou nossa melodia.|Eu encontraria você em qualquer lugar.",
    "Hoy hace un año que me adoptaste.|Volvimos al lugar donde nos conocimos.|Las hojas cubrían el camino.|Entonces silbaste nuestra melodía.|Te encontraría en cualquier parte."
  ],
  "ribbon": [
    "My first present made a tiny sound.|A silver tag with a word on it.|You said that word and opened your arms.|I ran straight into them.|That’s how I learned my name.",
    "Mein erstes Geschenk klingelte ganz leise.|Ein silberner Anhänger mit einem Wort.|Du sagtest das Wort und breitetest die Arme aus.|Ich lief direkt hinein.|So habe ich meinen Namen gelernt.",
    "Mon premier cadeau tintait doucement.|Une médaille gravée d’un seul mot.|Tu as prononcé ce mot en ouvrant les bras.|Je m’y suis précipité.|Voilà comment j’ai appris mon nom.",
    "Meu primeiro presente fazia um som baixinho.|Uma plaquinha de prata com uma palavra.|Você disse a palavra e abriu os braços.|Corri para o seu abraço.|Foi assim que aprendi meu nome.",
    "Mi primer regalo sonaba al moverse.|Una placa de plata con una palabra.|Dijiste esa palabra y abriste los brazos.|Corrí a abrazarte.|Así aprendí mi nombre."
  ],
  "sun": [
    "My first morning here, I followed the sun.|It showed me a window and a quiet corner.|I tried every warm spot I could find.|When the light moved on, I stayed.|I’d found the warmest place beside you.",
    "Am ersten Morgen folgte ich der Sonne.|Sie zeigte mir ein Fenster und eine stille Ecke.|Ich probierte jeden warmen Platz aus.|Die Sonne zog weiter. Ich blieb.|Neben dir war es am wärmsten.",
    "Le premier matin, j’ai suivi le soleil.|Il m’a montré une fenêtre et un coin tranquille.|J’ai essayé chaque endroit douillet.|Le soleil est parti. Moi, je suis resté.|C’est contre toi qu’il faisait le plus chaud.",
    "Na primeira manhã, segui o sol.|Ele me mostrou uma janela e um canto tranquilo.|Experimentei cada lugar quentinho.|O sol foi embora. Eu fiquei.|O melhor lugar era ao seu lado.",
    "La primera mañana seguí al sol.|Me enseñó una ventana y un rincón tranquilo.|Probé cada sitio cálido que encontré.|El sol se fue. Yo me quedé.|El lugar más cálido estaba a tu lado."
  ],
  "letter": [
    "I’ve written you a letter about our mornings.|You always ask why I wait by the door.|Breakfast can wait. So can my toys.|I’m listening for the sound of your steps.|That little dance means you’re home.",
    "Ich habe dir einen Brief über unsere Morgen geschrieben.|Du fragst, warum ich an der Tür warte.|Frühstück und Spielzeug können warten.|Ich lausche auf deine Schritte.|Mein kleiner Tanz heißt, du bist wieder da.",
    "Je t’ai écrit une lettre sur nos matins.|Tu me demandes pourquoi j’attends à la porte.|Mon repas et mes jouets peuvent attendre.|J’écoute le bruit de tes pas.|Ma petite danse veut dire que tu es là.",
    "Escrevi uma carta sobre nossas manhãs.|Você pergunta por que espero na porta.|A comida e os brinquedos podem esperar.|Quero ouvir o som dos seus passos.|Minha dancinha quer dizer que você chegou.",
    "Te escribí una carta sobre nuestras mañanas.|Siempre preguntas por qué espero en la puerta.|El desayuno y mis juguetes pueden esperar.|Quiero oír tus pasos.|Mi bailecito significa que ya estás en casa."
  ],
  "duck": [
    "A little squeak stopped me in my tracks.|One duckling had lost its family.|I heard a quack across the meadow.|I walked slowly so tiny feet could keep up.|At the pond, a whole family squeaked back.",
    "Ein Piepsen ließ mich stehen bleiben.|Ein Entenküken hatte seine Familie verloren.|Von der anderen Seite der Wiese kam ein Quaken.|Ich ging langsam, damit das Küken mitkam.|Am Teich piepste die ganze Familie zurück.",
    "Un petit cri m’a fait arrêter net.|Un caneton avait perdu sa famille.|Un coin-coin venait de l’autre côté du pré.|J’ai ralenti pour que ses petites pattes me suivent.|À la mare, toute sa famille a répondu.",
    "Um piado me fez parar.|Um patinho tinha perdido a família.|Ouvi um grasnado do outro lado do campo.|Andei devagar para as patinhas me acompanharem.|Na lagoa, a família inteira respondeu.",
    "Un pequeño chillido me hizo parar.|Un patito había perdido a su familia.|Oí un graznido al otro lado del campo.|Caminé despacio para que pudiera seguirme.|En el estanque le contestó toda su familia."
  ],
  "kite": [
    "Your kite broke free in the wind.|You ran until the string slipped away.|I saw its tail dip toward the grass.|One leap. One paw. Got it!|This time we held the string together.",
    "Dein Drachen riss sich im Wind los.|Du ranntest, doch die Schnur war weg.|Sein Schwanz streifte fast das Gras.|Ein Sprung. Eine Pfote. Erwischt!|Diesmal hielten wir die Schnur zusammen.",
    "Ton cerf-volant s’est échappé.|Tu as couru, mais le fil a glissé.|Sa queue a frôlé l’herbe.|Un bond, une patte. Je le tiens !|Cette fois, on a tenu le fil ensemble.",
    "O vento levou sua pipa.|Você correu, mas a linha escapou.|Vi a rabiola quase tocar a grama.|Um pulo, uma pata. Peguei!|Dessa vez seguramos a linha juntos.",
    "El viento se llevó tu cometa.|Corriste, pero se te escapó el hilo.|Vi la cola rozar la hierba.|Un salto, una pata. ¡La tengo!|Esta vez sujetamos el hilo juntos."
  ],
  "bubble": [
    "Bath time. I had my escape planned.|Then a tiny face appeared in a bubble.|I tilted my head. So did the face.|I tapped it and a hundred more appeared.|Could we have another bath tomorrow?",
    "Badezeit. Mein Fluchtplan stand schon fest.|Da sah ich ein Gesicht in einer Seifenblase.|Ich legte den Kopf schief. Es auch.|Ein Stups, und hundert neue Gesichter waren da.|Baden wir morgen wieder?",
    "Le bain. J’avais déjà prévu de filer.|Un petit visage est apparu dans une bulle.|J’ai penché la tête. Lui aussi.|Un coup de patte et cent autres sont apparus.|On reprend un bain demain ?",
    "Hora do banho. Eu já planejava a fuga.|Um rostinho apareceu numa bolha de sabão.|Inclinei a cabeça. Ele também.|Dei um toque e apareceram mais cem.|Amanhã tem banho de novo?",
    "Hora del baño. Ya tenía un plan de fuga.|Una carita apareció en una burbuja.|Incliné la cabeza. La carita también.|La toqué y aparecieron cien más.|¿Mañana podemos repetir el baño?"
  ],
  "leaf": [
    "One leaf refused to sit still.|I took a step. It slid away.|I jumped. It twirled above my head.|Then the wind stopped and I bowed.|My dance partner landed on my nose.",
    "Ein Blatt wollte einfach nicht stillhalten.|Ich machte einen Schritt. Es glitt davon.|Ich sprang. Es wirbelte über meinem Kopf.|Der Wind legte sich und ich verbeugte mich.|Mein Tanzpartner landete auf meiner Nase.",
    "Une feuille ne tenait pas en place.|Un pas vers elle, et elle glissait plus loin.|Je sautais. Elle tournait au-dessus de moi.|Le vent est tombé. J’ai salué.|Ma partenaire de danse a atterri sur mon nez.",
    "Uma folha não parava quieta.|Dei um passo. Ela saiu deslizando.|Pulei. Ela rodopiou sobre minha cabeça.|O vento parou e eu fiz uma reverência.|Minha parceira de dança pousou no meu nariz.",
    "Una hoja no quería quedarse quieta.|Di un paso y se alejó.|Salté y dio una vuelta sobre mi cabeza.|Paró el viento e hice una reverencia.|Mi pareja de baile aterrizó en mi nariz."
  ],
  "bone": [
    "My favorite toy vanished before lunch.|I opened a case. First clue, a thread.|It led straight to a suspicious cushion.|Underneath it, I found the missing toy.|Case closed. Now, where did I leave lunch?",
    "Vor dem Mittagessen verschwand mein Lieblingsspielzeug.|Mein erster Fall. Erste Spur, ein Faden.|Er führte zu einem verdächtigen Kissen.|Darunter fand ich mein Spielzeug.|Fall gelöst. Wo ist jetzt mein Mittagessen?",
    "Mon jouet préféré a disparu avant le déjeuner.|Première enquête. Premier indice, un fil.|Il menait à un coussin suspect.|Et dessous, mon jouet disparu !|Affaire classée. Où est passé mon déjeuner ?",
    "Meu brinquedo sumiu antes do almoço.|Abri uma investigação. A primeira pista era um fio.|Ele levava a uma almofada suspeita.|Embaixo dela achei meu brinquedo.|Caso encerrado. Agora, cadê meu almoço?",
    "Mi juguete favorito desapareció antes de comer.|Abrí una investigación. Primera pista, un hilo.|Llevaba a un cojín sospechoso.|Debajo encontré mi juguete.|Caso cerrado. Y ahora, ¿dónde está mi comida?"
  ],
  "pumpkin": [
    "Our smiling pumpkin rolled off the step.|I followed a trail of tiny seeds.|Someone was giggling under the leaves.|Three little hedgehogs had moved in!|We left their porch light on all night.",
    "Unser grinsender Kürbis rollte die Stufe hinunter.|Ich folgte einer Spur aus Kernen.|Unter den Blättern kicherte jemand.|Drei kleine Igel waren eingezogen!|Ihr Licht brannte die ganze Nacht.",
    "Notre citrouille souriante a dévalé la marche.|J’ai suivi une piste de petites graines.|Quelqu’un riait sous les feuilles.|Trois petits hérissons avaient emménagé !|On a laissé leur veilleuse toute la nuit.",
    "Nossa abóbora sorridente rolou escada abaixo.|Segui o rastro de sementes.|Alguém ria embaixo das folhas.|Três ouriços fizeram dela uma casa!|Deixamos a luz acesa a noite toda.",
    "Nuestra calabaza sonriente bajó rodando.|Seguí un rastro de semillas.|Alguien se reía bajo las hojas.|¡Tres erizos se habían mudado a la calabaza!|Les dejamos la luz encendida toda la noche."
  ],
  "ghost": [
    "The tiniest ghost was hiding from Halloween.|He’d lost his friends in the garden.|I showed him how to call out softly.|One little boo. Then ten boos back!|We walked to the party together.",
    "Ein winziger Geist versteckte sich an Halloween.|Er hatte seine Freunde im Garten verloren.|Ich zeigte ihm, wie man leise ruft.|Ein kleines Buh. Zehn Buhs als Antwort!|Wir gingen gemeinsam zur Feier.",
    "Un tout petit fantôme se cachait pour Halloween.|Il avait perdu ses amis dans le jardin.|Je lui ai montré comment les appeler tout bas.|Un petit bouh. Dix autres en réponse !|On est allés à la fête ensemble.",
    "Um fantasminha se escondia no Halloween.|Tinha perdido os amigos no jardim.|Ensinei a chamar por eles bem baixinho.|Um pequeno susto. Dez sustos de volta!|Fomos juntos para a festa.",
    "Un fantasmita se escondía en Halloween.|Había perdido a sus amigos en el jardín.|Le enseñé a llamarlos en voz baja.|Un pequeño susto. ¡Y diez de vuelta!|Fuimos juntos a la fiesta."
  ],
  "witch": [
    "I tried on a witch’s hat.|Every pumpkin floated up to the ceiling.|I tried every spell I knew.|Then a feather tickled my nose. Achoo!|Everything came down. Except the hat.",
    "Ich probierte einen Hexenhut an.|Alle Kürbisse schwebten an die Decke.|Ich versuchte jeden Zauberspruch.|Eine Feder kitzelte meine Nase. Hatschi!|Alles kam herunter. Außer dem Hut.",
    "J’ai essayé un chapeau de sorcière.|Les citrouilles se sont envolées au plafond.|J’ai tenté tous mes sorts.|Une plume m’a chatouillé le nez. Atchoum !|Tout est retombé. Sauf le chapeau.",
    "Experimentei um chapéu de bruxa.|Todas as abóboras flutuaram até o teto.|Tentei todos os feitiços que conhecia.|Uma pena fez cócegas no meu nariz. Atchim!|Tudo desceu. Menos o chapéu.",
    "Me probé un sombrero de bruja.|Las calabazas flotaron hasta el techo.|Probé todos mis hechizos.|Una pluma me rozó la nariz. ¡Achís!|Todo bajó. Menos el sombrero."
  ],
  "bat": [
    "One little bat was afraid of the dark.|I promised to walk beneath her.|She flew as far as the first tree.|Then she flew ahead to light my way.|By moonrise, she was guiding me home.",
    "Eine kleine Fledermaus hatte Angst im Dunkeln.|Ich versprach, direkt unter ihr zu gehen.|Sie flog bis zum ersten Baum.|Dann flog sie voraus und zeigte mir den Weg.|Bei Mondaufgang führte sie mich nach Hause.",
    "Une petite chauve-souris avait peur du noir.|J’ai promis de marcher juste en dessous.|Elle a volé jusqu’au premier arbre.|Puis elle a pris les devants.|Au clair de lune, c’est elle qui me guidait.",
    "Uma morceguinha tinha medo do escuro.|Prometi caminhar logo abaixo dela.|Ela voou até a primeira árvore.|Depois tomou a frente para mostrar o caminho.|Ao luar, ela me guiou até em casa.",
    "Una pequeña murciélaga temía la oscuridad.|Prometí caminar justo debajo de ella.|Voló hasta el primer árbol.|Luego se adelantó para mostrarme el camino.|Al salir la luna, ella me guiaba a casa."
  ],
  "moon": [
    "A stripe of moonlight crossed my paws.|It drew a path right through the garden.|At the gate, I heard tiny footsteps.|Every costume in town was marching past!|I took my place at the front.",
    "Ein Mondstrahl fiel auf meine Pfoten.|Er malte einen Weg durch den Garten.|Am Tor hörte ich kleine Schritte.|Ein ganzer Kostümzug marschierte vorbei!|Ich stellte mich gleich an die Spitze.",
    "Un rayon de lune a caressé mes pattes.|Il traçait un chemin dans le jardin.|À la grille, j’ai entendu des petits pas.|Toute la ville défilait en costume !|J’ai pris la tête du défilé.",
    "Um raio de luar cruzou minhas patas.|Desenhou um caminho pelo jardim.|No portão, ouvi passinhos.|A cidade inteira desfilava fantasiada!|Fui direto para a frente do desfile.",
    "Un rayo de luna cruzó mis patas.|Dibujó un sendero por el jardín.|En la puerta oí unos pasitos.|¡Todo el pueblo desfilaba con disfraces!|Me puse al frente del desfile."
  ],
  "lantern": [
    "A lantern blinked twice for help.|Every turn led to the same pumpkin.|I marked each path with a paw print.|One turn left. There was the gate!|The little light blinked twice to say thanks.",
    "Eine Laterne blinkte zweimal um Hilfe.|Jeder Weg führte zum gleichen Kürbis.|Ich markierte jeden Weg mit einem Pfotenabdruck.|Noch eine Kurve. Da war das Tor!|Zum Dank blinkte die Laterne zweimal.",
    "Une lanterne clignotait pour demander de l’aide.|Chaque détour menait à la même citrouille.|J’ai marqué chaque passage d’une empreinte.|Un dernier virage. Voilà la sortie !|Deux petits éclats pour me dire merci.",
    "Uma lanterna piscou pedindo ajuda.|Todo caminho levava à mesma abóbora.|Marquei cada passagem com uma pegada.|Mais uma curva. Lá estava a saída!|A luz piscou duas vezes para agradecer.",
    "Un farol parpadeó pidiendo ayuda.|Cada vuelta llevaba a la misma calabaza.|Marqué cada camino con una huella.|Un último giro. ¡Allí estaba la salida!|Dos destellos para darme las gracias."
  ],
  "rocket": [
    "A star blinked the same message three times.|A tiny rocket was stranded far from home.|I found a loose wire beneath the seat.|One tap of my paw and the engines roared.|I waved until the rocket became a star.",
    "Ein Stern blinkte dreimal dieselbe Nachricht.|Eine kleine Rakete saß weit weg von zu Hause fest.|Unter dem Sitz fand ich ein loses Kabel.|Ein Pfotentipp und die Triebwerke brummten.|Ich winkte, bis die Rakete ein Stern war.",
    "Une étoile a clignoté trois fois.|Une petite fusée était en panne loin de chez elle.|Sous le siège, un fil s’était détaché.|Un coup de patte et les moteurs ont rugi.|J’ai salué la fusée jusqu’à la voir devenir étoile.",
    "Uma estrela repetiu a mesma mensagem três vezes.|Um foguete ficou parado longe de casa.|Achei um fio solto debaixo do banco.|Um toque da pata e o motor rugiu.|Acenei até o foguete virar uma estrela.",
    "Una estrella repitió tres veces su mensaje.|Un cohete se había quedado sin motor.|Encontré un cable suelto bajo el asiento.|Un toque de mi pata y rugió el motor.|Dije adiós hasta que el cohete se volvió estrella."
  ],
  "treasure": [
    "I found a map tucked inside a letter.|Three steps north. Turn at the tallest tree.|A ribbon poked out of the ground.|I dug up a box and lifted the lid.|My very first toy. You’d kept it all this time.",
    "In einem Brief fand ich eine Schatzkarte.|Drei Schritte nach Norden. Am höchsten Baum abbiegen.|Ein Band ragte aus der Erde.|Ich grub eine Kiste aus und öffnete sie.|Mein erstes Spielzeug! Du hattest es aufgehoben.",
    "Une carte se cachait dans une lettre.|Trois pas au nord. Tourner au plus grand arbre.|Un ruban dépassait de la terre.|J’ai déterré un coffre et soulevé le couvercle.|Mon premier jouet ! Tu l’avais gardé tout ce temps.",
    "Achei um mapa dentro de uma carta.|Três passos ao norte. Virar na árvore mais alta.|Uma fita saía do chão.|Desenterrei uma caixa e levantei a tampa.|Meu primeiro brinquedo! Você guardou esse tempo todo.",
    "Encontré un mapa dentro de una carta.|Tres pasos al norte. Girar junto al árbol más alto.|Una cinta asomaba de la tierra.|Desenterré una caja y levanté la tapa.|¡Mi primer juguete! Lo habías guardado todo este tiempo."
  ],
  "cape": [
    "A gust of wind stole my superhero cape.|Just then, I heard you crying.|How could I help without my powers?|I did what I always do. I reached for you.|You smiled. I never needed that cape.",
    "Der Wind schnappte sich meinen Superheldenumhang.|Da hörte ich dich weinen.|Wie sollte ich ohne Superkräfte helfen?|Wie immer streckte ich dir meine Pfote hin.|Du hast gelächelt. Den Umhang brauchte ich nie.",
    "Un coup de vent a emporté ma cape.|Juste à ce moment, je t’ai entendu pleurer.|Comment t’aider sans mes superpouvoirs ?|Comme toujours, je t’ai tendu la patte.|Tu as souri. Pas besoin de cape.",
    "Uma rajada levou minha capa de herói.|Foi quando ouvi seu choro.|Como ajudar sem meus superpoderes?|Fiz como sempre. Estendi a pata para você.|Você sorriu. Nunca precisei da capa.",
    "Una ráfaga se llevó mi capa de superhéroe.|Justo entonces te oí llorar.|¿Cómo ayudarte sin mis poderes?|Hice lo de siempre. Te tendí la pata.|Sonreíste. Nunca necesité aquella capa."
  ],
  "crown": [
    "I ruled the kingdom of the living room.|I had a crown and the softest throne.|But nobody came to sit beside me.|So I made a new rule. Everyone fits.|We’ve shared that seat ever since.",
    "Ich regierte das ganze Wohnzimmer.|Ich hatte eine Krone und den weichsten Thron.|Aber niemand setzte sich neben mich.|Meine neue Regel lautete, alle haben Platz.|Seitdem teilen wir uns den Thron.",
    "Je régnais sur tout le salon.|J’avais une couronne et un trône douillet.|Mais personne ne venait s’asseoir près de moi.|Nouvelle règle ! Il y a de la place pour tous.|Depuis, on partage le trône.",
    "Eu reinava na sala de estar.|Tinha uma coroa e o trono mais macio.|Mas ninguém sentava ao meu lado.|Criei uma regra. Tem lugar para todo mundo.|Desde então dividimos o trono.",
    "Yo reinaba en toda la sala.|Tenía una corona y un trono muy cómodo.|Pero nadie se sentaba a mi lado.|Puse una nueva regla. Aquí cabemos todos.|Desde entonces compartimos el trono."
  ],
  "boat": [
    "We folded a boat from a sheet of paper.|One little wave carried it away.|I raced ahead to the bend in the stream.|Just in time, I caught it with my paw.|We sent it sailing again, together.",
    "Wir falteten ein kleines Papierschiff.|Eine Welle trug es davon.|Ich rannte bis zur nächsten Flussbiegung.|Gerade noch erwischte ich es mit der Pfote.|Zusammen ließen wir es wieder schwimmen.",
    "On a plié un petit bateau en papier.|Une vague l’a emporté au loin.|J’ai couru jusqu’au virage du ruisseau.|Ma patte l’a rattrapé juste à temps.|Ensemble, on l’a remis à l’eau.",
    "Dobramos uma folha e fizemos um barquinho.|Uma onda levou o barco embora.|Corri até a curva do riacho.|Alcancei o barco com a pata bem a tempo.|Juntos, colocamos o barquinho na água outra vez.",
    "Hicimos un barquito de papel.|Una ola pequeña se lo llevó.|Corrí hasta la curva del arroyo.|Lo atrapé con la pata justo a tiempo.|Juntos lo pusimos a navegar de nuevo."
  ],
  "snow": [
    "Someone had crossed the garden before breakfast.|Tiny paw prints led into the snow.|I followed them until they suddenly stopped.|A little nose popped out beside me!|Two trails came home for breakfast.",
    "Vor dem Frühstück war jemand im Garten gewesen.|Kleine Pfotenabdrücke führten in den Schnee.|Ich folgte der Spur, bis sie plötzlich endete.|Neben mir tauchte eine kleine Nase auf!|Zwei Spuren führten zum Frühstück zurück.",
    "Quelqu’un avait traversé le jardin avant le petit déjeuner.|Des petites traces menaient dans la neige.|J’ai suivi la piste jusqu’à sa fin.|Un museau a surgi juste à côté de moi !|Deux pistes revenaient pour le petit déjeuner.",
    "Alguém cruzou o jardim antes do café.|Pegadinhas seguiam pela neve.|Fui atrás delas até sumirem de repente.|Um focinho apareceu bem do meu lado!|Duas trilhas voltaram para o café da manhã.",
    "Alguien cruzó el jardín antes del desayuno.|Unas huellas pequeñas se perdían en la nieve.|Seguí el rastro hasta que desapareció.|¡Un hocico asomó a mi lado!|Dos rastros volvieron a casa para desayunar."
  ]
} as const satisfies Record<ConceptId, Translations>;

export function storyCaptions(locale: Locale, id: ConceptId) {
  return translated(locale, stories[id]).split("|");
}
