// Case studies, English and Swedish side by side. Each page uses the same parts so readers always
// know where the proof is. Building inspection is confidential and shows how the work is done instead.
import type { Lang } from "./strings";

type Block =
  | { type: "p"; text: string }
  | { type: "list"; items: string[] }
  | { type: "flow"; items: string[] }
  | { type: "cards"; items: [string, string][] }
  | { type: "figure"; src: string; alt: string; caption: string }
  // The home-lab map, drawn inline so it follows the theme. Each node is [name, role].
  | { type: "orbit"; zone: string; outside: string; pc: [string, string]; laptop: [string, string]; mac: [string, string]; link: string; alt: string; caption: string };
export type Section = { title: string; blocks: Block[] };
export type CaseStudyKey = "inspection" | "feedback" | "notchq" | "homelab" | "tournament";
export type CaseStudy = {
  key: CaseStudyKey;
  kind: string;
  title: string;
  lead: string;
  // Search snippet: 140 to 160 characters, the most specific claim first. The lead stays on the page.
  summary: string;
  notice?: string;
  sections: Section[];
  links?: [string, string][];
  media?: { mp4: string; webm: string; poster: string; alt: string; caption: string };
  limits: { title: string; text: string };
  closing?: string;
};

const en: CaseStudy[] = [
  {
    key: "inspection",
    kind: "Now at TakScan, confidential pilot",
    title: "AI-assisted building inspection",
    lead: "TakScan documents buildings with drones, detects damage and points out deviations with position, size and priority, so owners can act early and prevent bigger problems. I'm building the AI system that supports experts inspecting that aerial imagery. The AI assists and the expert decides.",
    summary: "How I build AI that helps TakScan's experts inspect drone imagery of buildings: principles, organisation, quality. The AI assists, the expert decides.",
    notice: "This is a confidential pilot. What follows is how I work on it, not what is built. Further detail can be discussed in person where confidentiality allows.",
    sections: [
      { title: "The project", blocks: [{ type: "p", text: "The work covers the full chain, from handling sensitive imagery responsibly to the software experts use every day, and it is moving into a structured verification phase. I build it together with Alex Weibull at TakScan (Riventify AB)." }] },
      { title: "Five principles", blocks: [{ type: "cards", items: [
        ["Human in the loop", "The AI assists, the expert decides. Nothing the system suggests counts until a person has confirmed it."],
        ["Evidence over assumptions", "Tools and approaches are chosen by testing alternatives side by side, not by reputation or hype."],
        ["Transparency about uncertainty", "The system shows how sure it is instead of hiding doubt behind a single answer."],
        ["Privacy by design", "Sensitive imagery and client information stay in controlled, local environments and are never stored alongside code."],
        ["Build less, reuse more", "Proven open-source parts come before custom infrastructure, so effort goes into what is actually new."],
      ] }] },
      { title: "How I organise the work", blocks: [{ type: "list", items: [
        "Every larger change starts as a written, dated plan: the goal, the options, the risks and what it affects. Nothing changes until the plan is approved.",
        "The system is split into well-defined parts with clear rules about what belongs where, so each part can be tested and replaced on its own.",
        "Nothing is permanently deleted. Retired work is archived, every removal is logged, and any earlier state can be recovered.",
        "Documentation is a deliverable: guides, quick starts, handoff notes and decision records, so anyone can pick up where work stopped.",
        "When work pauses, the verified state and the next steps are written down first.",
        "Decisions are recorded with their reasons, so later changes are informed rather than accidental.",
        "Anything that costs money, touches shared resources or can't be undone needs an explicit go-ahead.",
      ] }] },
      { title: "Spending wisely", blocks: [{ type: "list", items: [
        "Paid services are a budget, used only where they make a real difference. Everything else runs locally.",
        "Nothing paid for is thrown away. Outputs are kept and made reusable.",
        "Daily work stays light enough for a laptop; heavy jobs can move to stronger hardware without requiring it.",
        "Every comparison weighs time and cost next to accuracy, so trade-offs are visible.",
      ] }] },
      { title: "Quality standards", blocks: [{ type: "list", items: [
        "Every result can be traced to the exact versions of the software, rules and data that produced it.",
        "Code, definitions, rules and reviewed records are all versioned, and earlier versions are kept.",
        "Machine suggestions and human-confirmed facts are never mixed.",
        "Automated tests cover the parts that handle data and records, where mistakes are hardest to find later.",
        "Important records are backed up before any write, and incoming material is checked and logged on arrival.",
        "Third-party parts are checked for licences that allow commercial use before they are adopted.",
        "I ask for my own ideas to be challenged and change course when the evidence says so.",
      ] }] },
      { title: "Directing AI agents as a team", blocks: [{ type: "p", text: "I direct AI coding agents like a development team, under standing rules on privacy, deletions, approvals and documentation. That lets one person run a project of this size while keeping control of every decision." }] },
    ],
    limits: { title: "What stays private", text: "The technical design, the data, the methods and the results. This page describes the way of working only." },
    closing: "The same rules built the site you're reading: decisions written down with their reasons, reuse before reinvention, and honesty about what isn't proven.",
  },
  {
    key: "feedback",
    kind: "Local web app, v0.2.0",
    title: "Feedback Intelligence",
    lead: "Customer feedback piles up in reviews and comments faster than a team can read it, and an AI summary is hard to trust when you can't see why it says what it says. Feedback Intelligence classifies feedback and keeps every decision traceable to its evidence.",
    summary: "Feedback Intelligence classifies customer feedback with rules or AI and keeps every decision traceable to its evidence. A case study by Dominik Nagy.",
    sections: [
      { title: "What I built", blocks: [{ type: "list", items: [
        "A local workbench that imports reviews and comments.",
        "Classification with keyword rules or a connected AI model, chosen per run.",
        "Every decision stored with its provenance, so any result can be traced back to the text that caused it.",
      ] }, { type: "figure", src: "/img/fi/fi-overview.webp", alt: "The Feedback Intelligence overview in the Orbital Clarity Carbon theme: a decision-source switch between a local open model, a rules baseline and an AI reference, the current dataset and version, and filters.", caption: "The overview. Pick which method's decisions to look at, then filter. Synthetic showcase data." }] },
      { title: "How it works", blocks: [{ type: "flow", items: ["Import", "Rules or AI", "Decisions with provenance", "Analytics", "Review interface"] }, { type: "figure", src: "/img/fi/fi-signal.webp", alt: "A signal page with the delivery-delay rate over time as an orange line against a dashed average, with latest, average and range above it.", caption: "A signal over time. Every point opens the records behind it." }] },
      { title: "What I decided and why", blocks: [{ type: "list", items: [
        "Durable jobs and an outbox, so a restart never loses work or sends an export twice.",
        "Consent before any external AI call, so no feedback leaves the machine without a clear choice.",
      ] }] },
      { title: "Proof", blocks: [{ type: "p", text: "A 10,000-record run survived a worker restart with every export counted. The release review, tests and walkthrough are in the repository." }, { type: "figure", src: "/img/fi/fi-evaluation.webp", alt: "An evaluation table comparing a local open model, a general-purpose LLM and a rules baseline on run status, successful records, errors, topic accuracy and macro-F1, marked as AI reference, not human gold.", caption: "The model comparison, labelled honestly: measured against an AI reference, not human-labelled truth." }] },
    ],
    links: [["Repository on GitHub", "https://github.com/Xentiles/feedback-intelligence"]],
    limits: { title: "What this does not prove yet", text: "AI accuracy on real customer data. Tests so far use synthetic data, and there is no measured business impact yet." },
  },
  {
    key: "notchq",
    kind: "Native macOS app, beta",
    title: "NotchQ",
    lead: "When you work with AI coding tools, running out of allowance in the middle of a task breaks your flow, and checking how much is left means leaving what you're doing. NotchQ keeps it in view.",
    summary: "NotchQ is a macOS app that shows how much of your AI coding tool allowance is left, right in the MacBook notch. A case study by Dominik Nagy.",
    sections: [
      { title: "What I built", blocks: [{ type: "list", items: [
        "A native Swift and AppKit utility that sits beside the Mac's camera notch.",
        "Remaining Codex and Claude allowance, with the time each one resets.",
        "How fresh each reading is, so you never act on a stale number.",
      ] }] },
      { title: "How it works", blocks: [{ type: "flow", items: ["Read usage", "Track resets", "Show freshness", "Notch display"] }] },
      { title: "What I decided and why", blocks: [{ type: "list", items: [
        "A native app instead of a web wrapper, so it can live by the notch and stay light.",
        "Signed in-app updates, so beta testers get fixes without reinstalling.",
        "Recovery after sleep and wake, because a laptop utility spends half its life asleep.",
      ] }] },
      { title: "Proof", blocks: [{ type: "p", text: "Signed in-app updates, sleep and wake recovery, and fixture tests for the parsing." }] },
    ],
    links: [["Repository on GitHub", "https://github.com/Xentiles/NotchQ"]],
    media: { mp4: "/media/notchq-demo.mp4", webm: "/media/notchq-demo.webm", poster: "/media/notchq-poster.jpg", alt: "NotchQ on a MacBook: two small percentages beside the notch for Codex and Claude Code, a menu with reset times, and the settings window.", caption: "The NotchQ launch clip. Readings are illustrative." },
    limits: { title: "What this does not prove yet", text: "Behaviour on Intel Macs and older macOS versions, which haven't been verified." },
  },
  {
    key: "homelab",
    kind: "Personal infrastructure, ongoing",
    title: "Home lab",
    lead: "My AI work needs more computing power than a laptop has, and I'm not always at home. So I run a small lab: three machines on one private network, and I decide per task which one does the work. It grew out of more than ten years of hosting game servers.",
    summary: "My home lab: a MacBook sends AI agent jobs over Tailscale and SSH to a home PC, and a laptop runs small local models. It grew out of hosting game servers.",
    sections: [
      { title: "What runs where", blocks: [
        { type: "orbit", zone: "Home network", outside: "Outside the home", pc: ["Home PC", "AI agents, media server"], laptop: ["HP laptop", "Files and small local models"], mac: ["MacBook", "Interface"], link: "SSH over Tailscale", alt: "The home network holds the home PC, which runs AI agents and a media server, and the HP laptop, which keeps files and runs small local models. The MacBook moves outside the home and reaches the home PC over SSH through Tailscale; a dot travels from the MacBook to the PC to show the direction.", caption: "What runs where. Addresses, hostnames and services are left out on purpose." },
        { type: "list", items: [
          "MacBook: the interface. I work from it anywhere and send jobs to the other machines.",
          "Home PC: AI agent workloads and heavier experiments, plus a media server and a few other personal servers.",
          "HP laptop: files, and fast, small local models. The input goes in, the model runs, and the output comes straight back to whichever machine asked.",
          "A private Tailscale network joins them, so I reach the PC over SSH from outside the home without opening ports to the internet.",
        ] },
      ] },
      { title: "How work moves", blocks: [{ type: "p", text: "I decide per task what runs where. Light work stays on the MacBook, heavy agent jobs go to the PC, and small model calls go to the laptop. Every pipeline reports back, over SSH or as a Discord message when a step finishes, so I know a job worked without sitting in front of it." }] },
      { title: "Where it started: game servers", blocks: [
        { type: "flow", items: ["Port forwarding", "DDoS attacks", "A domain name", "Relays", "A private network"] },
        { type: "p", text: "For more than ten years I've hosted servers for Minecraft, Rust, ARK: Survival Evolved, Unturned and Core Keeper. At first, players connected straight to my home connection through forwarded ports. Along the way I worked through players who couldn't connect, routing problems, and servers knocked offline when my Unturned, Minecraft and ARK servers were hit by DDoS attacks." },
        { type: "p", text: "A home line can't absorb a large attack, so each step exposed less. A domain name gave players a stable address, so a server could move or sit behind a relay. Relays kept my home address out of sight, and later I combined these approaches. For the last couple of years I've used Tailscale instead of open ports, depending on how large the server is." },
      ] },
    ],
    limits: { title: "Not built yet", text: "A NAS and a dedicated server are still plans. Addresses, hostnames and access details are left out on purpose." },
    closing: "The game servers taught me to expose as little as possible. The lab is built around that lesson.",
  },
  {
    key: "tournament",
    kind: "Gothia Cup and Partille Cup, summer 2023",
    title: "Tournament livestream crew",
    lead: "At Gothia Cup and Partille Cup, thousands of youth matches are streamed live from automated cameras spread across fields and halls in and around Gothenburg. A camera that drops means a match that families far away can't watch. I was on the crew that kept those cameras running for the whole tournament week.",
    summary: "Crew work at Gothia Cup and Partille Cup 2023: mounting and tuning automated match cameras, setting up 5G routers and keeping every livestream running all week.",
    sections: [
      { title: "The events", blocks: [{ type: "p", text: "Partille Cup, the handball tournament, ran from 3 to 8 July 2023 and planned to stream around 2,500 matches live. Gothia Cup, the youth football tournament, ran from 16 to 22 July and planned to stream more than 2,000 matches from pitches in Gothenburg and nearby towns. Both used automated AI cameras. These are the organisers' own figures, published before each event." }] },
      { title: "What we did", blocks: [{ type: "list", items: [
        "Placed and mounted the cameras at each pitch and court, and connected them to power and the network.",
        "Set up local mobile 5G routers so each camera could send its stream.",
        "Adjusted each camera precisely: its position, its lens and the fine settings, so the whole field was in frame.",
        "Monitored every feed for connection and stability through the week.",
        "Repaired or readjusted any camera that needed it, every day of the event.",
      ] }] },
      { title: "One fault, start to finish", blocks: [{ type: "p", text: "During a live match, a lawnmower ran over a camera's cable at one of the football fields. We ran out to the pitch, repaired the connection and got the camera streaming again while the matches were still being played." }] },
    ],
    links: [["Gothia Cup 2023, the organiser's facts", "https://gothiacup.se/en/post/all-you-need-to-know-about-gothia-cup-2023"], ["Partille Cup 2023, the organiser's facts", "https://partillecup.com/en/post/all-you-need-to-know-about-partille-cup-2023"]],
    limits: { title: "What this page doesn't claim", text: "I worked for the tournaments, on the crew that installed, tuned and kept the cameras running. The cameras and the streaming platform came from the organisers' technology partner, and I didn't design the system. The event figures are the organisers', not counts of what our crew handled." },
  },
];

