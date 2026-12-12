import type { Locale } from "../core";

export const legalPages = ["privacy", "terms", "refunds", "cookies", "contact"] as const;
export type LegalPage = (typeof legalPages)[number];

type LegalDocument = { title: string; intro: string; sections: [string, string][] };

type LegalCopy = Record<LegalPage, LegalDocument> & {
  merchant: string;
  soon: string;
  processors: string;
  preferences: string;
  order: string;
};

export const legalCopy: Record<Locale, LegalCopy> = {
  en: {
    merchant: "Business and support details", soon: "Customer support contact details will be published before paid orders open.",
    processors: "Provider data practices", preferences: "Manage cookie preferences", order: "Recover an order",
    privacy: { title: "Privacy policy", intro: "We use the information you give us to create, deliver, and support your personalized comic.", sections: [
      ["What we collect", "We process the photos and pet details you provide, your language, creation and sharing choices, and the email and order details needed for checkout and delivery. We use session, technical, and usage information to secure the service, control preview abuse, and understand how the site is used. Stripe processes your card information."],
      ["Why we process it", "The business named below is responsible for this processing. We use the data necessary to handle your request or order, protect the site and prevent abuse in our legitimate interests, and keep records as required by law. Optional tracking relies on your consent. You can withdraw it in cookie preferences."],
      ["How providers help make your comic", "Vercel hosts the site. Supabase stores project records and private files. OpenAI processes inputs for your story and pet description. fal receives reference images and generation instructions to make the illustrations. Stripe processes payment and Resend sends order email. Providers can process information in other countries, subject to their agreements and applicable safeguards."],
      ["Photo retention and sharing", "Original photos are scheduled for deletion from our storage 30 days after upload. We may keep completed orders, private exports, and payment records separately for delivery, support, or legal recordkeeping. We do not use your photos for training or marketing. Original photos and private comics are never automatically published. A public sharing page contains the illustration you approve, and people who already saved it may keep a copy after you unpublish it."],
      ["Your choices and requests", "Use cookie preferences to manage optional tracking. Use your secure order page or contact support to request photo deletion. You can also ask for access or correction and, where applicable, object to or restrict processing, request a copy of your data, or contact your data protection authority. We may verify your identity before acting on a request."],
    ] },
    terms: { title: "Terms of service", intro: "These terms cover your use of the site and purchases of personalized digital comics.", sections: [
      ["Your photos and instructions", "Only submit content you own or have permission to use. You retain your rights in the material you provide and allow us and our service providers to process it for this order, support, and security. Avoid uploading sensitive or unnecessary information about people."],
      ["Preview and order", "A free cover preview shows an example of how your pet will be illustrated. The finished comic is a personalized, AI-assisted digital product. The package, currency, and total are shown before payment. Generation begins after payment is confirmed. Your order link lets you check progress and download the finished file. Download a copy for your records."],
      ["Personal use and sharing", "You may enjoy your comic, print it for yourself, or share it as a personal gift. Public cover sharing is optional and can be turned off. Keep your private order links and downloads in a safe place."],
      ["Problems and consumer rights", "If your order fails or the file has a problem, contact support with the order reference. Your mandatory rights under applicable consumer law apply. See our refund policy for help with withdrawal or delivery problems."],
    ] },
    refunds: { title: "Refund and cancellation policy", intro: "Contact support if your personalized digital order fails, arrives damaged, or differs materially from the package you purchased.", sections: [
      ["Delivery problems", "Tell us what went wrong and include the order reference and checkout email. We’ll review the issue and offer the remedy required by applicable law, which may include correcting an export, completing the order, or refunding the payment."],
      ["Withdrawal rights for digital content", "Where a withdrawal right applies, contact support to exercise it. For EU digital content, the withdrawal right can end after supply starts if you expressly requested early delivery, acknowledged the loss of the right, and received the required confirmation. Your rights for faulty or undelivered content still apply."],
      ["Refund method", "Approved refunds are issued through Stripe to the original payment method. Your payment provider determines when the credit appears."],
    ] },
    cookies: { title: "Cookie preferences", intro: "Essential browser storage keeps your language, session, and private order access working. Use the button below to manage optional tracking.", sections: [
      ["Essential storage", "The pawstory_locale cookie remembers your selected language for 12 months. pawstory_session keeps your creation session for up to 30 days. pawstory_order_* cookies remember authorized private order access for up to 30 days. pawstory_consent stores your tracking choice for six months."],
      ["Optional measurement and advertising", "When configured and allowed by your preferences, measurement tools help us understand visits and creation steps. Optional advertising tools can attribute conversions to campaigns. You can change your choices at any time. Order processing and necessary security controls still run."],
    ] },
    contact: { title: "Contact and order help", intro: "For help with a preview, a digital order, or a privacy request, use the support details below.", sections: [
      ["What to include", "Use the email address from checkout and include your order reference and a short description of the issue. Keep payment card numbers, login codes, and private access links out of your message."],
      ["Find your digital comic", "The order recovery page can send a new secure link to the email address you used at checkout."],
    ] },
  },
  de: {
    merchant: "Anbieter und Kundenservice", soon: "Die Kontaktdaten des Kundenservice werden vor dem Verkaufsstart veröffentlicht.",
    processors: "Datenschutzinformationen der Dienstleister", preferences: "Cookie-Einstellungen öffnen", order: "Bestellung wiederfinden",
    privacy: { title: "Datenschutzerklärung", intro: "Wir verwenden deine Angaben, um deinen persönlichen Comic zu erstellen, auszuliefern und dir bei Fragen dazu zu helfen.", sections: [
      ["Welche Daten wir verarbeiten", "Wir verarbeiten deine Fotos und Angaben zum Tier, die gewählte Sprache, deine Einstellungen zum Teilen sowie E-Mail-Adresse und Bestelldaten. Daten zur Sitzung, Technik und Nutzung helfen, den Dienst zu schützen, Vorschau-Missbrauch zu verhindern und die Nutzung der Seite zu verstehen. Stripe verarbeitet deine Kartendaten."],
      ["Warum wir Daten verarbeiten", "Das unten genannte Unternehmen ist für die Verarbeitung verantwortlich. Wir verarbeiten die nötigen Daten auf deine Anfrage und zur Vertragserfüllung. Sicherheit und Missbrauchsschutz dienen unseren berechtigten Interessen. Gesetzliche Pflichten können die Aufbewahrung von Unterlagen erfordern. Freiwilliges Tracking beruht auf deiner Einwilligung, die du in den Cookie-Einstellungen widerrufen kannst."],
      ["Welche Dienstleister uns unterstützen", "Vercel betreibt das Hosting. Supabase speichert Projekte und private Dateien. OpenAI verarbeitet Eingaben für Geschichte und Tierbeschreibung. fal erhält Referenzbilder und Anweisungen für die Illustrationen. Stripe wickelt Zahlungen ab, Resend versendet Bestellmails. Die Verarbeitung kann nach Maßgabe der Anbietervereinbarungen und anwendbaren Schutzvorschriften in anderen Ländern erfolgen."],
      ["Aufbewahrung und Freigabe", "Wir planen die Löschung der Originalfotos aus unserem Speicher 30 Tage nach dem Hochladen. Bestellunterlagen, private Exporte und Zahlungsbelege können wir für die Lieferung, den Support oder gesetzliche Pflichten getrennt aufbewahren. Wir verwenden deine Fotos nicht für Training oder Werbung. Fotos und private Comics veröffentlichen wir nicht automatisch. Eine Freigabeseite zeigt die von dir ausgewählte Illustration. Bereits gespeicherte Kopien bleiben auch nach Widerruf der Freigabe möglich."],
      ["Deine Einstellungen und Anfragen", "In den Cookie-Einstellungen verwaltest du freiwilliges Tracking. Du kannst die Löschung deiner Fotos über die geschützte Bestellseite oder beim Kundenservice anfragen. Du kannst Auskunft und Berichtigung verlangen sowie gegebenenfalls die Verarbeitung einschränken, widersprechen, eine Kopie deiner Daten anfordern oder dich bei einer Datenschutzbehörde beschweren. Wir können vorab deine Identität prüfen."],
    ] },
    terms: { title: "Nutzungsbedingungen", intro: "Diese Bedingungen regeln die Nutzung der Website und den Kauf personalisierter digitaler Comics.", sections: [
      ["Fotos und Angaben", "Verwende nur Inhalte, die dir gehören oder die du verwenden darfst. Deine Rechte an den hochgeladenen Inhalten bleiben bei dir. Du erlaubst uns und unseren Dienstleistern, deine Angaben für Bestellung, Support und Sicherheit zu verarbeiten. Lade keine unnötigen oder sensiblen Angaben über Personen hoch."],
      ["Covervorschau und Kauf", "Die kostenlose Vorschau gibt einen Eindruck davon, wie dein Tier illustriert wird. Der fertige Comic ist ein digitales Produkt, das mit KI-Unterstützung für dich erstellt wird. Paket, Währung und Gesamtbetrag siehst du vor der Zahlung. Nach bestätigter Zahlung beginnt die Erstellung. Über den Bestelllink kannst du den Stand prüfen und den fertigen Comic herunterladen."],
      ["Private Nutzung und Freigabe", "Du darfst den Comic privat lesen, ausdrucken und verschenken. Du kannst die öffentliche Freigabe der Illustration jederzeit deaktivieren. Bewahre Bestelllinks und Downloads sicher auf."],
      ["Verbraucherrechte", "Bei fehlgeschlagener Lieferung oder einem fehlerhaften PDF hilft dir der Kundenservice. Gib dabei die Bestellreferenz an. Zwingende Verbraucherrechte gelten weiterhin. Informationen zu Widerruf und Lieferproblemen findest du in den Erstattungsbedingungen."],
    ] },
    refunds: { title: "Widerruf und Erstattung", intro: "Kontaktiere uns, wenn dein digitaler Comic nicht geliefert wurde, nicht geöffnet werden kann oder erheblich vom gewählten Paket abweicht.", sections: [
      ["Wenn die Lieferung nicht klappt", "Beschreibe das Problem und nenne Bestellreferenz und E-Mail-Adresse. Wir prüfen den Fall und bieten die nach geltendem Recht erforderliche Abhilfe. Dazu kann eine korrigierte Datei, die Fertigstellung oder eine Erstattung gehören."],
      ["Widerrufsrecht bei digitalen Inhalten", "Besteht ein Widerrufsrecht, kannst du es gegenüber dem Kundenservice ausüben. In der EU kann das Widerrufsrecht für digitale Inhalte mit Lieferbeginn erlöschen, wenn du dem vorzeitigen Beginn ausdrücklich zugestimmt, den Verlust des Rechts bestätigt und die nötige Bestätigung erhalten hast. Deine Rechte bei mangelhaften oder nicht gelieferten Inhalten gelten weiterhin."],
      ["Wohin eine Erstattung geht", "Eine bewilligte Erstattung wird über Stripe auf das ursprüngliche Zahlungsmittel geleistet. Wie schnell sie sichtbar ist, hängt von deinem Zahlungsanbieter ab."],
    ] },
    cookies: { title: "Cookie-Einstellungen", intro: "Notwendige Cookies speichern deine Sprache, Sitzung und den geschützten Bestellzugriff. Freiwillige Funktionen kannst du unten verwalten.", sections: [
      ["Notwendige Cookies", "pawstory_locale speichert die Sprachwahl für zwölf Monate. pawstory_session speichert die Erstellungssitzung für bis zu 30 Tage. pawstory_order_* merkt sich bis zu 30 Tage lang einen berechtigten Bestellzugriff. pawstory_consent speichert die Entscheidung zum Tracking für sechs Monate."],
      ["Freiwillige Reichweitenmessung und Werbung", "Sind diese Funktionen eingerichtet und hast du zugestimmt, können Messwerkzeuge Besuche und Erstellungsschritte auswerten. Werbewerkzeuge können Bestellungen Kampagnen zuordnen. Du kannst diese Auswahl jederzeit ändern. Die Bestellabwicklung und notwendige Sicherheitsfunktionen laufen weiter."],
    ] },
    contact: { title: "Kontakt und Hilfe zur Bestellung", intro: "Bei Fragen zur Vorschau, zur digitalen Bestellung oder zum Datenschutz findest du unten den Kontakt zum Kundenservice.", sections: [
      ["Diese Angaben helfen uns", "Schreibe uns von der E-Mail-Adresse deiner Bestellung. Nenne die Bestellreferenz und beschreibe das Anliegen kurz. Sende keine Kartendaten, Zugangscodes oder privaten Zugriffslinks."],
      ["Digitalen Comic wiederfinden", "Über die Seite zur Bestellwiederherstellung kannst du einen neuen geschützten Link an die E-Mail-Adresse deiner Bestellung anfordern."],
    ] },
  },
  fr: {
    merchant: "Identité du vendeur et assistance", soon: "Les coordonnées de l’assistance seront publiées avant l’ouverture des commandes payantes.",
    processors: "Gestion des données par nos prestataires", preferences: "Gérer mes choix de cookies", order: "Retrouver une commande",
    privacy: { title: "Politique de confidentialité", intro: "Nous utilisons les informations que vous nous confiez pour créer et livrer votre BD personnalisée et vous aider en cas de besoin.", sections: [
      ["Les données traitées", "Nous traitons les photos et les informations sur votre animal, la langue, vos choix de partage ainsi que l’e-mail et les informations nécessaires à la commande. Les données de session, techniques et d’usage nous aident à sécuriser le service, limiter les abus de la couverture gratuite et comprendre l’utilisation du site. Stripe traite vos données de carte bancaire."],
      ["Les finalités du traitement", "Le vendeur identifié ci-dessous est responsable du traitement. Nous traitons les données nécessaires à votre demande ou à la commande. La sécurité et la prévention des abus relèvent de nos intérêts légitimes. Nous conservons les justificatifs requis par la loi. Le suivi facultatif repose sur votre accord, que vous pouvez retirer dans les préférences de cookies."],
      ["Les prestataires qui participent à la création", "Vercel héberge le site et Supabase stocke les projets et fichiers privés. OpenAI traite les éléments utilisés pour écrire le récit et décrire l’animal. fal reçoit les images de référence et les consignes d’illustration. Stripe gère le paiement et Resend envoie les e-mails de commande. Les prestataires peuvent traiter des données dans d’autres pays, selon leurs contrats et les garanties applicables."],
      ["Conservation des photos et partage", "La suppression des photos originales de notre espace de stockage est planifiée 30 jours après l’envoi. Les commandes, les fichiers privés et les justificatifs de paiement peuvent être conservés séparément pour la livraison, l’assistance ou les obligations légales. Nous n’utilisons pas vos photos pour l’entraînement de modèles ou la publicité. Le partage public affiche uniquement l’illustration que vous approuvez. Une personne qui l’a déjà enregistrée peut en garder une copie."],
      ["Vos choix et demandes", "Les préférences de cookies vous permettent de gérer le suivi facultatif. Pour demander la suppression de photos, passez par votre commande sécurisée ou contactez l’assistance. Vous pouvez demander l’accès à vos données, leur rectification et, selon votre situation, leur portabilité, la limitation du traitement ou vous opposer au traitement. Vous pouvez saisir votre autorité de contrôle. Nous pouvons vérifier votre identité pour traiter la demande."],
    ] },
    terms: { title: "Conditions d’utilisation et de vente", intro: "Ces conditions s’appliquent à l’utilisation du site et à l’achat d’une BD personnalisée au format numérique.", sections: [
      ["Vos photos et vos consignes", "Envoyez uniquement des contenus qui vous appartiennent ou que vous avez le droit d’utiliser. Vous gardez vos droits et autorisez nos prestataires et nous-mêmes à traiter ces contenus pour la commande, l’assistance et la sécurité. Évitez les données personnelles sensibles ou inutiles à la création."],
      ["Aperçu et commande", "La couverture gratuite donne un aperçu du personnage illustré. La BD est personnalisée, numérique et créée avec l’aide de l’IA. La formule, la devise et le total sont affichés avant le paiement. La création commence une fois le paiement confirmé. Le lien de commande permet de suivre sa préparation et de télécharger le résultat."],
      ["Usage personnel et partage", "Vous pouvez lire et imprimer le fichier pour vous-même ou l’offrir à un proche. Vous pouvez choisir de publier une illustration et arrêter le partage à tout moment. Gardez votre lien de commande et vos fichiers dans un endroit sûr."],
      ["En cas de difficulté", "Contactez l’assistance avec la référence de commande en cas de problème avec votre achat. Vos droits légaux restent applicables. La politique de remboursement indique comment nous signaler un défaut ou exercer un droit de rétractation applicable."],
    ] },
    refunds: { title: "Rétractation et remboursements", intro: "Contactez-nous si votre BD numérique n’arrive pas, si le fichier ne fonctionne pas ou si la prestation diffère sensiblement de celle achetée.", sections: [
      ["Un problème de livraison ou de fichier", "Décrivez la situation avec la référence de commande et l’e-mail de paiement. Après vérification, nous proposerons le recours prévu par la loi applicable. Il peut s’agir de corriger le fichier, de terminer la commande ou de vous rembourser."],
      ["Rétractation pour un contenu numérique", "Si vous disposez d’un droit de rétractation, contactez l’assistance pour l’exercer. Dans l’Union européenne, ce droit peut prendre fin quand la fourniture du contenu numérique commence, si vous avez accepté expressément la fourniture anticipée, reconnu la perte du droit et reçu la confirmation requise. Vos droits en cas de défaut ou d’absence de livraison restent applicables."],
      ["Mode de remboursement", "Un remboursement accepté est effectué par Stripe sur le moyen de paiement initial. Le délai d’affichage dépend du prestataire de paiement."],
    ] },
    cookies: { title: "Préférences de cookies", intro: "Les cookies nécessaires maintiennent la langue, la session et l’accès sécurisé à la commande. Vous pouvez gérer le suivi facultatif ici.", sections: [
      ["Les cookies nécessaires", "pawstory_locale mémorise la langue pendant douze mois. pawstory_session conserve la session de création pendant trente jours au maximum. Les cookies pawstory_order_* mémorisent les accès autorisés aux commandes pendant trente jours au maximum. pawstory_consent conserve votre choix de suivi pendant six mois."],
      ["Mesure d’audience et publicité facultatives", "Avec votre accord, si ces outils sont configurés, nous pouvons mesurer les visites et les étapes de création, ou rattacher les conversions à une campagne. Vous pouvez changer d’avis à tout moment. Le fonctionnement essentiel des commandes et de la sécurité reste actif."],
    ] },
    contact: { title: "Contact et suivi de commande", intro: "Pour une question sur la couverture, la commande numérique ou vos données, utilisez les coordonnées d’assistance ci-dessous.", sections: [
      ["Que mettre dans votre message ?", "Écrivez depuis l’adresse utilisée à l’achat. Indiquez la référence de commande et décrivez brièvement le problème. Gardez pour vous les numéros de carte, les codes de connexion et les liens privés."],
      ["Retrouver la BD", "La page de récupération peut envoyer un nouveau lien sécurisé à l’adresse e-mail utilisée lors de la commande."],
    ] },
  },
  "pt-br": {
    merchant: "Dados da empresa e atendimento", soon: "Os dados de atendimento serão publicados antes da abertura dos pedidos pagos.",
    processors: "Como nossos fornecedores tratam os dados", preferences: "Ajustar preferências de cookies", order: "Recuperar um pedido",
    privacy: { title: "Política de privacidade", intro: "Usamos as informações que você envia para criar e entregar seu gibi personalizado e ajudar com seu pedido.", sections: [
      ["O que é coletado", "Tratamos fotos e informações do pet, idioma, escolhas de criação e compartilhamento, e-mail e dados necessários ao pedido. As informações técnicas e de uso servem para proteger o site, limitar abusos da prévia e entender a utilização do serviço. Os dados do cartão são processados pela Stripe."],
      ["Para que usamos esses dados", "A empresa identificada abaixo é responsável pelo tratamento. Usamos os dados necessários para atender ao seu pedido, proteger o serviço e evitar abusos com base em nossos interesses legítimos e manter registros exigidos por lei. O rastreamento opcional depende do seu consentimento, que pode ser revogado nas preferências."],
      ["Os serviços usados para criar o gibi", "A Vercel hospeda o site e a Supabase armazena os projetos e arquivos privados. A OpenAI recebe informações para gerar o roteiro e a descrição do pet. A fal recebe imagens de referência e instruções para desenhar as cenas. A Stripe processa pagamentos e a Resend envia e-mails do pedido. Os fornecedores podem tratar informações em outros países, de acordo com seus contratos e as garantias aplicáveis."],
      ["Prazo de armazenamento e compartilhamento", "As fotos originais ficam programadas para sair do nosso armazenamento 30 dias após o envio. Também podemos manter, separadamente, arquivos privados e registros de pedidos para entrega, atendimento e obrigações legais. Não usamos as fotos para treinamento ou publicidade. A página pública só exibe a ilustração que você aprovar. Quem já salvou o desenho pode conservar a cópia mesmo após o fim do compartilhamento."],
      ["Suas escolhas e solicitações", "Use as preferências para gerenciar o rastreamento opcional. Você pode pedir a exclusão das fotos pela página segura do pedido ou pelo atendimento. Também pode consultar e corrigir seus dados e, quando aplicável, solicitar uma cópia ou a limitação do tratamento, contestar o uso ou procurar a autoridade competente. Podemos verificar sua identidade antes de atender à solicitação."],
    ] },
    terms: { title: "Termos de uso e compra", intro: "Estes termos valem para o uso do site e para a compra de quadrinhos digitais personalizados.", sections: [
      ["Fotos e informações enviadas", "Envie apenas conteúdo seu ou que tenha permissão para usar. Seus direitos continuam com você. Você autoriza o tratamento por nós e nossos fornecedores para criar o gibi, atender ao pedido e manter o serviço seguro. Evite dados sensíveis ou que não sejam necessários ao gibi."],
      ["Prévia e pedido", "A capa grátis mostra como o pet pode aparecer na história. O gibi digital é ilustrado com auxílio de IA e personalizado para você. O pacote, a moeda e o valor final aparecem antes do pagamento. A criação começa após a confirmação. Use o link do pedido para acompanhar e baixar o arquivo quando estiver pronto."],
      ["Uso pessoal e compartilhamento", "Você pode ler, imprimir para uso próprio ou dar o gibi de presente. A opção de publicar a ilustração é sua e pode ser desativada. Guarde os links privados e o arquivo em local seguro."],
      ["Quando algo dá errado", "Em caso de falha ou problema com o arquivo, procure o atendimento com o número do pedido. Seus direitos obrigatórios pelo Código de Defesa do Consumidor ou outras normas aplicáveis permanecem válidos. Consulte a política de reembolso."],
    ] },
    refunds: { title: "Cancelamento e reembolso", intro: "Fale com a gente se o gibi digital não chegar, não abrir ou for substancialmente diferente do pacote comprado.", sections: [
      ["Problemas de entrega", "Conte o que aconteceu e inclua o e-mail da compra e a referência do pedido. Depois de analisar o caso, aplicaremos a solução prevista na legislação. Isso pode envolver corrigir o arquivo, concluir a entrega ou devolver o pagamento."],
      ["Direito de desistir da compra", "Se o direito de arrependimento for aplicável ao seu pedido, entre em contato com o atendimento para exercê-lo. O início da criação por si só não altera os direitos previstos na legislação aplicável."],
      ["Como chega o reembolso", "Reembolsos aprovados voltam pelo Stripe para o meio de pagamento original. O prazo para aparecer depende do seu meio de pagamento."],
    ] },
    cookies: { title: "Preferências de cookies", intro: "O armazenamento essencial mantém seu idioma, sua sessão e o acesso seguro ao pedido. O rastreamento opcional pode ser ajustado abaixo.", sections: [
      ["Cookies essenciais", "pawstory_locale guarda o idioma por 12 meses. pawstory_session mantém a sessão de criação por até 30 dias. Os cookies pawstory_order_* lembram o acesso autorizado ao pedido por até 30 dias. pawstory_consent guarda suas preferências por seis meses."],
      ["Métricas e anúncios opcionais", "Se estiverem configuradas e você permitir, as ferramentas de medição ajudam a entender as visitas e as etapas de criação. As ferramentas de publicidade podem atribuir compras a campanhas. Mude suas preferências a qualquer momento. Os recursos essenciais de segurança e do pedido continuam ativos."],
    ] },
    contact: { title: "Contato e ajuda com pedidos", intro: "Use os dados de atendimento abaixo para dúvidas sobre a capa, o pedido digital ou a privacidade de seus dados.", sections: [
      ["O que enviar no contato", "Use o e-mail da compra, informe o número do pedido e descreva brevemente o problema. Evite enviar cartão, códigos de acesso ou links privados."],
      ["Encontrar seu gibi", "A página de recuperação pode enviar outro link seguro ao e-mail utilizado na compra."],
    ] },
  },
  es: {
    merchant: "Datos del negocio y atención al cliente", soon: "Publicaremos el contacto de atención antes de abrir los pedidos de pago.",
    processors: "Manejo de datos de nuestros proveedores", preferences: "Administrar preferencias de cookies", order: "Recuperar un pedido",
    privacy: { title: "Aviso de privacidad", intro: "Usamos los datos que nos compartes para crear y entregar tu cómic personalizado y atender cualquier consulta sobre el pedido.", sections: [
      ["Qué información usamos", "Procesamos tus fotos y datos de la mascota, el idioma, tus elecciones de creación y publicación, el correo y la información de compra. Los datos técnicos, de sesión y de uso ayudan a proteger el servicio, limitar abusos de las vistas previas y conocer cómo se usa el sitio. Stripe procesa los datos de tu tarjeta."],
      ["Para qué la usamos", "El negocio identificado aquí es responsable del tratamiento. Usamos los datos necesarios para atender tu solicitud y entregar el pedido, para proteger el servicio y prevenir abusos, y para conservar los registros que exige la ley. El seguimiento opcional se activa con tu autorización, que puedes retirar desde las preferencias de cookies."],
      ["Qué proveedores participan", "Vercel aloja el sitio. Supabase almacena los proyectos y archivos privados. OpenAI procesa la información para redactar y describir a tu mascota. fal recibe fotos de referencia e instrucciones para ilustrar. Stripe procesa los pagos y Resend envía los correos del pedido. Algunos datos pueden procesarse en otros países según los acuerdos y las protecciones aplicables."],
      ["Cuánto guardamos las fotos y cómo se comparten", "Programamos la eliminación de las fotos originales de nuestro almacenamiento 30 días después de subirlas. Podemos guardar los archivos privados y registros de compras por separado para entregar el producto, dar soporte y cumplir obligaciones legales. No usamos tus fotos para entrenar modelos ni para hacer publicidad. Solo se publica la ilustración que apruebes. Quien ya guardó una copia puede conservarla después de que desactives el enlace."],
      ["Preferencias y solicitudes sobre tus datos", "Puedes cambiar el seguimiento opcional en las preferencias. Para solicitar la eliminación de tus fotos, usa la página segura del pedido o escribe a atención al cliente. También puedes pedir acceso, rectificación, cancelación u oposición en los casos aplicables y contactar a la autoridad competente. Podemos verificar tu identidad antes de atender la solicitud."],
    ] },
    terms: { title: "Términos de uso y compra", intro: "Estos términos se aplican al uso del sitio y a la compra de cómics digitales personalizados.", sections: [
      ["Tus fotos y tus instrucciones", "Envía solo contenido que te pertenezca o que tengas permiso para usar. Conservas tus derechos y nos autorizas a nosotros y a los proveedores a tratar esos materiales para crear el cómic, atender el pedido y mantener la seguridad. Evita datos sensibles o innecesarios de otras personas."],
      ["Vista previa y compra", "La portada gratis te ayuda a imaginar cómo se verá tu mascota. El cómic digital se personaliza y se crea con ayuda de IA. Verás el paquete, la moneda y el importe total antes de pagar. La creación empieza al confirmarse el pago. Usa el enlace de tu pedido para consultar el avance y bajar el archivo."],
      ["Uso y publicación", "Puedes leer, imprimir para uso propio o regalar el cómic. Publicar la ilustración es opcional y puedes desactivar el enlace público. Conserva tus enlaces y archivos privados en un lugar seguro."],
      ["Problemas y derechos del consumidor", "Si hay algún problema con tu compra, comunícate con atención al cliente y comparte la referencia del pedido. Los derechos obligatorios que correspondan siguen vigentes. Consulta la política de reembolso si no recibes el archivo o no se puede abrir."],
    ] },
    refunds: { title: "Cancelaciones y reembolsos", intro: "Escríbenos si no recibes tu cómic digital, el archivo no funciona o el contenido es sustancialmente distinto del paquete que compraste.", sections: [
      ["Problemas de entrega", "Cuéntanos qué pasó e incluye la referencia del pedido y el correo de compra. Revisaremos el caso y ofreceremos la solución prevista por la ley aplicable, que puede incluir corregir el archivo, completar el pedido o devolver el pago."],
      ["Derecho de cancelación", "Si la ley aplicable prevé un derecho a cancelar tu compra, comunícate con atención al cliente para ejercerlo. Seguiremos lo que dispongan las normas de protección al consumidor aplicables a tu pedido."],
      ["Cómo recibes el dinero", "Los reembolsos aprobados regresan por Stripe al medio de pago original. Tu proveedor determina cuándo aparece el abono."],
    ] },
    cookies: { title: "Preferencias de cookies", intro: "El almacenamiento esencial permite recordar el idioma, mantener la sesión y dar acceso seguro al pedido. Administra el seguimiento opcional desde aquí.", sections: [
      ["Cookies esenciales", "pawstory_locale guarda el idioma durante 12 meses. pawstory_session conserva la sesión de creación hasta 30 días. Las cookies pawstory_order_* recuerdan el acceso autorizado al pedido hasta 30 días. pawstory_consent guarda tus preferencias durante seis meses."],
      ["Medición y publicidad opcionales", "Si están configuradas y las autorizas, las herramientas de medición nos ayudan a conocer las visitas y los pasos de creación. Las de publicidad permiten atribuir conversiones a campañas. Puedes cambiar tus preferencias en cualquier momento. Las funciones esenciales de seguridad y compra siguen activas."],
    ] },
    contact: { title: "Contacto y ayuda con pedidos", intro: "Si necesitas ayuda con la portada, la compra digital o una solicitud de privacidad, usa los datos de atención de esta página.", sections: [
      ["Qué datos incluir", "Escríbenos desde el correo de compra con la referencia del pedido y una descripción breve del problema. Nunca compartas el número de tarjeta, códigos de acceso ni enlaces privados."],
      ["Encuentra tu cómic digital", "La página de recuperación puede enviar un nuevo enlace seguro al correo que usaste para comprar."],
    ] },
  },
};
