import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Profile = {
  website: string;
  peaEligible: boolean;
  overview: string;
  products: string[];
  customers: string;
  suppliers: string;
  competitors: string;
  moat: string;
  watch: string;
  questions: string[];
};

const P = (
  website: string,
  peaEligible: boolean,
  overview: string,
  products: string[],
  customers: string,
  suppliers: string,
  competitors: string,
  moat: string,
  watch: string,
  questions: string[]
): Profile => ({
  website,
  peaEligible,
  overview,
  products,
  customers,
  suppliers,
  competitors,
  moat,
  watch,
  questions,
});

const profiles: Record<string, Profile> = {
  AMD: P(
    "https://www.amd.com",
    false,
    "AMD est un concepteur fabless de processeurs et d'accélérateurs. Sa croissance repose sur les CPU EPYC pour serveurs, les GPU Instinct pour l'IA et les puces Ryzen, avec une fabrication principalement externalisée à TSMC.",
    [
      "CPU EPYC et Ryzen",
      "GPU Instinct et Radeon",
      "FPGA et systèmes adaptatifs Xilinx",
      "Puces semi-personnalisées pour consoles",
    ],
    "Hyperscalers, constructeurs de serveurs et PC, entreprises, centres HPC et fabricants de consoles.",
    "TSMC pour la fabrication avancée ; partenaires de packaging, mémoire HBM et substrats.",
    "NVIDIA sur les accélérateurs IA ; Intel sur les CPU ; puces internes des hyperscalers.",
    "Portefeuille CPU + GPU + FPGA, architecture chiplet maîtrisée et alternative crédible aux plateformes dominantes.",
    "Adoption de la gamme Instinct, gains de parts d'EPYC, disponibilité HBM et progression de l'écosystème logiciel ROCm.",
    [
      "ROCm peut-il réduire durablement l'écart avec CUDA ?",
      "Les marges IA convergeront-elles vers celles de NVIDIA ?",
      "AMD peut-il sécuriser assez de capacité HBM et de packaging avancé ?",
    ]
  ),
  ASML: P(
    "https://www.asml.com",
    true,
    "ASML fournit les systèmes de lithographie qui gravent les circuits intégrés. Il est l'unique fournisseur de machines EUV en production et occupe aussi une position forte en DUV et dans les logiciels de contrôle du procédé.",
    [
      "Systèmes EUV et High-NA EUV",
      "Systèmes DUV immersion et dry",
      "Métrologie et inspection",
      "Services, pièces et logiciels",
    ],
    "TSMC, Samsung, Intel et les principaux fabricants mondiaux de semi-conducteurs.",
    "Carl Zeiss SMT pour l'optique ; réseau mondial de fournisseurs mécatroniques et de composants de précision.",
    "Nikon et Canon en DUV ; aucune alternative industrielle comparable en EUV.",
    "Monopole technologique EUV, base installée génératrice de services et décennies de R&D co-développées avec ses fournisseurs.",
    "Rampe High-NA, intensité lithographique des nouveaux nœuds, capex des fondeurs et restrictions d'exportation.",
    [
      "À quel rythme High-NA sera-t-il adopté ?",
      "Quel impact durable des contrôles export vers la Chine ?",
      "Les clients peuvent-ils lisser fortement leurs dépenses après le cycle IA ?",
    ]
  ),
  "ASUSTeK Computer": P(
    "https://www.asus.com",
    false,
    "ASUS conçoit des PC, cartes mères, cartes graphiques, serveurs et équipements gaming. Le groupe combine une marque grand public mondiale et une activité de plateformes matérielles pour entreprises et centres de données.",
    [
      "PC portables et desktops",
      "Cartes mères et cartes graphiques",
      "Serveurs et stations de travail",
      "Gaming ROG, écrans et réseaux",
    ],
    "Distributeurs IT, consommateurs, gamers, intégrateurs et entreprises.",
    "Intel, AMD, NVIDIA, fabricants de mémoire, d'écrans et sous-traitants électroniques.",
    "Acer, MSI, Gigabyte, Lenovo, Dell et HP.",
    "Marques ASUS/ROG reconnues, expertise carte mère et large réseau de distribution.",
    "Mix gaming et IA PC, croissance des serveurs GPU, discipline des stocks et marges hors PC.",
    [
      "L'activité serveurs peut-elle devenir significative ?",
      "Quelle cyclicité des composants et des stocks ?",
      "La différenciation de marque résiste-t-elle à la pression tarifaire ?",
    ]
  ),
  Airbus: P(
    "https://www.airbus.com",
    true,
    "Airbus est un groupe aéronautique européen organisé autour des avions commerciaux, des hélicoptères et de la défense-spatial. La valeur dépend surtout de la montée des cadences de production et d'un carnet de commandes de long terme.",
    [
      "Familles A220, A320, A330 et A350",
      "Hélicoptères civils et militaires",
      "Avions militaires, satellites et systèmes spatiaux",
      "Services et maintenance",
    ],
    "Compagnies aériennes, loueurs, gouvernements, forces armées et opérateurs spatiaux.",
    "Safran, Rolls-Royce, RTX/Pratt & Whitney, Spirit AeroSystems et vaste chaîne de sous-traitants.",
    "Boeing, Embraer, COMAC ; Leonardo et acteurs défense-spatial.",
    "Duopole mondial des avions commerciaux, barrières de certification et carnet de commandes donnant une forte visibilité.",
    "Cadences A320/A350, disponibilité moteurs et aérostructures, génération de trésorerie et exécution défense-spatial.",
    [
      "La chaîne d'approvisionnement peut-elle suivre les cadences visées ?",
      "Quels coûts de redressement dans Space Systems ?",
      "Le duopole conserve-t-il son pouvoir de prix face aux compagnies ?",
    ]
  ),
  "Applied Materials": P(
    "https://www.appliedmaterials.com",
    false,
    "Applied Materials est le premier fournisseur diversifié d'équipements de fabrication de semi-conducteurs. Il intervient dans le dépôt, la gravure, l'implantation, la métrologie et les technologies d'affichage.",
    [
      "Dépôt CVD/PVD et épitaxie",
      "CMP, implantation ionique et traitement thermique",
      "Métrologie et contrôle",
      "Équipements d'affichage et services",
    ],
    "Fondeurs logiques, fabricants de mémoire et producteurs d'écrans.",
    "Sous-traitants de précision, composants électroniques, vide, gaz et optique.",
    "Lam Research, Tokyo Electron, KLA et ASML selon les étapes du procédé.",
    "Portefeuille couvrant de nombreuses étapes critiques, grande base installée et co-développement étroit avec les fabricants de puces.",
    "Besoins liés au gate-all-around, backside power, packaging avancé et reprise du cycle mémoire.",
    [
      "La Chine restera-t-elle un moteur malgré les restrictions ?",
      "Quelle part de valeur Applied captera-t-il dans le packaging avancé ?",
      "Le cycle mémoire peut-il retarder la croissance ?",
    ]
  ),
  "Arm Holdings": P(
    "https://www.arm.com",
    false,
    "Arm conçoit et licencie des architectures CPU et des blocs de propriété intellectuelle. Son modèle associe licences initiales et royalties sur chaque puce livrée, des smartphones jusqu'aux serveurs et à l'automobile.",
    [
      "Architectures Arm et cœurs CPU",
      "Plateformes Neoverse pour infrastructures",
      "IP graphique et système",
      "Outils et licences d'architecture",
    ],
    "Concepteurs de puces, fabricants de smartphones, hyperscalers, équipementiers automobiles et IoT.",
    "Talents R&D et outils EDA ; modèle peu capitalistique sans fabrication propre.",
    "RISC-V, x86 d'Intel/AMD et architectures propriétaires.",
    "Écosystème logiciel massif, efficacité énergétique et présence quasi universelle dans le mobile.",
    "Part de marché Neoverse, valeur par puce, adoption automobile et évolution des accords de licence.",
    [
      "RISC-V érodera-t-il les royalties à long terme ?",
      "Arm peut-il augmenter ses prix sans pousser les clients vers des alternatives ?",
      "Quelle vitesse de pénétration dans les data centers ?",
    ]
  ),
  "Atos (Eviden)": P(
    "https://www.atos.net",
    true,
    "Atos fournit des services numériques, de cybersécurité et de calcul avancé ; la marque Eviden regroupe notamment les serveurs BullSequana et les activités HPC. La fiche doit être lue avec le risque financier et la transformation du groupe.",
    [
      "Infogérance et services numériques",
      "Serveurs BullSequana HPC/IA",
      "Cybersécurité et calcul quantique",
      "Cloud privé et décarbonation IT",
    ],
    "Administrations, défense, recherche, industrie et grandes entreprises européennes.",
    "Intel, AMD, NVIDIA, fabricants de mémoire et partenaires logiciels/cloud.",
    "Capgemini, Sopra Steria, Accenture, HPE, Lenovo et 2CRSi sur certains appels d'offres HPC.",
    "Savoir-faire européen souverain en supercalcul, certifications sécurité et base de grands contrats.",
    "Restructuration financière, commandes BullSequana, cessions d'actifs et retour à une génération de trésorerie normale.",
    [
      "Le périmètre restructuré est-il viable et financé ?",
      "Les talents et clients resteront-ils pendant la transformation ?",
      "Eviden peut-il convertir sa technologie en marges durables ?",
    ]
  ),
  "Axelera AI": P(
    "https://axelera.ai",
    false,
    "Axelera AI est une société fabless néerlandaise qui développe des accélérateurs d'inférence IA pour l'edge et le data center. Sa technologie Digital In-Memory Computing vise à réduire les mouvements de données et la consommation.",
    [
      "AIPU Metis et Europa",
      "Cartes PCIe et systèmes edge",
      "SDK Voyager",
      "IP Digital In-Memory Computing",
    ],
    "Intégrateurs de vision, industrie, sécurité, retail, robotique et futurs opérateurs de calcul IA.",
    "Fondeurs, packaging, mémoire, fabricants de cartes et partenaires de modèles logiciels.",
    "NVIDIA Jetson, Hailo, Qualcomm, Intel, AMD et autres accélérateurs edge.",
    "Architecture propriétaire efficace, pile matériel-logiciel européenne et positionnement coût/performance différencié.",
    "Mise en production des puces, conversion des pilotes en volumes et élargissement du catalogue de modèles Voyager.",
    [
      "La société financera-t-elle la montée en volume ?",
      "Le logiciel sera-t-il assez mature face à CUDA/TensorRT ?",
      "Quels clients atteindront une production significative ?",
    ]
  ),
  Bouygues: P(
    "https://www.bouygues.com",
    true,
    "Bouygues est un conglomérat français présent dans la construction, les services multi-techniques via Equans, les télécoms et les médias. Son profil combine activités cycliques de projets et revenus plus récurrents.",
    [
      "Construction et travaux publics",
      "Énergies et services Equans",
      "Bouygues Telecom",
      "TF1 et immobilier",
    ],
    "États, collectivités, entreprises, opérateurs d'infrastructures, abonnés télécoms et annonceurs.",
    "Matériaux de construction, équipements électriques, sous-traitants, contenus et infrastructures réseau.",
    "Vinci, Eiffage, Spie, Orange, Iliad, Altice et groupes médias.",
    "Portefeuille diversifié, savoir-faire de grands projets, base télécom récurrente et montée en puissance d'Equans.",
    "Synergies et marges d'Equans, discipline sur les grands contrats, marché télécom français et cash-flow.",
    [
      "Equans atteindra-t-il durablement ses objectifs de marge ?",
      "Quel risque de dépassement sur les grands projets ?",
      "La concurrence télécom limitera-t-elle la génération de cash ?",
    ]
  ),
  "Dassault Aviation": P(
    "https://www.dassault-aviation.com",
    true,
    "Dassault Aviation produit les avions de combat Rafale et les jets d'affaires Falcon. Le groupe bénéficie d'un carnet défense élevé, d'une ingénierie propriétaire et d'une structure financière solide.",
    [
      "Rafale et systèmes militaires",
      "Jets d'affaires Falcon",
      "Maintenance et soutien",
      "Ingénierie et systèmes de mission",
    ],
    "États et forces aériennes, entreprises, particuliers fortunés et opérateurs de jets.",
    "Safran, Thales, sous-traitants aéronautiques et fournisseurs de matériaux/électronique.",
    "Lockheed Martin, Boeing, Saab, Gulfstream et Bombardier.",
    "Souveraineté technologique, maîtrise d'œuvre complète, succès export du Rafale et participation stratégique dans Thales.",
    "Livraisons Rafale, nouvelles commandes export, certification Falcon 10X et capacité de la supply chain.",
    [
      "Les fournisseurs peuvent-ils suivre l'accélération des cadences ?",
      "Le Falcon 10X respectera-t-il calendrier et budget ?",
      "Quelle normalisation après le cycle de commandes Rafale ?",
    ]
  ),
  "Dassault Systèmes": P(
    "https://www.3ds.com",
    true,
    "Dassault Systèmes édite des logiciels de conception 3D, simulation et gestion du cycle de vie des produits. La plateforme 3DEXPERIENCE relie ingénierie, production et données dans de nombreux secteurs.",
    [
      "CATIA, SOLIDWORKS et ENOVIA",
      "SIMULIA et DELMIA",
      "3DEXPERIENCE",
      "Solutions sciences de la vie Medidata",
    ],
    "Aéronautique, automobile, industrie, construction, sciences de la vie et PME de conception.",
    "Infrastructure cloud, partenaires intégrateurs et talents logiciels ; peu de fournisseurs physiques critiques.",
    "Siemens Digital Industries Software, PTC, Autodesk, Ansys et Oracle.",
    "Coûts de changement élevés, formats et processus intégrés, base installée mondiale et profondeur fonctionnelle.",
    "Transition vers les abonnements/cloud, adoption de 3DEXPERIENCE et redressement de Medidata.",
    [
      "La transition cloud accélérera-t-elle la croissance organique ?",
      "Medidata retrouvera-t-il une dynamique compétitive ?",
      "L'IA générative modifie-t-elle la valeur des outils de CAO ?",
    ]
  ),
  "Dell Technologies": P(
    "https://www.dell.com",
    false,
    "Dell vend des PC, serveurs, stockage et solutions d'infrastructure. Le groupe est un canal majeur de déploiement des serveurs IA mais opère sur des marchés matériels concurrentiels et à marges contenues.",
    [
      "PC et stations de travail",
      "Serveurs PowerEdge",
      "Stockage Dell EMC",
      "Services, financement et solutions IA",
    ],
    "Entreprises, administrations, PME, hyperscalers secondaires et consommateurs.",
    "Intel, AMD, NVIDIA, fabricants de mémoire/stockage, ODM et sous-traitants.",
    "HPE, Lenovo, Supermicro, Cisco et constructeurs asiatiques.",
    "Échelle mondiale, relations clients entreprises, force commerciale et portefeuille complet du poste de travail au data center.",
    "Carnet de serveurs IA, conversion du chiffre d'affaires en cash, disponibilité GPU et pression sur les marges.",
    [
      "Les serveurs IA créeront-ils une marge supérieure au matériel traditionnel ?",
      "Quelle durabilité du cycle de renouvellement PC ?",
      "Dell peut-il différencier son offre face aux ODM ?",
    ]
  ),
  Equans: P(
    "https://www.equans.com",
    false,
    "Equans, filiale de Bouygues, fournit des services multi-techniques dans l'énergie, le génie électrique, le CVC, les télécoms et la maintenance. Il accompagne notamment les bâtiments industriels et data centers.",
    [
      "Installations électriques et CVC",
      "Services énergétiques",
      "Automatisation et digital",
      "Maintenance multi-technique",
    ],
    "Industrie, data centers, infrastructures, collectivités et bâtiments tertiaires.",
    "Équipementiers électriques, fabricants HVAC, sous-traitants locaux et énergie.",
    "Spie, Vinci Energies, Eiffage Énergie Systèmes, Engie Solutions et acteurs locaux.",
    "Couverture géographique, compétences multi-techniques et contrats longs de maintenance.",
    "Marge opérationnelle, croissance data centers, intégration au groupe Bouygues et discipline contractuelle.",
    [
      "La marge peut-elle converger vers les meilleurs pairs ?",
      "Quelle exposition aux contrats à prix fixe ?",
      "Les besoins de main-d'œuvre limiteront-ils la croissance ?",
    ]
  ),
  "Gigabyte Technology": P(
    "https://www.gigabyte.com",
    false,
    "Gigabyte conçoit des cartes mères, cartes graphiques, serveurs et plateformes de calcul. Sa filiale/activité entreprise bénéficie de la demande en infrastructures GPU et en refroidissement avancé.",
    [
      "Cartes mères et GPU",
      "Serveurs GPU/HPC",
      "Stations de travail",
      "Solutions de refroidissement et edge",
    ],
    "Distributeurs, gamers, intégrateurs, entreprises, laboratoires et opérateurs de data centers.",
    "Intel, AMD, NVIDIA, mémoire, alimentation et sous-traitants électroniques.",
    "ASUS, MSI, Supermicro, Inventec et autres ODM taïwanais.",
    "Expertise carte/serveur, rapidité d'intégration des nouvelles puces et portefeuille large.",
    "Croissance serveurs IA, mix produit, capacité d'approvisionnement GPU et niveau des stocks.",
    [
      "Le mix serveurs améliorera-t-il durablement les marges ?",
      "Quelle dépendance aux allocations NVIDIA ?",
      "La marque peut-elle gagner des grands comptes data center ?",
    ]
  ),
  "Haffner Energy": P(
    "https://www.haffner-energy.com",
    true,
    "Haffner Energy développe des solutions de thermolyse de biomasse pour produire gaz renouvelable, hydrogène, méthanol et carburant aérien durable, avec coproduction de biochar et CO₂ biogénique.",
    [
      "Modules HYNOCA et SYNOCA",
      "Hypergas et hydrogène renouvelable",
      "Brique SAFNOCA pour SAF",
      "Biochar, CO₂ biogénique et services",
    ],
    "Industriels, producteurs d'énergie et carburants, collectivités et développeurs de projets de décarbonation.",
    "Biomasse résiduelle, équipementiers industriels, partenaires EPC et technologies aval Fischer-Tropsch/ATJ.",
    "Électrolyseurs, gazéification, pyrolyse et autres voies biomasse-to-X.",
    "Plus de trente ans d'expérience, portefeuille de brevets et capacité à valoriser plusieurs produits issus d'une même biomasse.",
    "Montée en régime du site de Marolles, commandes industrielles, partenariats SAF et financement du passage à l'échelle.",
    [
      "Les démonstrateurs se convertiront-ils en commandes répétables ?",
      "Quel besoin de financement avant l'équilibre ?",
      "La disponibilité et le coût de biomasse durable limiteront-ils les projets ?",
    ]
  ),
  "Hewlett Packard Enterprise": P(
    "https://www.hpe.com",
    false,
    "HPE fournit serveurs, stockage, réseaux et solutions de cloud hybride aux entreprises. Il possède une position forte dans le HPC via Cray et développe une offre d'infrastructure IA intégrée.",
    [
      "Serveurs ProLiant",
      "Supercalculateurs HPE Cray",
      "Stockage Alletra",
      "Réseaux Aruba et plateforme GreenLake",
    ],
    "Grandes entreprises, gouvernements, universités, centres HPC et opérateurs télécoms.",
    "Intel, AMD, NVIDIA, fabricants de mémoire/stockage et sous-traitants.",
    "Dell, Lenovo, Cisco, Supermicro, NetApp et clouds publics.",
    "Base clients entreprise, propriété intellectuelle HPC/Cray et modèle de consommation GreenLake.",
    "Commandes de systèmes IA, intégration réseau, revenus récurrents GreenLake et maîtrise du besoin en fonds de roulement.",
    [
      "Les systèmes IA seront-ils suffisamment rentables ?",
      "GreenLake peut-il rivaliser avec les clouds publics ?",
      "L'intégration des actifs réseau créera-t-elle les synergies attendues ?",
    ]
  ),
  Iceotope: P(
    "https://www.iceotope.com",
    false,
    "Iceotope développe un refroidissement liquide monophasé dit Precision Liquid Cooling. Un fluide diélectrique circule au plus près de l'ensemble des composants dans des châssis scellés compatibles avec des racks standards.",
    [
      "Châssis Compute refroidis par liquide",
      "Solutions Edge autonomes",
      "IP de refroidissement direct-to-everything",
      "Laboratoires, intégration et support",
    ],
    "Opérateurs HPC/IA, entreprises, télécoms, défense, edge et partenaires OEM.",
    "Fluides diélectriques, pompes, échangeurs, châssis et partenaires serveurs Dell/HPE.",
    "Submer, LiquidStack, refroidissement direct-to-chip, Motivair/Schneider et solutions internes OEM.",
    "Portefeuille de plus de 200 brevets publiés ou en demande, refroidissement de tous les composants et intégration en rack classique.",
    "Adoption par les OEM, capacité à industrialiser, nouveaux financements et densité croissante des accélérateurs IA.",
    [
      "La technologie s'imposera-t-elle face au direct-to-chip ?",
      "Les OEM standardiseront-ils les châssis scellés ?",
      "Quel modèle économique entre vente de systèmes et licences IP ?",
    ]
  ),
  Intel: P(
    "https://www.intel.com",
    false,
    "Intel conçoit et fabrique des processeurs et cherche à redevenir une fonderie de pointe ouverte à des clients externes. Le dossier associe franchise x86, lourds investissements industriels et défi d'exécution technologique.",
    [
      "CPU Xeon et Core",
      "Accélérateurs Gaudi et GPU",
      "Fonderie Intel Foundry",
      "Réseau, edge et logiciels",
    ],
    "Constructeurs PC/serveurs, entreprises, hyperscalers, gouvernements et futurs clients de fonderie.",
    "Équipementiers comme ASML/Applied Materials, matériaux, substrats et TSMC pour certains produits.",
    "AMD, NVIDIA, TSMC, Arm et puces internes des hyperscalers.",
    "Échelle installée x86, actifs industriels occidentaux, relations OEM et soutien stratégique public.",
    "Exécution des nouveaux nœuds, clients Foundry, compétitivité Xeon/Gaudi et trajectoire de cash-flow.",
    [
      "Intel Foundry peut-il attirer des clients externes majeurs ?",
      "Les dépenses d'usines produiront-elles un rendement suffisant ?",
      "La part x86 se stabilisera-t-elle ?",
    ]
  ),
  "Lenovo Group": P(
    "https://www.lenovo.com",
    false,
    "Lenovo est le premier fabricant mondial de PC et développe les serveurs, le stockage, les services et les terminaux Motorola. Sa taille lui donne un fort levier opérationnel mais les marges matérielles restent faibles.",
    [
      "PC ThinkPad/IdeaPad",
      "Serveurs et stockage ISG",
      "Smartphones Motorola",
      "Services et solutions",
    ],
    "Consommateurs, entreprises, administrations, distributeurs et opérateurs télécoms.",
    "Intel, AMD, NVIDIA, Qualcomm, fabricants d'écrans/mémoire et ODM.",
    "HP, Dell, Apple, Acer, HPE, Supermicro et fabricants chinois.",
    "Échelle achats/logistique, marque ThinkPad, distribution mondiale et portefeuille multi-terminal.",
    "Rentabilité de l'infrastructure IA, reprise PC, mix services et gestion du BFR.",
    [
      "ISG atteindra-t-il une rentabilité durable ?",
      "Les AI PC provoqueront-ils un vrai cycle de renouvellement ?",
      "Quels risques géopolitiques pèsent sur la chaîne mondiale ?",
    ]
  ),
  LiquidStack: P(
    "https://liquidstack.com",
    false,
    "LiquidStack conçoit des systèmes de refroidissement liquide direct-to-chip et par immersion, notamment des solutions biphasées pour très fortes densités de calcul.",
    [
      "DataTank biphasé",
      "Immersion monophasée",
      "Direct-to-chip",
      "Unités de distribution et services d'intégration",
    ],
    "Hyperscalers, opérateurs de data centers, HPC, IA et edge industriel.",
    "Fluides spécialisés, échangeurs, pompes, composants mécaniques et partenaires serveurs.",
    "Submer, Iceotope, CoolIT, Motivair et solutions développées par les OEM.",
    "Expérience de l'immersion biphasée, portefeuille de brevets et capacité à couvrir plusieurs architectures liquides.",
    "Déploiements commerciaux, réglementation des fluides, partenariats OEM et passage aux racks très haute densité.",
    [
      "Le biphasé restera-t-il économiquement et réglementairement attractif ?",
      "Quelle part du marché ira au direct-to-chip ?",
      "La société peut-elle industrialiser et assurer le service mondial ?",
    ]
  ),
  "Micron Technology": P(
    "https://www.micron.com",
    false,
    "Micron fabrique des mémoires DRAM, NAND et HBM. Le groupe est l'un des trois grands producteurs mondiaux de DRAM et bénéficie de l'augmentation du contenu mémoire des serveurs IA.",
    ["DRAM et DDR", "HBM pour accélérateurs IA", "NAND et SSD", "Mémoire automobile et embarquée"],
    "Data centers, fabricants de PC/smartphones, automobile, industrie et distributeurs.",
    "Équipements de fabrication, wafers, gaz, produits chimiques et packaging.",
    "Samsung Electronics, SK hynix et Kioxia/Western Digital en NAND.",
    "Échelle technologique, portefeuille DRAM/NAND et qualification longue auprès des clients.",
    "Rampe HBM, discipline d'offre DRAM/NAND, nouveaux fabs soutenus publiquement et intensité capitalistique.",
    [
      "Micron gagnera-t-il une part durable de la HBM ?",
      "Le cycle mémoire restera-t-il discipliné ?",
      "Les nouveaux investissements dilueront-ils le rendement sur capital ?",
    ]
  ),
  Microsoft: P(
    "https://www.microsoft.com",
    false,
    "Microsoft combine logiciels de productivité, cloud Azure, cybersécurité, gaming et plateformes développeurs. Sa distribution entreprise lui permet d'intégrer l'IA dans un portefeuille très large.",
    [
      "Microsoft 365 et Dynamics",
      "Azure",
      "GitHub et outils développeurs",
      "Security, Windows, Xbox et Copilot",
    ],
    "Entreprises, administrations, développeurs, PME et consommateurs.",
    "NVIDIA/AMD, fabricants de serveurs, énergie et opérateurs de data centers ; OpenAI et modèles partenaires.",
    "AWS, Google Cloud, Oracle, Salesforce, Apple et logiciels spécialisés.",
    "Distribution entreprise, coûts de changement, écosystème développeur et intégration cloud-logiciel.",
    "Monétisation de Copilot, croissance Azure, capex IA, capacité électrique et évolution du partenariat OpenAI.",
    [
      "Le revenu IA rémunérera-t-il le capex engagé ?",
      "Quelle pression des modèles ouverts sur Copilot ?",
      "Les contraintes énergétiques limiteront-elles Azure ?",
    ]
  ),
  NVIDIA: P(
    "https://www.nvidia.com",
    false,
    "NVIDIA conçoit des accélérateurs de calcul et une plateforme complète pour l'IA, du GPU au réseau et au logiciel. Les systèmes data center sont devenus le principal moteur du groupe.",
    [
      "GPU et systèmes DGX/HGX",
      "Plateforme CUDA et bibliothèques",
      "Réseaux InfiniBand/Ethernet",
      "Automobile, visualisation et gaming",
    ],
    "Hyperscalers, clouds GPU, laboratoires d'IA, entreprises, constructeurs de serveurs et gamers.",
    "TSMC, SK hynix/Micron/Samsung, packaging avancé, substrats et partenaires ODM.",
    "AMD, accélérateurs internes Google/Amazon/Microsoft, Intel et ASIC spécialisés.",
    "Écosystème CUDA, cadence produit, co-conception système/réseau et forte adoption développeurs.",
    "Transition vers les nouvelles architectures, demande d'inférence, disponibilité énergie/HBM et part des puces propriétaires.",
    [
      "Le rendement des investissements IA des clients soutiendra-t-il la demande ?",
      "Les ASIC internes prendront-ils une part matérielle ?",
      "Les marges peuvent-elles rester exceptionnelles avec la concurrence ?",
    ]
  ),
  "NewYork GreenCloud (NYGC)": P(
    "https://nygc.ai",
    false,
    "NewYork GreenCloud est un développeur privé récent de capacités de calcul IA alimentées par des actifs énergétiques renouvelables. Son projet combine centrales biomasse, refroidissement liquide et clusters GPU.",
    [
      "AI factories alimentées derrière le compteur",
      "Reconversion de centrales biomasse",
      "Capacité GPU et cloud IA",
      "Développement de sites énergétiques",
    ],
    "Opérateurs cloud IA, entreprises entraînant ou servant des modèles et partenaires de capacité.",
    "2CRSi et fournisseurs de serveurs/GPU, NVIDIA, ingénierie biomasse, financement de projet et réseau électrique.",
    "CoreWeave, Crusoe, Applied Digital, Nebius et autres neoclouds.",
    "Accès potentiel à une énergie pilotable bas carbone et intégration énergie-calcul différenciée.",
    "Financement et réalisation du site Buena Vista, preuves de capacité, contrats clients et livraison des équipements 2CRSi.",
    [
      "Le financement annoncé est-il sécurisé et décaissable ?",
      "Les projets atteindront-ils les capacités et calendriers prévus ?",
      "Quels contrats clients fermes couvrent les investissements ?",
    ]
  ),
  OVHcloud: P(
    "https://www.ovhcloud.com",
    true,
    "OVHcloud est un fournisseur européen de cloud public, privé et d'hébergement. Le groupe exploite ses propres data centers et assemble une partie de ses serveurs, avec un positionnement de souveraineté et de maîtrise des coûts.",
    [
      "Cloud public",
      "Cloud privé et bare metal",
      "Hébergement web et domaines",
      "Solutions de données et IA",
    ],
    "PME, développeurs, administrations et entreprises recherchant un hébergement européen.",
    "Composants serveurs, réseaux, énergie, immobilier data center et partenaires logiciels.",
    "AWS, Microsoft Azure, Google Cloud, Scaleway, Hetzner et clouds locaux.",
    "Intégration verticale, réseau de data centers européen, souveraineté et structure de coûts compétitive.",
    "Croissance cloud public, capex, taux d'utilisation, offres IA et certification souveraine.",
    [
      "OVHcloud peut-il accélérer sans dégrader le cash-flow ?",
      "Le différentiel fonctionnel avec les hyperscalers se réduit-il ?",
      "La souveraineté se convertit-elle en contrats à forte marge ?",
    ]
  ),
  "Quanta Computer": P(
    "https://www.quantatw.com",
    false,
    "Quanta est un grand fabricant ODM taïwanais de notebooks et de serveurs. Via QCT, il conçoit et produit des infrastructures cloud et IA pour de grands clients souvent servis en marque blanche.",
    [
      "Notebooks ODM",
      "Serveurs et racks QCT",
      "Systèmes IA/cloud",
      "Électronique automobile et edge",
    ],
    "Hyperscalers, grandes marques PC, opérateurs cloud et entreprises.",
    "Intel, AMD, NVIDIA, mémoire, stockage, cartes et composants mécaniques.",
    "Wiwynn, Foxconn, Inventec, Wistron, Compal et constructeurs serveurs de marque.",
    "Échelle industrielle, proximité avec les hyperscalers et savoir-faire de conception-fabrication à faible coût.",
    "Mix serveurs IA, allocations GPU, concentration clients et évolution des marges ODM.",
    [
      "Le boom IA augmente-t-il durablement la marge ou seulement le volume ?",
      "Quel risque de concentration auprès de quelques hyperscalers ?",
      "La chaîne taïwanaise peut-elle gérer les tensions géopolitiques ?",
    ]
  ),
  "SK hynix": P(
    "https://www.skhynix.com",
    false,
    "SK hynix est un fabricant majeur de DRAM, NAND et HBM. Sa position de premier plan dans la mémoire à haute bande passante en fait un maillon critique des accélérateurs IA.",
    ["DRAM", "HBM", "NAND et SSD Solidigm", "Mémoire mobile et entreprise"],
    "NVIDIA et fabricants d'accélérateurs, serveurs, smartphones, PC et automobile.",
    "Équipements de fabrication, wafers, gaz, chimie, packaging et substrats.",
    "Samsung Electronics, Micron et Kioxia.",
    "Leadership HBM, savoir-faire DRAM et qualifications étroites avec les principaux clients IA.",
    "Rampes HBM de nouvelle génération, rendement industriel, discipline DRAM et performance de Solidigm.",
    [
      "Le leadership HBM sera-t-il conservé ?",
      "Les investissements de capacité provoqueront-ils une suroffre ?",
      "Solidigm peut-il atteindre une rentabilité durable ?",
    ]
  ),
  "SLB (Schlumberger)": P(
    "https://www.slb.com",
    false,
    "SLB est le premier groupe mondial de technologies et services pour l'énergie. Il fournit équipements, logiciels et expertise du réservoir jusqu'à la production, tout en développant des activités bas carbone.",
    [
      "Caractérisation de réservoir",
      "Forage et construction de puits",
      "Systèmes de production",
      "Digital, capture carbone et nouvelles énergies",
    ],
    "Compagnies pétrolières nationales, majors et producteurs indépendants.",
    "Équipements industriels, aciers spéciaux, électronique, logistique et sous-traitants locaux.",
    "Halliburton, Baker Hughes, Weatherford et acteurs spécialisés comme Viridien.",
    "Échelle mondiale, technologie propriétaire, intégration du workflow et relations avec les compagnies nationales.",
    "Capex international/offshore, prix du pétrole, adoption digitale et rentabilité des nouvelles énergies.",
    [
      "Le cycle international compensera-t-il la volatilité nord-américaine ?",
      "Les activités bas carbone généreront-elles des rendements attractifs ?",
      "Quelle sensibilité aux politiques OPEP et au prix du pétrole ?",
    ]
  ),
  Safran: P(
    "https://www.safran-group.com",
    true,
    "Safran est un équipementier aéronautique centré sur les moteurs, équipements et défense. Le moteur LEAP, développé avec GE via CFM, crée une importante base installée génératrice de pièces et services futurs.",
    [
      "Moteurs CFM56/LEAP",
      "Nacelles et trains d'atterrissage",
      "Électronique, optronique et défense",
      "Sièges et intérieurs",
    ],
    "Airbus, Boeing, COMAC, compagnies aériennes, gouvernements et avionneurs.",
    "Fonderies, matériaux haute température, sous-traitants mécaniques et électroniques.",
    "GE Aerospace, RTX/Pratt & Whitney, Rolls-Royce, Honeywell et Thales.",
    "Base installée moteurs, barrières de certification, contrats de long terme et revenus après-vente.",
    "Cadences LEAP, disponibilité fournisseurs, croissance services et qualité des équipements cabine.",
    [
      "La supply chain permettra-t-elle les livraisons prévues ?",
      "Quel coût de montée en cadence et de garanties ?",
      "Les marges des activités sièges se normaliseront-elles ?",
    ]
  ),
  "Samsung Electronics": P(
    "https://www.samsung.com",
    false,
    "Samsung Electronics combine mémoire, fonderie, smartphones, écrans et électronique grand public. Son poids dans la DRAM/NAND et son ambition en fonderie avancée en font un acteur central de la chaîne numérique.",
    [
      "DRAM, NAND et HBM",
      "Fonderie et logique",
      "Smartphones Galaxy",
      "TV, écrans et électroménager",
    ],
    "Fabricants électroniques, data centers, consommateurs et clients de fonderie.",
    "Équipements ASML/Applied Materials, matériaux, composants et vaste chaîne industrielle interne/externe.",
    "SK hynix, Micron, TSMC, Apple et fabricants chinois.",
    "Échelle, intégration verticale, marque mondiale et capacité d'investissement considérable.",
    "Qualification HBM, rendement des nœuds de fonderie, cycle mémoire et compétitivité smartphone.",
    [
      "Samsung comblera-t-il son retard HBM ?",
      "La fonderie peut-elle améliorer rendements et confiance clients ?",
      "L'intensité capitalistique pèsera-t-elle sur les retours ?",
    ]
  ),
  "Schneider Electric": P(
    "https://www.se.com",
    true,
    "Schneider Electric fournit des équipements de gestion de l'énergie et d'automatisation. Son portefeuille couvre bâtiments, usines et data centers, avec une exposition directe à l'électrification et aux besoins de puissance/refroidissement de l'IA.",
    [
      "Basse et moyenne tension",
      "Automatisation industrielle",
      "UPS et infrastructure data center",
      "Logiciels EcoStruxure/AVEVA et refroidissement liquide",
    ],
    "Data centers, industrie, bâtiments, infrastructures, intégrateurs et distributeurs.",
    "Composants électriques, cuivre, électronique de puissance, sous-traitants et partenaires logiciels.",
    "Siemens, ABB, Eaton, Rockwell Automation, Vertiv et Legrand.",
    "Large base installée, canal de distribution, architecture EcoStruxure et portefeuille intégré énergie-automatisation.",
    "Commandes data centers, intégration AVEVA et Motivair, capacité de production et évolution des prix.",
    [
      "La croissance data center compensera-t-elle une industrie plus cyclique ?",
      "Les acquisitions logicielles et refroidissement atteindront-elles leurs synergies ?",
      "Les marges résisteront-elles à la normalisation des prix ?",
    ]
  ),
  "Seagate Technology": P(
    "https://www.seagate.com",
    false,
    "Seagate fabrique principalement des disques durs de grande capacité pour data centers et stockage de masse. Le groupe mise sur la technologie HAMR pour augmenter la densité et réduire le coût par téraoctet.",
    [
      "Disques durs nearline",
      "Stockage entreprise et NAS",
      "Solutions systèmes",
      "Services de données",
    ],
    "Hyperscalers, OEM de stockage, entreprises, distributeurs et consommateurs.",
    "Têtes, plateaux, moteurs, composants électroniques et sous-traitants de précision.",
    "Western Digital, Toshiba et SSD NAND pour certains usages.",
    "Échelle dans les HDD, qualifications hyperscaler et avance recherchée sur HAMR.",
    "Adoption HAMR/Mozaic, demande nearline, discipline de capacité et dette.",
    [
      "HAMR atteindra-t-il les rendements et volumes promis ?",
      "Les SSD remplaceront-ils plus vite les HDD ?",
      "La concentration hyperscaler réduit-elle le pouvoir de prix ?",
    ]
  ),
  "Shadow (ex-Blade)": P(
    "https://shadow.tech",
    false,
    "Shadow fournit un PC Windows complet dans le cloud, accessible à distance. La société a été reprise après une procédure collective et reste un cas important pour comprendre le risque client historique de 2CRSi.",
    [
      "PC cloud Shadow",
      "Streaming à faible latence",
      "Stockage et options de puissance",
      "Offres professionnelles",
    ],
    "Gamers, créatifs, télétravailleurs et petites entreprises.",
    "Serveurs GPU, data centers, bande passante, énergie et licences logicielles.",
    "GeForce NOW, Xbox Cloud Gaming, Amazon Luna, AirGPU et PC locaux.",
    "Expérience de bureau complète, marque installée et technologie de streaming développée depuis plusieurs années.",
    "Économie unitaire, taux d'utilisation GPU, évolution des prix et stabilité financière.",
    [
      "Le revenu par utilisateur couvre-t-il matériel, énergie et bande passante ?",
      "Quelle capacité à financer les renouvellements GPU ?",
      "La concurrence des offres gaming subventionnées limite-t-elle les prix ?",
    ]
  ),
  SiPearl: P(
    "https://sipearl.com",
    false,
    "SiPearl est un concepteur fabless français de CPU haute performance et sobres en énergie pour supercalcul, IA et data centers européens. Rhea1 matérialise l'ambition de souveraineté de l'European Processor Initiative.",
    [
      "CPU Rhea1",
      "Feuille de route de processeurs européens",
      "Pile logicielle HPC",
      "Co-conception avec centres de calcul",
    ],
    "EuroHPC, supercalculateurs européens, centres de recherche, défense et infrastructures souveraines.",
    "Arm pour l'architecture, fondeur avancé, packaging, mémoire HBM/DDR et partenaires EPI.",
    "AMD EPYC, Intel Xeon, Arm Neoverse et processeurs propriétaires hyperscaler.",
    "Soutien institutionnel européen, équipe spécialisée et co-développement avec l'écosystème HPC souverain.",
    "Validation et disponibilité générale de Rhea1, intégration dans JUPITER, levées de fonds et feuille de route suivante.",
    [
      "Rhea1 atteindra-t-il performances, rendement et calendrier ?",
      "Les volumes EuroHPC suffiront-ils à soutenir l'économie du projet ?",
      "La société financera-t-elle les générations suivantes ?",
    ]
  ),
  Socomec: P(
    "https://www.socomec.com",
    false,
    "Socomec est un groupe familial français spécialiste de la coupure, conversion et mesure de l'énergie. Il fournit notamment UPS, commutateurs et solutions de monitoring pour sites critiques et data centers.",
    [
      "UPS et stockage d'énergie",
      "Commutation et protection",
      "Mesure et qualité de l'énergie",
      "Services pour installations critiques",
    ],
    "Data centers, hôpitaux, industrie, infrastructures et bâtiments critiques.",
    "Électronique de puissance, batteries, cuivre, composants électromécaniques et sous-traitants.",
    "Schneider Electric, Eaton, Vertiv, ABB et Riello.",
    "Spécialisation énergie critique, ancrage industriel, proximité clients et portefeuille cohérent de bout en bout.",
    "Croissance data centers, stockage batterie, internationalisation et disponibilité des composants.",
    [
      "Socomec peut-il gagner des projets hyperscale ?",
      "Quelle exposition aux prix des batteries et composants ?",
      "Le statut privé limite-t-il la capacité d'investissement mondial ?",
    ]
  ),
  Stellantis: P(
    "https://www.stellantis.com",
    true,
    "Stellantis regroupe quatorze marques automobiles et opère en Europe et en Amérique du Nord. Le dossier dépend de la maîtrise des stocks/prix, de la transition électrique et du renouvellement des plateformes.",
    [
      "Véhicules particuliers et utilitaires",
      "Marques Peugeot, Citroën, Fiat, Jeep, Ram, Opel...",
      "Financement et pièces",
      "Plateformes électriques et logiciels",
    ],
    "Particuliers, flottes, loueurs, entreprises et concessionnaires.",
    "Valeo, Forvia, Bosch, batteries, semi-conducteurs, acier et réseau mondial de fournisseurs.",
    "Volkswagen, Toyota, Renault, GM, Ford, Hyundai et constructeurs chinois.",
    "Portefeuille de marques, échelle achats/plateformes et position forte dans les utilitaires.",
    "Stocks et parts de marché nord-américaines, lancements électriques, coûts de plateforme et réglementation CO₂.",
    [
      "Les marques regagneront-elles du volume sans sacrifier les prix ?",
      "La transition électrique générera-t-elle un rendement suffisant ?",
      "Le portefeuille de marques est-il trop complexe ?",
    ]
  ),
  Submer: P(
    "https://submer.com",
    false,
    "Submer développe des solutions de refroidissement liquide pour data centers, avec une origine dans l'immersion monophasée et une extension vers des architectures complètes pour IA.",
    [
      "Systèmes SmartPod d'immersion",
      "Refroidissement direct liquide",
      "Unités de dissipation thermique",
      "Logiciels, intégration et services",
    ],
    "Opérateurs de data centers, HPC, IA, télécoms, edge et recherche.",
    "Fluides diélectriques, échangeurs, pompes, composants mécaniques et partenaires serveurs.",
    "LiquidStack, Iceotope, CoolIT, Vertiv/Motivair et solutions OEM.",
    "Expérience terrain de l'immersion, portefeuille intégré et position de spécialiste européen.",
    "Partenariats OEM, grands déploiements IA, standardisation des fluides et expansion industrielle.",
    [
      "L'immersion restera-t-elle un marché important face au direct-to-chip ?",
      "La société peut-elle servir mondialement de grands clients ?",
      "Quels niveaux de marge après industrialisation ?",
    ]
  ),
  "Super Micro Computer": P(
    "https://www.supermicro.com",
    false,
    "Supermicro conçoit rapidement des serveurs et racks optimisés pour les nouvelles générations de CPU/GPU. Le groupe a gagné en importance avec les clusters IA et propose des solutions de refroidissement liquide.",
    ["Serveurs GPU et HPC", "Racks complets", "Stockage et edge", "Refroidissement liquide direct"],
    "Hyperscalers, neoclouds, entreprises, laboratoires et intégrateurs.",
    "NVIDIA, AMD, Intel, mémoire, stockage, alimentations et fabricants de châssis.",
    "Dell, HPE, Lenovo, Wiwynn, Quanta, Gigabyte et 2CRSi.",
    "Vitesse de mise sur le marché, nombreuses configurations et intégration rack proche des fabricants de puces.",
    "Capacité de production, allocations GPU, qualité du contrôle financier et marges des solutions rack.",
    [
      "Les systèmes complets préserveront-ils les marges ?",
      "Les contrôles internes et publications financières sont-ils pleinement normalisés ?",
      "Les grands ODM rattraperont-ils sa vitesse d'exécution ?",
    ]
  ),
  TSMC: P(
    "https://www.tsmc.com",
    false,
    "TSMC est la première fonderie indépendante mondiale. Elle fabrique les puces avancées de nombreux leaders fabless et investit aussi dans le packaging nécessaire aux accélérateurs IA.",
    [
      "Fonderie logique avancée",
      "Nœuds matures et spécialisés",
      "Packaging CoWoS/SoIC",
      "Services de conception et écosystème OIP",
    ],
    "Apple, NVIDIA, AMD, Qualcomm, Broadcom et nombreux concepteurs de puces.",
    "ASML, Applied Materials, Lam Research, KLA, matériaux, gaz et fournisseurs taïwanais.",
    "Samsung Foundry, Intel Foundry et fonderies spécialisées.",
    "Leadership rendement/process, échelle de capex, confiance clients et écosystème de conception.",
    "Rampe des nouveaux nœuds, capacité CoWoS, diversification géographique et demande IA/smartphone.",
    [
      "Les usines hors Taïwan dilueront-elles les marges ?",
      "Quel risque géopolitique doit être intégré ?",
      "La demande IA compensera-t-elle les cycles des autres marchés ?",
    ]
  ),
  Thales: P(
    "https://www.thalesgroup.com",
    true,
    "Thales fournit électronique de défense, radars, avionique, cybersécurité et systèmes spatiaux. Le groupe bénéficie de budgets souverains et de barrières technologiques/certifications élevées.",
    [
      "Radars, guerre électronique et systèmes de mission",
      "Avionique",
      "Cybersécurité et identité numérique",
      "Satellites et communications sécurisées",
    ],
    "États, forces armées, Airbus/Dassault, opérateurs spatiaux, transports et grandes entreprises.",
    "Composants électroniques, semi-conducteurs, optique, logiciels et sous-traitants défense.",
    "BAE Systems, Leonardo, RTX, L3Harris, Saab et acteurs cyber.",
    "Technologies souveraines, positions sur programmes longs, certifications et forte intensité R&D.",
    "Prises de commandes défense, redressement spatial, intégration cyber et génération de cash.",
    [
      "L'activité spatiale retrouvera-t-elle une rentabilité satisfaisante ?",
      "La supply chain électronique suivra-t-elle les commandes ?",
      "Les acquisitions cyber atteindront-elles leurs objectifs ?",
    ]
  ),
  TotalEnergies: P(
    "https://totalenergies.com",
    true,
    "TotalEnergies est un groupe intégré de l'énergie, actif dans le pétrole, le gaz/LNG, le raffinage, l'électricité et les renouvelables. La stratégie vise à financer la transition avec les flux des hydrocarbures.",
    [
      "Exploration-production",
      "LNG et trading",
      "Raffinage-chimie et distribution",
      "Électricité, solaire, éolien et stockage",
    ],
    "Industrie, utilities, transport, États, distributeurs et consommateurs.",
    "Services pétroliers, équipements, navires, ingénierie, développeurs renouvelables et fabricants de turbines/panneaux.",
    "Shell, BP, ExxonMobil, Chevron, Equinor et utilities électriques.",
    "Portefeuille LNG, intégration mondiale, discipline de coûts et capacité de financement.",
    "Prix pétrole/gaz, croissance électrique, retours des projets renouvelables et politique de distribution.",
    [
      "La croissance bas carbone atteindra-t-elle les rendements du portefeuille fossile ?",
      "Quel risque réglementaire et climatique sur les actifs ?",
      "La discipline capitalistique survivra-t-elle aux cycles ?",
    ]
  ),
  Valeo: P(
    "https://www.valeo.com",
    true,
    "Valeo est un équipementier automobile spécialisé dans l'électrification, l'aide à la conduite, l'éclairage et la gestion thermique. Le groupe doit convertir son effort R&D et son carnet en cash-flow.",
    [
      "Systèmes d'électrification",
      "Capteurs et ADAS",
      "Éclairage",
      "Thermique, essuyage et aftermarket",
    ],
    "Constructeurs automobiles mondiaux, distributeurs de pièces et mobilité.",
    "Semi-conducteurs, moteurs électriques, électronique, plastiques, métaux et sous-traitants.",
    "Forvia, Bosch, Continental, ZF, Aptiv, Denso et Magna.",
    "Portefeuille technologique large, co-développement constructeur et positions en thermique/éclairage/ADAS.",
    "Désendettement, conversion cash, lancements haute tension, exposition Chine et discipline R&D.",
    [
      "La croissance des produits électrifiés compensera-t-elle les pressions de prix ?",
      "Le cash-flow permettra-t-il un désendettement rapide ?",
      "Quelle exposition aux constructeurs en difficulté ?",
    ]
  ),
  Vertiv: P(
    "https://www.vertiv.com",
    false,
    "Vertiv fournit les infrastructures critiques de puissance et de refroidissement des data centers. La densification des racks IA augmente la valeur des UPS, distributions électriques et solutions thermiques.",
    [
      "UPS et distribution électrique",
      "Refroidissement de précision et liquide",
      "Racks et systèmes modulaires",
      "Monitoring et services",
    ],
    "Hyperscalers, colocation, télécoms, entreprises et intégrateurs de data centers.",
    "Électronique de puissance, batteries, cuivre, compresseurs, échangeurs et sous-traitants.",
    "Schneider Electric, Eaton, Delta, Huawei, Stulz et fournisseurs spécialisés cooling.",
    "Base installée, portefeuille puissance + thermique, réseau de service mondial et relations hyperscaler.",
    "Carnet IA, capacité industrielle, adoption du liquide, prix et conversion du bénéfice en cash.",
    [
      "Les marges resteront-elles élevées après l'expansion de capacité ?",
      "Quelle part du refroidissement liquide sera internalisée par les clients ?",
      "Le cycle data center peut-il connaître une pause brutale ?",
    ]
  ),
  Viridien: P(
    "https://www.viridiengroup.com",
    true,
    "Viridien, ex-CGG, fournit données, imagerie et technologies géoscientifiques. Le groupe combine une bibliothèque de données multi-clients, des services de calcul intensif et des équipements Sercel.",
    [
      "Données géoscientifiques multi-clients",
      "Imagerie du sous-sol",
      "Équipements Sercel",
      "Calcul HPC et nouveaux usages géothermie/minéraux",
    ],
    "Majors pétrolières, compagnies nationales, mineurs, acteurs CCUS et géothermie.",
    "Capacité de calcul, serveurs, stockage, navires partenaires, capteurs et sous-traitants spécialisés.",
    "SLB, TGS, PGS, Halliburton et sociétés géoscientifiques spécialisées.",
    "Bibliothèque de données propriétaire, algorithmes d'imagerie et expertise scientifique difficile à reproduire.",
    "Ventes de données, réduction de dette, discipline d'investissement et diversification hors pétrole.",
    [
      "La génération de cash permettra-t-elle un désendettement durable ?",
      "Quelle cyclicité si l'exploration ralentit ?",
      "Les nouveaux marchés deviendront-ils matériels ?",
    ]
  ),
  "Western Digital": P(
    "https://www.westerndigital.com",
    false,
    "Western Digital est centré sur les disques durs après la séparation de ses activités flash. La demande nearline des hyperscalers et la hausse de capacité par disque déterminent l'économie du groupe.",
    [
      "Disques durs nearline",
      "HDD entreprise et NAS",
      "Solutions de stockage",
      "Technologies d'enregistrement haute densité",
    ],
    "Hyperscalers, OEM, entreprises, distributeurs et consommateurs.",
    "Têtes, plateaux, moteurs, composants électroniques et fournisseurs de précision.",
    "Seagate, Toshiba et SSD NAND.",
    "Échelle HDD, relations hyperscaler et propriété intellectuelle sur l'enregistrement magnétique.",
    "Montée de capacité par plateau, demande cloud, discipline d'offre et exécution post-séparation.",
    [
      "La feuille de route technologique rivalisera-t-elle avec HAMR ?",
      "Les SSD accéléreront-ils la substitution ?",
      "La nouvelle structure générera-t-elle un cash-flow plus stable ?",
    ]
  ),
  Wiwynn: P(
    "https://www.wiwynn.com",
    false,
    "Wiwynn conçoit et fabrique des serveurs et racks en ODM principalement pour les hyperscalers. Le groupe est fortement exposé à la construction d'infrastructures cloud et IA.",
    [
      "Serveurs cloud et IA",
      "Racks intégrés",
      "Stockage",
      "Solutions de refroidissement et gestion",
    ],
    "Hyperscalers et grands opérateurs de data centers.",
    "NVIDIA, AMD, Intel, mémoire, stockage, cartes, alimentations et chaîne industrielle taïwanaise.",
    "Quanta/QCT, Foxconn, Inventec, Supermicro et constructeurs de marque.",
    "Relations directes hyperscaler, conception optimisée à grande échelle et efficacité ODM.",
    "Concentration clients, mix GPU, capacité de production et évolution des marges.",
    [
      "La concentration auprès de quelques clients augmente-t-elle le risque ?",
      "Les hyperscalers internaliseront-ils davantage la conception ?",
      "Le contenu IA améliore-t-il réellement la marge ?",
    ]
  ),
  "Électricité de Strasbourg (ÉS)": P(
    "https://www.es.fr",
    true,
    "Électricité de Strasbourg est un énergéticien régional contrôlé par EDF. Il distribue et fournit de l'électricité et du gaz en Alsace et développe services énergétiques et production locale.",
    [
      "Distribution d'électricité",
      "Fourniture électricité et gaz",
      "Services énergétiques",
      "Production locale et renouvelables",
    ],
    "Particuliers, entreprises, collectivités et industriels alsaciens.",
    "EDF et marchés de gros, producteurs locaux, équipements réseau et prestataires.",
    "Fournisseurs nationaux d'énergie, régies locales et sociétés de services énergétiques.",
    "Ancrage territorial, réseau concédé, base clients locale et soutien d'EDF.",
    "Cadre régulé, besoins réseau/data centers régionaux, prix de l'énergie et politique de dividende.",
    [
      "Le cadre tarifaire rémunère-t-il les investissements réseau ?",
      "Quels projets de croissance au-delà du territoire historique ?",
      "La faible liquidité du titre limite-t-elle son intérêt boursier ?",
    ]
  ),
};