const sv: CaseStudy[] = [
  {
    key: "inspection",
    kind: "Just nu på TakScan, konfidentiellt pilotprojekt",
    title: "AI-stödd byggnadsinspektion",
    lead: "TakScan dokumenterar byggnader med drönare, upptäcker skador och pekar ut avvikelser med position, mått och prioritet, så att fastighetsägare kan agera i tid och förebygga större problem. Jag bygger AI-systemet som stöttar experter när de granskar flygbilderna. AI:n hjälper till och experten bestämmer.",
    summary: "Hur jag bygger AI som hjälper TakScans experter att granska drönarbilder av byggnader: principer, arbetssätt, kvalitet. AI:n hjälper, experten bestämmer.",
    notice: "Det här är ett konfidentiellt pilotprojekt. Det som följer beskriver hur jag arbetar, inte vad som byggs. Mer kan berättas personligen där sekretessen tillåter.",
    sections: [
      { title: "Projektet", blocks: [{ type: "p", text: "Arbetet täcker hela kedjan, från ansvarsfull hantering av känsliga bilder till programvaran som experterna använder varje dag, och går nu in i en strukturerad verifieringsfas. Jag bygger det tillsammans med Alex Weibull på TakScan (Riventify AB)." }] },
      { title: "Fem principer", blocks: [{ type: "cards", items: [
        ["Människan bestämmer", "AI:n hjälper till, experten bestämmer. Inget som systemet föreslår gäller förrän en människa har bekräftat det."],
        ["Belägg före antaganden", "Verktyg och metoder väljs genom att jämföra alternativ sida vid sida, inte efter rykte eller hype."],
        ["Öppen med osäkerhet", "Systemet visar hur säkert det är, i stället för att gömma tvivel bakom ett enda svar."],
        ["Integritet från start", "Känsliga bilder och kunduppgifter stannar i kontrollerade, lokala miljöer och lagras aldrig tillsammans med kod."],
        ["Bygg mindre, återanvänd mer", "Beprövade öppna komponenter går före egenbyggd infrastruktur, så att kraften läggs på det som faktiskt är nytt."],
      ] }] },
      { title: "Så organiserar jag arbetet", blocks: [{ type: "list", items: [
        "Varje större ändring börjar som en skriftlig, daterad plan: målet, alternativen, riskerna och vad den påverkar. Inget ändras förrän planen är godkänd.",
        "Systemet är uppdelat i tydliga delar med klara regler för vad som hör hemma var, så att varje del kan testas och bytas ut för sig.",
        "Inget raderas permanent. Avslutat arbete arkiveras, varje borttagning loggas och varje tidigare läge kan återställas.",
        "Dokumentation är en leverans: guider, snabbstarter, överlämningar och beslutsloggar, så att vem som helst kan fortsätta där arbetet stannade.",
        "När arbetet pausas skrivs det verifierade läget och nästa steg ner först.",
        "Beslut dokumenteras med sina skäl, så att senare ändringar blir medvetna i stället för oavsiktliga.",
        "Allt som kostar pengar, rör delade resurser eller inte kan ångras kräver ett uttryckligt klartecken.",
      ] }] },
      { title: "Att använda resurser klokt", blocks: [{ type: "list", items: [
        "Betaltjänster behandlas som en budget och används bara där de gör verklig skillnad. Allt annat körs lokalt.",
        "Inget som betalats för slängs. Resultat sparas och görs återanvändbara.",
        "Det dagliga arbetet är lätt nog för en laptop; tunga jobb kan flyttas till kraftfullare hårdvara utan att det krävs.",
        "Varje jämförelse väger tid och kostnad mot träffsäkerhet, så att avvägningarna syns.",
      ] }] },
      { title: "Kvalitetskrav", blocks: [{ type: "list", items: [
        "Varje resultat kan spåras till exakt de versioner av programvara, regler och data som tog fram det.",
        "Kod, definitioner, regler och granskade poster versionshanteras, och tidigare versioner sparas.",
        "Maskinens förslag och fakta som en människa bekräftat blandas aldrig.",
        "Automatiska tester täcker de delar som hanterar data och poster, där fel är svårast att hitta i efterhand.",
        "Viktiga poster säkerhetskopieras före varje skrivning, och inkommande material kontrolleras och loggas när det tas emot.",
        "Komponenter från tredje part kontrolleras för licenser som tillåter kommersiell användning innan de tas in.",
        "Jag ber om att få mina idéer ifrågasatta och byter riktning när beläggen säger det.",
      ] }] },
      { title: "AI-agenter som ett team", blocks: [{ type: "p", text: "Jag leder AI-kodagenter som ett utvecklingsteam, med fasta regler för integritet, radering, godkännanden och dokumentation. Det gör att en person kan driva ett projekt av den här storleken och ändå ha kontroll över varje beslut." }] },
    ],
    limits: { title: "Det som förblir privat", text: "Den tekniska designen, datan, metoderna och resultaten. Sidan beskriver bara arbetssättet." },
    closing: "Samma regler byggde sajten du läser: beslut nedskrivna med sina skäl, återanvändning före nyuppfinnande och ärlighet om det som inte är bevisat.",
  },
  {
    key: "feedback",
    kind: "Lokal webbapp, v0.2.0",
    title: "Feedback Intelligence",
    lead: "Kundfeedback samlas i recensioner och kommentarer snabbare än ett team hinner läsa, och en AI-sammanfattning är svår att lita på när man inte ser varför den säger det den säger. Feedback Intelligence klassificerar feedback och gör varje beslut spårbart till sitt underlag.",
    summary: "Feedback Intelligence klassificerar kundfeedback med regler eller AI och gör varje beslut spårbart till sitt underlag. En fallstudie av Dominik Nagy.",
    sections: [
      { title: "Vad jag byggde", blocks: [{ type: "list", items: [
        "En lokal arbetsyta som importerar recensioner och kommentarer.",
        "Klassificering med nyckelordsregler eller en ansluten AI-modell, vald per körning.",
        "Varje beslut sparas med sitt ursprung, så att alla resultat kan spåras tillbaka till texten som gav upphov till dem.",
      ] }, { type: "figure", src: "/img/fi/fi-overview.webp", alt: "Översikten i Feedback Intelligence i Orbital Clarity-temat Kol: ett val mellan en lokal öppen modell, en regelbaslinje och en AI-referens, aktuell datamängd och version samt filter.", caption: "Översikten. Välj vilken metods beslut du vill se och filtrera sedan. Syntetisk demodata." }] },
      { title: "Hur det fungerar", blocks: [{ type: "flow", items: ["Import", "Regler eller AI", "Beslut med ursprung", "Analys", "Granskningsvy"] }, { type: "figure", src: "/img/fi/fi-signal.webp", alt: "En signalsida där andelen leveransförseningar över tid visas som en orange linje mot ett streckat medelvärde, med senaste värde, medelvärde och spann ovanför.", caption: "En signal över tid. Varje punkt öppnar posterna bakom den." }] },
      { title: "Vad jag beslutade och varför", blocks: [{ type: "list", items: [
        "Beständiga jobb och en utkorg, så att en omstart aldrig tappar arbete eller skickar en export två gånger.",
        "Samtycke före varje anrop till extern AI, så att ingen feedback lämnar datorn utan ett tydligt val.",
      ] }] },
      { title: "Belägg", blocks: [{ type: "p", text: "En körning med 10 000 poster klarade en omstart av arbetsprocessen, med varje export räknad. Releasegranskning, tester och genomgång finns i kodförrådet." }, { type: "figure", src: "/img/fi/fi-evaluation.webp", alt: "En utvärderingstabell som jämför en lokal öppen modell, en allmän språkmodell och en regelbaslinje på körstatus, lyckade poster, fel, ämnesträffsäkerhet och makro-F1, märkt som AI-referens och inte mänskligt facit.", caption: "Modelljämförelsen, ärligt märkt: mätt mot en AI-referens, inte mot mänskligt märkt facit." }] },
    ],
    links: [["Kodförråd på GitHub", "https://github.com/Xentiles/feedback-intelligence"]],
    limits: { title: "Det här är inte bevisat än", text: "AI:ns träffsäkerhet på riktig kunddata. Testerna hittills använder syntetisk data, och det finns ingen uppmätt affärsnytta än." },
  },
  {
    key: "notchq",
    kind: "Inbyggd macOS-app, beta",
    title: "NotchQ",
    lead: "När du arbetar med AI-kodverktyg bryts flödet om användningen tar slut mitt i en uppgift, och att kolla hur mycket som finns kvar betyder att du måste lämna det du gör. NotchQ håller det i synfältet.",
    summary: "NotchQ är en macOS-app som visar hur mycket som finns kvar av dina AI-kodverktyg, direkt i MacBookens hack. En fallstudie av Dominik Nagy.",
    sections: [
      { title: "Vad jag byggde", blocks: [{ type: "list", items: [
        "Ett inbyggt verktyg i Swift och AppKit som sitter bredvid kamerahacket på din Mac.",
        "Kvarvarande Codex- och Claude-användning, med tiden då var och en återställs.",
        "Hur färsk varje avläsning är, så att du aldrig agerar på en gammal siffra.",
      ] }] },
      { title: "Hur det fungerar", blocks: [{ type: "flow", items: ["Läs av användning", "Följ återställningar", "Visa färskhet", "Visning vid hacket"] }] },
      { title: "Vad jag beslutade och varför", blocks: [{ type: "list", items: [
        "En inbyggd app i stället för ett webbskal, så att den kan sitta vid hacket och vara lätt.",
        "Signerade uppdateringar i appen, så att betatestare får rättningar utan att installera om.",
        "Återhämtning efter vila, eftersom ett verktyg på en laptop tillbringar halva sitt liv i viloläge.",
      ] }] },
      { title: "Belägg", blocks: [{ type: "p", text: "Signerade uppdateringar i appen, återhämtning efter vila och fixturtester för tolkningen av data." }] },
    ],
    links: [["Kodförråd på GitHub", "https://github.com/Xentiles/NotchQ"]],
    media: { mp4: "/media/notchq-demo.mp4", webm: "/media/notchq-demo.webm", poster: "/media/notchq-poster.jpg", alt: "NotchQ på en MacBook: två små procenttal bredvid kameraskåran för Codex och Claude Code, en meny med återställningstider och inställningsfönstret.", caption: "NotchQ:s lanseringsklipp. Värdena är exempel." },
    limits: { title: "Det här är inte bevisat än", text: "Beteendet på Intel-Macar och äldre macOS-versioner, som inte har verifierats." },
  },
  {
    key: "homelab",
    kind: "Egen infrastruktur, pågående",
    title: "Hemmalabb",
    lead: "Mitt AI-arbete kräver mer datorkraft än en laptop har, och jag är inte alltid hemma. Därför driver jag ett litet labb: tre datorer i ett privat nätverk, där jag för varje uppgift bestämmer vilken som gör jobbet. Det växte fram ur mer än tio år av att hosta spelservrar.",
    summary: "Mitt hemmalabb: en MacBook skickar AI-agentjobb via Tailscale och SSH till en dator hemma, och en laptop kör små lokala modeller. Det växte ur mina spelservrar.",
    sections: [
      { title: "Vad som körs var", blocks: [
        { type: "orbit", zone: "Hemnätverk", outside: "Utanför hemmet", pc: ["Datorn hemma", "AI-agenter, mediaserver"], laptop: ["HP-laptop", "Filer och små lokala modeller"], mac: ["MacBook", "Gränssnitt"], link: "SSH via Tailscale", alt: "Hemnätverket rymmer datorn hemma, som kör AI-agenter och en mediaserver, och HP-laptopen, som har filer och kör små lokala modeller. MacBooken rör sig utanför hemmet och når datorn hemma via SSH genom Tailscale; en punkt färdas från MacBooken till datorn för att visa riktningen.", caption: "Vad som körs var. Adresser, värdnamn och tjänster är utelämnade med avsikt." },
        { type: "list", items: [
          "MacBook: gränssnittet. Jag arbetar från den var som helst och skickar jobb till de andra datorerna.",
          "Datorn hemma: AI-agenter och tyngre experiment, plus en mediaserver och några andra personliga servrar.",
          "HP-laptopen: filer och snabba, små lokala modeller. Indata skickas dit, modellen körs och svaret går direkt tillbaka till den dator som frågade.",
          "Ett privat Tailscale-nätverk binder ihop dem, så jag når datorn via SSH utanför hemmet utan att öppna portar mot internet.",
        ] },
      ] },
      { title: "Hur jobben rör sig", blocks: [{ type: "p", text: "Jag bestämmer för varje uppgift var den körs. Lätt arbete stannar på MacBooken, tunga agentjobb går till datorn och små modellanrop till laptopen. Varje pipeline rapporterar tillbaka, via SSH eller som ett Discordmeddelande när ett steg är klart, så jag vet att ett jobb fungerade utan att sitta framför det." }] },
      { title: "Där det började: spelservrar", blocks: [
        { type: "flow", items: ["Portvidarebefordran", "DDoS-attacker", "Ett domännamn", "Reläer", "Ett privat nätverk"] },
        { type: "p", text: "I mer än tio år har jag hostat servrar för Minecraft, Rust, ARK: Survival Evolved, Unturned och Core Keeper. I början anslöt spelarna direkt till min hemanslutning via vidarebefordrade portar. Längs vägen löste jag det när spelare inte kom in, routningsproblem och servrar som slogs ut när mina Unturned-, Minecraft- och ARK-servrar utsattes för DDoS-attacker." },
        { type: "p", text: "En hemanslutning kan inte stå emot en stor attack, så varje steg exponerade mindre. Ett domännamn gav spelarna en stabil adress, så att servern kunde flytta eller ligga bakom ett relä. Reläer höll min hemadress dold, och senare kombinerade jag metoderna. De senaste åren har jag använt Tailscale i stället för öppna portar, beroende på hur stor servern är." },
      ] },
    ],
    limits: { title: "Inte byggt än", text: "En NAS och en dedikerad server är fortfarande planer. Adresser, värdnamn och åtkomstuppgifter är utelämnade med avsikt." },
    closing: "Spelservrarna lärde mig att exponera så lite som möjligt. Labbet är byggt kring den lärdomen.",
  },
  {
    key: "tournament",
    kind: "Gothia Cup och Partille Cup, sommaren 2023",
    title: "Livesändningsteam på turneringar",
    lead: "På Gothia Cup och Partille Cup sänds tusentals ungdomsmatcher live från automatiska kameror utspridda över planer och hallar i och runt Göteborg. En kamera som tappar betyder en match som familjer långt borta inte kan se. Jag var med i teamet som höll kamerorna igång hela turneringsveckan.",
    summary: "Teamarbete på Gothia Cup och Partille Cup 2023: montera och ställa in automatiska matchkameror, sätta upp 5G-routrar och hålla sändningarna igång hela veckan.",
    sections: [
      { title: "Evenemangen", blocks: [{ type: "p", text: "Partille Cup, handbollsturneringen, pågick 3–8 juli 2023 och planerade att sända runt 2 500 matcher live. Gothia Cup, ungdomsturneringen i fotboll, pågick 16–22 juli och planerade att sända över 2 000 matcher från planer i Göteborg och kringliggande orter. Båda använde automatiska AI-kameror. Siffrorna är arrangörernas egna, publicerade före respektive turnering." }] },
      { title: "Vad vi gjorde", blocks: [{ type: "list", items: [
        "Placerade och monterade kamerorna vid varje plan, och kopplade in dem till ström och nätverk.",
        "Satte upp lokala mobila 5G-routrar så att varje kamera kunde skicka sin ström.",
        "Finjusterade varje kamera: position, objektiv och de små inställningarna, så att hela planen kom med i bild.",
        "Bevakade varje ström för uppkoppling och stabilitet under hela veckan.",
        "Lagade eller justerade varje kamera som behövde det, varje dag under turneringen.",
      ] }] },
      { title: "Ett fel, från början till slut", blocks: [{ type: "p", text: "Under en livesänd match körde en gräsklippare över en kamerakabel vid en av fotbollsplanerna. Vi sprang ut till planen, lagade anslutningen och fick kameran att sända igen medan matcherna fortfarande spelades." }] },
    ],
    links: [["Gothia Cup 2023, arrangörens fakta", "https://gothiacup.se/en/post/all-you-need-to-know-about-gothia-cup-2023"], ["Partille Cup 2023, arrangörens fakta", "https://partillecup.com/en/post/all-you-need-to-know-about-partille-cup-2023"]],
    limits: { title: "Det här påstår sidan inte", text: "Jag arbetade för turneringarna, i teamet som installerade, ställde in och höll kamerorna igång. Kamerorna och sändningsplattformen kom från arrangörernas teknikpartner, och jag har inte designat systemet. Siffrorna om evenemangen är arrangörernas, inte det vårt team hanterade." },
  },
];

