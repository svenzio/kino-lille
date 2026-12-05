// Selection initiale des films de Kino Lille (sert aussi de secours hors-ligne)

const FILMS_PAR_DEFAUT = [
  {
    id: 843,
    titre: 'In the Mood for Love',
    realisateur: 'Wong Kar-wai',
    pays: 'Hong Kong',
    annee: 2000,
    duree: '98 MIN',
    format: '4K RESTAURATION',
    categorie: '35mm',
    seance: 'SAM. 12 DÉC · 20H30',
    note: 8.5,
    votes: 86,
    image: 'images/in-the-mood.jpg',
    youtubeId: 'm8GuedsQnWQ',
    debutExtrait: 22,
    synopsis: "Hong Kong, 1962. M. Chow et Mme Chan emménagent le même jour dans des appartements voisins. Lorsqu'ils découvrent que leurs conjoints respectifs ont une liaison, ils se rapprochent dans une retenue bouleversante."
  },
  {
    id: 655,
    titre: 'Paris, Texas',
    realisateur: 'Wim Wenders',
    pays: 'Allemagne / France',
    annee: 1984,
    duree: '145 MIN',
    format: '35MM',
    categorie: '35mm',
    seance: 'DIM. 13 DÉC · 19H00',
    note: 8.4,
    votes: 64,
    image: 'images/paris-texas.jpg',
    youtubeId: '9e590FeeGCM',
    debutExtrait: 18,
    synopsis: "Après quatre années d'errance dans le désert, Travis retrouve son frère et tente de renouer avec son jeune fils Hunter, avant de partir sur les routes du Texas à la recherche de sa femme Jane."
  },
  {
    id: 11220,
    titre: 'Fallen Angels',
    realisateur: 'Wong Kar-wai',
    pays: 'Hong Kong',
    annee: 1995,
    duree: '99 MIN',
    format: 'NOCTURNE',
    categorie: 'nocturne',
    seance: 'VEN. 18 DÉC · 22H15',
    note: 8.1,
    votes: 52,
    image: 'images/fallen-angels.jpg',
    youtubeId: 'IlF9w9mFVaI',
    debutExtrait: 14,
    synopsis: "Dans les nuits électriques de Hong Kong, un tueur à gages souhaite raccrocher tandis que sa partenaire, qu'il ne rencontre presque jamais, tombe secrètement amoureuse de lui."
  },
  {
    id: 406,
    titre: 'La Haine',
    realisateur: 'Mathieu Kassovitz',
    pays: 'France',
    annee: 1995,
    duree: '98 MIN',
    format: '35MM',
    categorie: '35mm',
    seance: 'SAM. 19 DÉC · 20H30',
    note: 8.2,
    votes: 78,
    image: 'images/la-haine.jpg',
    youtubeId: 'faa7D9P52ZM',
    debutExtrait: 16,
    synopsis: "Au lendemain d'une nuit d'émeutes en banlieue parisienne, Vinz, Saïd et Hubert déambulent pendant vingt-quatre heures entre leur cité et Paris, suspendus au sort de leur ami Abdel."
  },
  {
    id: 531428,
    titre: 'Portrait de la jeune fille en feu',
    realisateur: 'Céline Sciamma',
    pays: 'France',
    annee: 2019,
    duree: '122 MIN',
    format: 'VOTE',
    categorie: 'vote',
    seance: 'DIM. 20 DÉC · 18H30',
    note: 8.3,
    votes: 91,
    image: 'images/portrait-feu.jpg',
    youtubeId: 'R-fQPTwma9o',
    debutExtrait: 20,
    synopsis: "En 1770, sur une île de Bretagne, la peintre Marianne doit réaliser le portrait de mariage d'Héloïse sans que celle-ci ne le sache. Elle l'observe le jour pour la peindre en secret la nuit."
  }
];

const CRITIQUES_PAR_DEFAUT = [
  {
    id: 1,
    film: 'In the Mood for Love',
    auteur: 'Camille V.',
    note: 5,
    date: '02/12/2026',
    texte: "Vu en copie restaurée 4K : chaque couloir, chaque regard et la musique de Shigeru Umebayashi restent gravés en mémoire. Le genre de film qu'il faut absolument découvrir en salle."
  },
  {
    id: 2,
    film: 'Paris, Texas',
    auteur: 'Hugo L.',
    note: 5,
    date: '29/11/2026',
    texte: "La photographie de Robby Müller est incroyable. Les couleurs des motels américains la nuit et la scène finale valent à elles seules le déplacement."
  },
  {
    id: 3,
    film: 'La Haine',
    auteur: 'Yasmine K.',
    note: 4,
    date: '25/11/2026',
    texte: "Presque trente ans après sa sortie, la mise en scène nerveuse en noir et blanc n'a pas pris une ride. Le débat organisé après la séance était passionnant."
  }
];