const peaOnly: Record<string, boolean> = {
  "2CRSi": true,
};

const bullets = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

async function main() {
  const companies = await prisma.company.findMany({ orderBy: { name: "asc" } });
  const unknown = companies.filter(
    (company) => !profiles[company.name] && !(company.name in peaOnly)
  );
  if (unknown.length) {
    throw new Error(`Profils manquants : ${unknown.map((company) => company.name).join(", ")}`);
  }

  for (const company of companies) {
    const profile = profiles[company.name];
    if (!profile) {
      await prisma.company.update({
        where: { id: company.id },
        data: { peaEligible: peaOnly[company.name] },
      });
      continue;
    }

    await prisma.company.update({
      where: { id: company.id },
      data: {
        website: profile.website,
        peaEligible: profile.peaEligible,
        businessOverview: profile.overview,
        productsAndServices: bullets(profile.products),
        mainCustomers: profile.customers,
        mainSuppliers: profile.suppliers,
        competitors: profile.competitors,
        competitiveAdvantage: profile.moat,
        reasonsToFollow: profile.watch,
        openQuestions: bullets(profile.questions),
        investmentThesis: `# Thèse de suivi — ${company.name}\n\n## Angle de recherche\n\n${profile.overview}\n\n## Pourquoi suivre maintenant\n\n${profile.watch}\n\n## Avantage compétitif à vérifier\n\n${profile.moat}\n\n## Points d'invalidation\n\n${bullets(profile.questions)}\n`,
      },
    });

    const sourceTitle = `Site officiel — ${company.name}`;
    const existingSource = await prisma.source.findFirst({
      where: { companyId: company.id, title: sourceTitle },
    });
    if (!existingSource) {
      await prisma.source.create({
        data: {
          title: sourceTitle,
          url: profile.website,
          type: "AUTRE",
          author: company.name,
          confidence: "FORTE",
          comment:
            "Source institutionnelle de référence pour vérifier l'activité, les produits et les annonces de l'entreprise.",
          companyId: company.id,
        },
      });
    }

    for (const [index, question] of profile.questions.entries()) {
      const riskTitle = question.replace(/\s*\?$/, "");
      const existingRisk = await prisma.risk.findFirst({
        where: { companyId: company.id, title: riskTitle },
      });
      if (!existingRisk) {
        await prisma.risk.create({
          data: {
            title: riskTitle,
            description: `Risque à valider dans le suivi de ${company.name}. Cette question conditionne la solidité de la thèse de recherche.`,
            probability: "MOYEN",
            impact: index === 0 ? "FORT" : "MOYEN",
            watchIndicators: profile.watch,
            status: "ACTIF",
            companyId: company.id,
          },
        });
      }
    }
  }

  console.log(`${companies.length} entreprises enrichies.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