const hu: CaseStudy[] = [
  {
    key: "inspection",
    kind: "Most a TakScannél, bizalmas pilotprojekt",
    title: "MI-támogatott épületvizsgálat",
    lead: "A TakScan drónokkal dokumentálja az épületeket, felismeri a károkat, és helyzettel, mérettel és prioritással jelöli az eltéréseket, hogy a tulajdonosok időben léphessenek, és megelőzzék a nagyobb bajt. Én azt az MI-rendszert építem, amely a légi felvételeket vizsgáló szakértőket támogatja. Az MI segít, a szakértő dönt.",
    summary: "Így építek MI-t, amely a TakScan szakértőit segíti az épületek drónfelvételeinek vizsgálatában: elvek, munkaszervezés, minőség. Az MI segít, a szakértő dönt.",
    notice: "Ez egy bizalmas pilotprojekt. Az alábbiak azt írják le, hogyan dolgozom rajta, nem azt, hogy mi épül. Személyesen, amennyire a titoktartás engedi, többet is elmondok.",
    sections: [
      { title: "A projekt", blocks: [{ type: "p", text: "A munka a teljes láncot lefedi, az érzékeny felvételek felelős kezelésétől a szakértők által naponta használt szoftverig, és most egy strukturált ellenőrzési szakaszba lép. Alex Weibull-lal együtt építem a TakScannél (Riventify AB)." }] },
      { title: "Öt alapelv", blocks: [{ type: "cards", items: [
        ["Ember a folyamatban", "Az MI segít, a szakértő dönt. Amit a rendszer javasol, az addig nem számít, amíg egy ember jóvá nem hagyta."],
        ["Bizonyíték a feltételezés helyett", "Az eszközöket és módszereket az alternatívák egymás melletti tesztelésével választom, nem hírnév vagy divat alapján."],
        ["Átláthatóság a bizonytalanságról", "A rendszer megmutatja, mennyire biztos, ahelyett hogy egyetlen válasz mögé rejtené a kételyt."],
        ["Beépített adatvédelem", "Az érzékeny felvételek és ügyféladatok ellenőrzött, helyi környezetben maradnak, és sosem kerülnek a kód mellé."],
        ["Kevesebbet építeni, többet újrahasznosítani", "A bevált nyílt forrású elemek előbb jönnek, mint az egyedi infrastruktúra, így az energia arra megy, ami valóban új."],
      ] }] },
      { title: "Hogyan szervezem a munkát", blocks: [{ type: "list", items: [
        "Minden nagyobb változás egy leírt, dátumozott tervvel kezdődik: a cél, a lehetőségek, a kockázatok, és hogy mit érint. Amíg a tervet nem hagyják jóvá, semmi sem változik.",
        "A rendszer jól elhatárolt részekre oszlik, világos szabályokkal arról, mi hova tartozik, így minden rész önállóan tesztelhető és cserélhető.",
        "Semmi sem törlődik véglegesen. A kivezetett munka archívumba kerül, minden eltávolítás naplózva van, és bármelyik korábbi állapot visszaállítható.",
        "A dokumentáció is eredmény: útmutatók, gyorsindítók, átadási jegyzetek és döntési feljegyzések, hogy bárki ott folytathassa, ahol a munka megállt.",
        "Ha a munka szünetel, előbb leírom az ellenőrzött állapotot és a következő lépéseket.",
        "A döntéseket az indoklásukkal együtt rögzítem, így a későbbi változtatások tudatosak, nem véletlenek.",
        "Ami pénzbe kerül, közös erőforrást érint vagy nem visszafordítható, ahhoz kifejezett jóváhagyás kell.",
      ] }] },
      { title: "Okos költés", blocks: [{ type: "list", items: [
        "A fizetős szolgáltatások keretet jelentenek, és csak ott használom őket, ahol valódi különbséget hoznak. Minden más helyben fut.",
        "Amiért fizettünk, azt nem dobjuk ki. Az eredményeket megőrizzük és újrahasznosíthatóvá tesszük.",
        "A napi munka elfut egy laptopon is; a nehéz feladatok erősebb gépre költözhetnek, de nem függnek tőle.",
        "Minden összehasonlítás a pontosság mellett az időt és a költséget is mérlegeli, így a kompromisszumok láthatók.",
      ] }] },
      { title: "Minőségi elvárások", blocks: [{ type: "list", items: [
        "Minden eredmény visszavezethető a szoftver, a szabályok és az adatok pontos verziójára, amelyek előállították.",
        "A kód, a definíciók, a szabályok és az átnézett rekordok mind verziózottak, és a korábbi verziók megmaradnak.",
        "A gépi javaslatok és az ember által megerősített tények sosem keverednek.",
        "Automatizált tesztek fedik az adatokat és rekordokat kezelő részeket, ahol a hibákat később a legnehezebb megtalálni.",
        "A fontos rekordokról minden írás előtt mentés készül, a beérkező anyagot pedig érkezéskor ellenőrizzük és naplózzuk.",
        "A külső elemeknél bevezetés előtt ellenőrzöm, hogy a licencük megengedi-e a kereskedelmi felhasználást.",
        "Kérem, hogy a saját ötleteimet is megkérdőjelezzék, és irányt váltok, ha a bizonyítékok ezt mutatják.",
      ] }] },
      { title: "MI-ágensek irányítása csapatként", blocks: [{ type: "p", text: "Az MI-alapú kódoló ágenseket fejlesztőcsapatként irányítom, állandó szabályokkal az adatvédelemről, a törlésekről, a jóváhagyásokról és a dokumentációról. Így egyetlen ember is vihet egy ekkora projektet, miközben minden döntés a kezében marad." }] },
    ],
    limits: { title: "Ami bizalmas marad", text: "A műszaki terv, az adatok, a módszerek és az eredmények. Ez az oldal csak a munkamódszert írja le." },
    closing: "Ugyanezek a szabályok építették az oldalt, amit most olvasol: indoklással leírt döntések, újrahasznosítás az újrafeltalálás előtt, és őszinteség arról, ami még nincs bizonyítva.",
  },
  {
    key: "feedback",
    kind: "Helyi webalkalmazás, v0.2.0",
    title: "Feedback Intelligence",
    lead: "Az ügyfélvisszajelzések gyorsabban gyűlnek az értékelésekben és hozzászólásokban, mint ahogy egy csapat el tudja olvasni őket, egy MI-összefoglalóban pedig nehéz megbízni, ha nem látod, miért mondja, amit mond. A Feedback Intelligence osztályozza a visszajelzéseket, és minden döntést visszavezethetővé tesz a bizonyítékáig.",
    summary: "A Feedback Intelligence szabályokkal vagy MI-vel osztályozza a visszajelzéseket, és minden döntést a bizonyítékáig visszavezet. Nagy Dominik esettanulmánya.",
    sections: [
      { title: "Amit építettem", blocks: [{ type: "list", items: [
        "Helyi munkafelület, amely értékeléseket és hozzászólásokat importál.",
        "Osztályozás kulcsszavas szabályokkal vagy csatlakoztatott MI-modellel, futásonként választva.",
        "Minden döntés az eredetével együtt tárolódik, így bármelyik eredmény visszakövethető a szövegig, amely kiváltotta.",
      ] }, { type: "figure", src: "/img/fi/fi-overview.webp", alt: "A Feedback Intelligence áttekintő nézete az Orbital Clarity Szén témájában: választó egy helyi nyílt modell, egy szabályalapú alapvonal és egy MI-referencia között, az aktuális adatkészlet és verzió, valamint szűrők.", caption: "Az áttekintés. Válaszd ki, melyik módszer döntéseit nézed, aztán szűrj. Szintetikus bemutatóadatok." }] },
      { title: "Hogyan működik", blocks: [{ type: "flow", items: ["Import", "Szabályok vagy MI", "Döntések eredettel", "Elemzés", "Áttekintő felület"] }, { type: "figure", src: "/img/fi/fi-signal.webp", alt: "Jelzésoldal, ahol a késedelmes szállítások aránya időben narancssárga vonalként látszik egy szaggatott átlag mellett, fölötte a legutóbbi érték, az átlag és a tartomány.", caption: "Egy jelzés időben. Minden pont megnyitja a mögötte álló rekordokat." }] },
      { title: "Amit eldöntöttem, és miért", blocks: [{ type: "list", items: [
        "Tartós feladatok és kimenő sor (outbox), hogy egy újraindítás se veszítsen el munkát, és egy export se menjen ki kétszer.",
        "Hozzájárulás minden külső MI-hívás előtt, hogy egyetlen visszajelzés se hagyja el a gépet világos döntés nélkül.",
      ] }] },
      { title: "Bizonyíték", blocks: [{ type: "p", text: "Egy 10 000 rekordos futás túlélte a feldolgozó újraindítását, és minden export megvolt. A kiadási áttekintés, a tesztek és a bemutató a repóban vannak." }, { type: "figure", src: "/img/fi/fi-evaluation.webp", alt: "Kiértékelő táblázat, amely egy helyi nyílt modellt, egy általános nyelvi modellt és egy szabályalapú alapvonalat hasonlít össze futási állapot, sikeres rekordok, hibák, témapontosság és makro-F1 szerint, MI-referenciaként jelölve, nem emberi etalonként.", caption: "A modellek összehasonlítása, őszintén címkézve: MI-referenciához mérve, nem emberi címkékhez." }] },
    ],
    links: [["Repó a GitHubon", "https://github.com/Xentiles/feedback-intelligence"]],
    limits: { title: "Amit ez még nem bizonyít", text: "Az MI pontosságát valódi ügyféladatokon. Az eddigi tesztek szintetikus adatokat használnak, és mért üzleti hatás még nincs." },
  },
  {
    key: "notchq",
    kind: "Natív macOS-alkalmazás, béta",
    title: "NotchQ",
    lead: "Ha MI-alapú kódolóeszközökkel dolgozol, és egy feladat közepén elfogy a keret, az megtöri a lendületet, és ha meg akarod nézni, mennyi maradt, ki kell lépned abból, amit csinálsz. A NotchQ szem előtt tartja.",
    summary: "A NotchQ egy macOS-alkalmazás, amely a MacBook notch-ában mutatja, mennyi maradt az MI-kódolóeszközök keretéből. Nagy Dominik esettanulmánya.",
    sections: [
      { title: "Amit építettem", blocks: [{ type: "list", items: [
        "Natív Swift és AppKit segédprogram, amely a Mac kameranyílása mellett ül.",
        "A hátralévő Codex- és Claude-keret, és hogy mikor áll vissza.",
        "Mennyire friss minden adat, hogy sose egy elavult szám alapján dönts.",
      ] }] },
      { title: "Hogyan működik", blocks: [{ type: "flow", items: ["Használat beolvasása", "Visszaállások követése", "Frissesség jelzése", "Kijelzés a nyílás mellett"] }] },
      { title: "Amit eldöntöttem, és miért", blocks: [{ type: "list", items: [
        "Natív alkalmazás webes csomagoló helyett, hogy a kameranyílás mellett élhessen és könnyű maradjon.",
        "Aláírt, alkalmazáson belüli frissítések, hogy a bétatesztelők újratelepítés nélkül kapják meg a javításokat.",
        "Helyreállás alvás és ébredés után, mert egy laptopos segédprogram az élete felét alvó gépen tölti.",
      ] }] },
      { title: "Bizonyíték", blocks: [{ type: "p", text: "Aláírt alkalmazáson belüli frissítések, helyreállás alvás és ébredés után, és fixture-tesztek a feldolgozáshoz." }] },
    ],
    links: [["Repó a GitHubon", "https://github.com/Xentiles/NotchQ"]],
    media: { mp4: "/media/notchq-demo.mp4", webm: "/media/notchq-demo.webm", poster: "/media/notchq-poster.jpg", alt: "A NotchQ egy MacBookon: két kis százalékérték a kameranyílás mellett a Codexhez és a Claude Code-hoz, egy menü a visszaállási időkkel és a beállítások ablaka.", caption: "A NotchQ bemutatóklipje. Az értékek illusztratívak." },
    limits: { title: "Amit ez még nem bizonyít", text: "A működést Intel-alapú Maceken és régebbi macOS-verziókon, ezeket még nem ellenőriztem." },
  },
  {
    key: "homelab",
    kind: "Saját infrastruktúra, folyamatban",
    title: "Otthoni labor",
    lead: "Az MI-munkámhoz több számítási kapacitás kell, mint amennyi egy laptopban van, és nem mindig vagyok otthon. Ezért egy kis labort üzemeltetek: három gép egy privát hálózaton, és feladatonként döntöm el, melyik végezze a munkát. Több mint tíz év játékszerver-üzemeltetésből nőtt ki.",
    summary: "Otthoni laborom: a MacBook Tailscale-en és SSH-n küld MI-ágensfeladatokat egy otthoni gépre, egy laptop kis helyi modelleket futtat. Játékszerverekből nőtt ki.",
    sections: [
      { title: "Mi hol fut", blocks: [
        { type: "orbit", zone: "Otthoni hálózat", outside: "Otthonon kívül", pc: ["Otthoni PC", "MI-ágensek, médiaszerver"], laptop: ["HP laptop", "Fájlok és kis helyi modellek"], mac: ["MacBook", "Kezelőfelület"], link: "SSH Tailscale-en át", alt: "Az otthoni hálózatban van az otthoni PC, amely MI-ágenseket és egy médiaszervert futtat, és a HP laptop, amely fájlokat tárol és kis helyi modelleket futtat. A MacBook otthonon kívül mozog, és Tailscale-en keresztül SSH-n éri el az otthoni PC-t; egy pont a MacBooktól a PC felé halad, hogy jelezze az irányt.", caption: "Mi hol fut. A címeket, gépneveket és szolgáltatásokat szándékosan kihagytam." },
        { type: "list", items: [
          "MacBook: a kezelőfelület. Bárhonnan dolgozom róla, és innen küldök munkát a többi gépre.",
          "Otthoni PC: MI-ágensek és nehezebb kísérletek, emellett egy médiaszerver és néhány más személyes szerver.",
          "HP laptop: fájlok, valamint gyors, kis helyi modellek. A bemenet odamegy, a modell lefut, és a kimenet egyenesen visszakerül ahhoz a géphez, amelyik kérte.",
          "Egy privát Tailscale-hálózat köti össze őket, így otthonon kívülről is elérem SSH-n a gépet anélkül, hogy portot nyitnék az internet felé.",
        ] },
      ] },
      { title: "Hogyan mozog a munka", blocks: [{ type: "p", text: "Feladatonként döntöm el, mi hol fusson. A könnyű munka a MacBookon marad, a nehéz ágensfeladatok az otthoni gépre mennek, a kis modellhívások pedig a laptopra. Minden folyamat visszajelez, SSH-n vagy Discord-üzenetben, amikor egy lépés elkészül, így akkor is tudom, hogy egy feladat sikerült, ha nem ülök előtte." }] },
      { title: "Ahol elkezdődött: játékszerverek", blocks: [
        { type: "flow", items: ["Porttovábbítás", "DDoS-támadások", "Egy domainnév", "Relay szerverek", "Egy privát hálózat"] },
        { type: "p", text: "Több mint tíz éve üzemeltetek szervereket Minecrafthoz, Rusthoz, az ARK: Survival Evolvedhez, az Unturnedhez és a Core Keeperhez. Eleinte a játékosok továbbított portokon át közvetlenül az otthoni internetkapcsolatomhoz csatlakoztak. Közben megoldottam, amikor a játékosok nem tudtak csatlakozni, útválasztási gondokat, és leállt szervereket, amikor az Unturned-, Minecraft- és ARK-szervereimet DDoS-támadás érte." },
        { type: "p", text: "Egy otthoni kapcsolat nem tud elnyelni egy nagy támadást, ezért minden lépéssel kevesebbet tettem ki a netre. Egy domainnév stabil címet adott a játékosoknak, így a szerver költözhetett, vagy egy relay szerver mögé kerülhetett. A relay szerverek elrejtették az otthoni címemet, később pedig kombináltam ezeket a megoldásokat. Az utóbbi években nyitott portok helyett Tailscale-t használok, attól függően, mekkora a szerver." },
      ] },
    ],
    limits: { title: "Ami még nincs kész", text: "Egy NAS és egy dedikált szerver egyelőre csak terv. A címeket, gépneveket és hozzáférési adatokat szándékosan kihagytam." },
    closing: "A játékszerverek megtanították, hogy a lehető legkevesebbet tegyem ki a netre. A labor erre a tanulságra épül.",
  },
  {
    key: "tournament",
    kind: "Gothia Cup és Partille Cup, 2023 nyara",
    title: "Élő közvetítések technikai csapata",
    lead: "A Gothia Cupon és a Partille Cupon több ezer utánpótlásmeccset közvetítenek élőben automata kamerákról, amelyek Göteborgban és környékén, pályákon és csarnokokban vannak szétszórva. Ha egy kamera kiesik, azt a meccset nem láthatják a távol élő családok. Annak a csapatnak a tagja voltam, amely az egész tornahéten működésben tartotta ezeket a kamerákat.",
    summary: "Csapatmunka a 2023-as Gothia és Partille Cupon: automata meccskamerák felszerelése és beállítása, 5G-routerek, és az élő adások fenntartása egész héten.",
    sections: [
      { title: "A rendezvények", blocks: [{ type: "p", text: "A Partille Cup kézilabdatornát 2023. július 3. és 8. között rendezték, és nagyjából 2500 meccs élő közvetítését tervezték. A Gothia Cup utánpótlás-labdarúgótornát július 16. és 22. között tartották, és több mint 2000 meccset terveztek élőben közvetíteni Göteborg és a környező városok pályáiról. Mindkettő automata MI-kamerákat használt. A számok a szervezők saját adatai, amelyeket a tornák előtt tettek közzé." }] },
      { title: "Amit csináltunk", blocks: [{ type: "list", items: [
        "Elhelyeztük és felszereltük a kamerákat minden pályánál, és bekötöttük őket az áramba és a hálózatba.",
        "Helyi mobil 5G-routereket telepítettünk, hogy minden kamera el tudja küldeni az adását.",
        "Minden kamerát pontosan beállítottunk: a helyzetét, az objektívét és a finombeállításait, hogy az egész pálya képben legyen.",
        "Egész héten figyeltük minden adás kapcsolatát és stabilitását.",
        "Megjavítottunk vagy újraállítottunk minden kamerát, amelyiknek szüksége volt rá, a torna minden napján.",
      ] }] },
      { title: "Egy hiba az elejétől a végéig", blocks: [{ type: "p", text: "Egy élőben közvetített meccs alatt az egyik focipályánál egy fűnyíró átment egy kamera kábelén. Kirohantunk a pályára, megjavítottuk a csatlakozást, és a kamera újra adott, miközben a meccsek még folytak." }] },
    ],
    links: [["Gothia Cup 2023, a szervező adatai", "https://gothiacup.se/en/post/all-you-need-to-know-about-gothia-cup-2023"], ["Partille Cup 2023, a szervező adatai", "https://partillecup.com/en/post/all-you-need-to-know-about-partille-cup-2023"]],
    limits: { title: "Amit ez az oldal nem állít", text: "A tornáknak dolgoztam, abban a csapatban, amely telepítette, beállította és működésben tartotta a kamerákat. A kamerák és a közvetítési platform a szervezők technológiai partnerétől származtak, a rendszert nem én terveztem. A rendezvények számai a szervezők adatai, nem azt mutatják, mennyit kezelt a csapatunk." },
  },
];

export const work: Record<Lang, CaseStudy[]> = { en, sv, hu };
export const workUi = {
  en: { back: "Back to all work", next: "Next project", label: "Case study" },
  sv: { back: "Tillbaka till alla projekt", next: "Nästa projekt", label: "Fallstudie" },
  hu: { back: "Vissza az összes munkához", next: "Következő projekt", label: "Esettanulmány" },
} as const;
