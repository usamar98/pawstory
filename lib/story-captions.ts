import { translated, type Locale, type Translations } from "./core";
import type { Premiere } from "./occasion-films";

// Seconds from the first frame. Voice cues follow the onscreen action.
const tracks = {
  "one-more": [
    [0.35, ["I knew that whistle.","Dieses Pfeifen kannte ich.","Je connaissais ce coup de sifflet.","Eu conhecia aquele assobio.","Conocía ese silbido."]],
    [5.12, ["The red one sailed right over me.","Die rote Scheibe flog über mich hinweg.","Le disque rouge m’a filé au-dessus de la tête.","O disco vermelho passou por cima de mim.","El disco rojo me pasó por encima."]],
    [9.45, ["You still had the blue one.","Du hattest noch die blaue.","Il te restait le bleu.","Você ainda tinha o azul.","Todavía te quedaba el azul."]],
    [14.72, ["This time, I waited.","Diesmal wartete ich.","Cette fois, j’ai attendu.","Dessa vez, eu esperei.","Esta vez esperé."]],
    [18.45, ["Now!","Jetzt!","Maintenant !","Agora!","¡Ahora!"]],
    [23.46, ["Four paws down. Still mine.","Alle vier Pfoten am Boden. Fest im Maul.","Quatre pattes au sol. Le disque est à moi.","Quatro patas no chão. E o disco é meu.","Cuatro patas en el suelo. Y el disco es mío."]],
    [27.47, ["One more?","Noch mal?","Encore une fois ?","Mais uma vez?","¿Otra vez?"]],
  ],
  "pinkie-promise": [
    [0.34, ["Every Sunday, we made a deal.","Jeden Sonntag hatten wir eine Abmachung.","Tous les dimanches, on faisait un marché.","Todo domingo a gente fazia um trato.","Cada domingo hacíamos un trato."]],
    [4.95, ["You brought my favorite tennis ball.","Du brachtest den Ball mit.","Tu apportais la balle.","Você trazia a bola.","Tú traías la pelota."]],
    [8.66, ["I brought the splash.","Ich sorgte für die Spritzer.","Et moi, je t’éclaboussais.","Eu fazia a água espirrar.","Yo ponía los chapuzones."]],
    [14.52, ["Even when the current tried to keep it…","Selbst wenn die Strömung ihn festhalten wollte …","Même quand le courant voulait la garder…","Mesmo quando a correnteza queria ficar com ela…","Aunque la corriente se la quisiera llevar…"]],
    [18.92, ["I always found it.","Ich fand ihn immer.","Je la retrouvais toujours.","Eu sempre achava a bola.","Siempre la encontraba."]],
    [22.05, ["Then we shook on next Sunday.","Dann gaben wir uns die Pfote fürs nächste Mal.","On se donnait la patte pour dimanche prochain.","Depois, a gente combinava o próximo domingo.","Y sellábamos el trato para el próximo domingo."]],
    [27.11, ["Same place. You and me.","Gleicher Ort. Du und ich.","Même endroit. Toi et moi.","Mesmo lugar. Eu e você.","Mismo sitio. Tú y yo."]],
  ],
  "last-treat": [
    [0.45, ["I can sit. I can shake.","Sitz und Pfote kann ich.","Assis, donne la patte… facile.","Sei sentar e dar a pata.","Sé sentarme y dar la pata."]],
    [4.52, ["Then came the hardest trick.","Dann kam der schwerste Trick.","Puis est venu le tour le plus difficile.","Aí veio o truque mais difícil.","Entonces llegó el truco más difícil."]],
    [8.82, ["Wait.","Warten.","Attendre.","Esperar.","Esperar."]],
    [11.3, ["With cake right under my nose.","Mit einer Torte direkt vor der Nase.","Avec un gâteau sous le nez.","Com um bolo bem na frente do meu focinho.","Con un pastel delante del hocico.","Con una tarta delante del hocico."]],
    [16.54, ["I nearly forgot how to sit.","Fast hätte ich sogar Sitz vergessen.","J’ai failli oublier comment on s’assoit.","Quase esqueci como se senta.","Casi se me olvida cómo sentarme."]],
    [22.17, ["Then you said my name.","Dann sagtest du meinen Namen.","Puis tu as dit mon nom.","Então você chamou meu nome.","Entonces dijiste mi nombre."]],
    [27.54, ["Best birthday ever.","Bester Geburtstag überhaupt.","Le meilleur des anniversaires.","O melhor aniversário!","El mejor cumpleaños."]],
  ],
  "firefly": [
    [0.35, ["One tiny light was blinking in the grass.","Ein kleines Licht blinkte im Gras.","Une petite lumière clignotait dans l’herbe.","Uma luzinha piscava na grama.","Una lucecita parpadeaba en la hierba."]],
    [5.35, ["A firefly. All alone.","Ein Glühwürmchen. Ganz allein.","Une luciole. Toute seule.","Um vagalume. Sozinho.","Una luciérnaga. Estaba sola."]],
    [10.1, ["I tiptoed over.","Ich schlich ganz leise näher.","J’ai avancé à pas de velours.","Cheguei bem de mansinho.","Me acerqué de puntillas."]],
    [14.45, ["My paws made a little shelter.","Meine Pfoten wurden zu einem kleinen Zelt.","Mes pattes lui ont fait un petit abri.","Minhas patas viraram um abrigo.","Con mis patas le hice un refugio."]],
    [19.54, ["Then up it flew.","Dann flog es los.","Puis elle a pris son envol.","Então ele voou.","Y entonces echó a volar."]],
    [24.44, ["And the whole garden answered.","Und der ganze Garten antwortete.","Et tout le jardin lui a répondu.","E o jardim inteiro respondeu.","Y todo el jardín le contestó."]],
  ],
  "bell": [
    [0.44, ["Our garden grew little red bells.","In unserem Garten wuchsen rote Glöckchen.","Des clochettes rouges poussaient au jardin.","No jardim nasceram sininhos vermelhos.","En el jardín crecieron campanillas rojas."]],
    [5.1, ["The low one was easy.","An die unterste kam ich leicht ran.","Celle du bas, c’était facile.","Alcançar a de baixo foi fácil.","La de abajo era fácil."]],
    [9.74, ["The high one kept dodging me.","Die oberste wich mir immer aus.","Celle du haut m’échappait toujours.","A de cima sempre escapava.","La de arriba siempre se me escapaba."]],
    [15.55, ["So I tried the stem.","Also versuchte ich es am Stiel.","Alors j’ai essayé la tige.","Então tentei puxar o galho.","Así que probé con la rama."]],
    [20.32, ["One tug, and they all started dancing.","Ein Ruck, und alle tanzten.","J’ai tiré et toutes se sont mises à danser.","Puxei uma vez e todas começaram a dançar.","Un tirón y todas se pusieron a bailar."]],
    [26.04, ["I’ll be back for the encore.","Zur Zugabe komme ich wieder.","Je reviendrai pour le rappel.","Amanhã tem bis.","Volveré para el bis."]],
  ],
  "swing": [
    [0.35, ["It looked easy.","Das sah leicht aus.","Ça avait l’air facile.","Parecia fácil.","Parecía fácil."]],
    [3.55, ["It had other ideas.","Es hatte andere Pläne.","Il en avait décidé autrement.","Ele tinha outros planos.","Pero tenía otros planes."]],
    [8.23, ["I stopped chasing and started counting.","Ich blieb stehen und fing an zu zählen.","J’ai arrêté de courir et j’ai commencé à compter.","Parei de correr e comecei a contar.","Dejé de correr y empecé a contar."]],
    [13.15, ["Left. Right. Left.","Links. Rechts. Links.","Gauche. Droite. Gauche.","Esquerda. Direita. Esquerda.","Izquierda. Derecha. Izquierda."]],
    [17.43, ["Two paws this time.","Diesmal mit beiden Pfoten.","Cette fois, avec les deux pattes.","Agora com as duas patas.","Esta vez con las dos patas."]],
    [20.42, ["Caught you!","Hab dich!","Je te tiens !","Peguei!","¡Te atrapé!","¡Te pillé!"]],
    [25.63, ["Oh. You want a rematch?","Ach so. Du willst eine Revanche?","Ah, tu veux ta revanche ?","Ah, quer uma revanche?","Ah, ¿quieres la revancha?"]],
  ],
} as const satisfies Record<Premiere["id"], readonly (readonly [number, Translations])[]>;

export function storyCaptions(locale: Locale, id: Premiere["id"]) {
  return tracks[id].map(([start, lines]) => ({ start, text: translated(locale, lines) }));
}

export function captionAt(cues: ReturnType<typeof storyCaptions>, seconds: number) {
  for (let i = cues.length - 1; i > 0; i--) {
    if (seconds >= cues[i].start) return cues[i].text;
  }
  return cues[0].text;
}
