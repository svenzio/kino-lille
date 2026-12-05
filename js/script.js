// Script principal de Kino Lille (diaporama, filtres, modale, votes, critiques)

let filmCourantHero = 0;
let minuteurHero = null;
let delaiVideoHero = null;
let sonHeroActif = false;

// Construit l'URL d'un extrait YouTube muet en lecture automatique (sans controles)
function creerUrlApercu(youtubeId, debut, avecSon) {
  const muet = avecSon ? 0 : 1;
  const secondes = debut || 15;
  return (
    'https://www.youtube-nocookie.com/embed/' +
    youtubeId +
    '?autoplay=1&mute=' +
    muet +
    '&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0&playsinline=1&loop=1&playlist=' +
    youtubeId +
    '&start=' +
    secondes
  );
}

document.addEventListener('DOMContentLoaded', function () {
  initialiserMenuMobile();
  initialiserEnteteScroll();
  initialiserModaleLightDismiss();
  mettreAJourCompteurWatchlist();

  if (document.getElementById('hero-diapo')) {
    initialiserHero();
  }

  if (document.getElementById('grille-selection')) {
    initialiserSelectionAccueil();
  }

  if (document.getElementById('grille-archives')) {
    initialiserPageArchives();
  }

  if (document.getElementById('grille-votes')) {
    initialiserPageVote();
  }

  if (document.getElementById('liste-critiques')) {
    initialiserPageCritiques();
  }
});

/* ===========================
   Navigation mobile
   =========================== */
function initialiserMenuMobile() {
  const bouton = document.getElementById('bouton-burger');
  const menu = document.getElementById('menu-principal');
  if (!bouton || !menu) return;

  bouton.addEventListener('click', function () {
    menu.classList.toggle('ouvert');
  });
}

// Rend la barre de navigation opaque des qu'on descend dans la page
function initialiserEnteteScroll() {
  const entete = document.querySelector('.entete');
  if (!entete || entete.classList.contains('entete-solide')) return;

  window.addEventListener('scroll', function () {
    if (window.scrollY > 40) {
      entete.classList.add('entete-solide');
    } else {
      entete.classList.remove('entete-solide');
    }
  });
}

/* ===========================
   Diaporama Hero (01 / 04)
   =========================== */
function initialiserHero() {
  const filmsHero = FILMS_PAR_DEFAUT.slice(0, 4);
  const sectionHero = document.getElementById('hero-diapo');
  const zoneVideoFond = document.getElementById('hero-video-fond');
  const barres = document.querySelectorAll('.diapo-barre');
  const btnSon = document.getElementById('hero-son');

  function lancerVideoFond(film) {
    if (!zoneVideoFond) return;
    clearTimeout(delaiVideoHero);
    zoneVideoFond.classList.remove('actif');
    zoneVideoFond.innerHTML = '';

    if (!film.youtubeId) return;

    // On attend 900ms pour afficher d'abord la photo 35mm nette, puis la video apparait en fondu
    delaiVideoHero = setTimeout(function () {
      const iframe = document.createElement('iframe');
      iframe.src = creerUrlApercu(film.youtubeId, film.debutExtrait, sonHeroActif);
      iframe.title = 'Aperçu de ' + film.titre;
      iframe.allow = 'autoplay; encrypted-media';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.addEventListener('load', function () {
        // Attend que YouTube masque son icone de chargement avant le fondu
        setTimeout(function () {
          zoneVideoFond.classList.add('actif');
        }, 900);
      });
      zoneVideoFond.appendChild(iframe);
    }, 900);
  }

  function afficherSlide(index) {
    filmCourantHero = index;
    const film = filmsHero[index];

    document.getElementById('hero-image').src = film.image;
    document.getElementById('hero-image').alt = 'Photogramme du film ' + film.titre;
    document.getElementById('hero-seance').textContent = 'SÉANCE SPÉCIALE · ' + film.seance + ' · ' + film.format;
    document.getElementById('hero-titre').textContent = film.titre;
    document.getElementById('hero-infos').textContent =
      film.realisateur + ' · ' + film.pays + ', ' + film.annee + ' · ' + film.duree + ' · VOSTFR · TMDB ' + film.note;

    document.getElementById('hero-numero').textContent = '0' + (index + 1);

    barres.forEach(function (barre, i) {
      barre.classList.toggle('active', i === index);
    });

    const btnWatch = document.getElementById('hero-watchlist');
    if (btnWatch) {
      btnWatch.textContent = estDansWatchlist(film.id)
        ? 'DANS MA WATCHLIST'
        : 'AJOUTER À MA WATCHLIST';
    }

    lancerVideoFond(film);
  }

  // Clic ou survol sur les barres de progression pour changer de bande-annonce
  barres.forEach(function (barre, i) {
    barre.addEventListener('click', function () {
      afficherSlide(i);
      relancerMinuteur();
    });
    barre.addEventListener('mouseenter', function () {
      if (filmCourantHero !== i) {
        afficherSlide(i);
        relancerMinuteur();
      }
    });
  });

  // Quand le curseur est sur le hero, on met en pause le defilement automatique
  if (sectionHero) {
    sectionHero.addEventListener('mouseenter', function () {
      clearInterval(minuteurHero);
    });
    sectionHero.addEventListener('mouseleave', function () {
      relancerMinuteur();
    });
  }

  // Bouton Activer / Couper le son de la bande-annonce en fond
  if (btnSon) {
    btnSon.addEventListener('click', function () {
      sonHeroActif = !sonHeroActif;
      btnSon.textContent = sonHeroActif ? 'SON : ACTIF' : 'SON : COUPÉ';
      lancerVideoFond(filmsHero[filmCourantHero]);
    });
  }

  // Bouton Bande-annonce (ouvre la modale en grand)
  const btnBandeAnnonce = document.getElementById('hero-bande-annonce');
  if (btnBandeAnnonce) {
    btnBandeAnnonce.addEventListener('click', function () {
      ouvrirModaleFilm(filmsHero[filmCourantHero]);
    });
  }

  // Bouton Watchlist du hero
  const btnWatchlist = document.getElementById('hero-watchlist');
  if (btnWatchlist) {
    btnWatchlist.addEventListener('click', function () {
      const film = filmsHero[filmCourantHero];
      const ajoute = basculerWatchlist(film.id);
      btnWatchlist.textContent = ajoute ? 'DANS MA WATCHLIST' : 'AJOUTER À MA WATCHLIST';
      if (document.getElementById('grille-selection')) {
        initialiserSelectionAccueil();
      }
    });
  }

  function relancerMinuteur() {
    clearInterval(minuteurHero);
    minuteurHero = setInterval(function () {
      const suivant = (filmCourantHero + 1) % filmsHero.length;
      afficherSlide(suivant);
    }, 12000);
  }

  afficherSlide(0);
  relancerMinuteur();
}

/* ===========================
   Grille Selection (index.html)
   =========================== */
async function initialiserSelectionAccueil() {
  const grille = document.getElementById('grille-selection');
  const boutonsFiltre = document.querySelectorAll('.filtre-btn');
  const votes = await lireVotes();

  // Les 4 films affiches sous le hero (Paris Texas, Fallen Angels, La Haine, Portrait)
  const filmsGrille = FILMS_PAR_DEFAUT.slice(1, 5);
  let filtreActif = 'tous';

  function afficherGrille() {
    let liste = filmsGrille;
    if (filtreActif !== 'tous') {
      liste = FILMS_PAR_DEFAUT.filter(function (f) {
        return f.categorie === filtreActif;
      });
    }

    grille.innerHTML = '';
    liste.forEach(function (film) {
      const nbVotes = votes[film.id] || film.votes;
      const carte = creerCarteFilm(film, nbVotes);
      grille.appendChild(carte);
    });
  }

  boutonsFiltre.forEach(function (btn) {
    btn.onclick = function () {
      boutonsFiltre.forEach(function (b) {
        b.classList.remove('actif');
      });
      btn.classList.add('actif');
      filtreActif = btn.dataset.filtre;
      afficherGrille();
    };
  });

  afficherGrille();
}

function creerCarteFilm(film, nbVotes) {
  const article = document.createElement('article');
  article.className = 'carte-film';

  const dansListe = estDansWatchlist(film.id);

  article.innerHTML =
    '<div class="cadre-image">' +
      '<img src="' + film.image + '" alt="Photogramme de ' + film.titre + '" loading="lazy">' +
      '<div class="apercu-video"></div>' +
      '<span class="badge-format">' + film.format + '</span>' +
      '<span class="badge-apercu"><span class="point-rouge"></span>APERÇU</span>' +
    '</div>' +
    '<h3 class="film-titre">' + film.titre + '</h3>' +
    '<p class="film-real">' + film.realisateur + ' · ' + film.annee + '</p>' +
    '<div class="film-meta">' +
      '<div>' +
        '<span class="note-tmdb">' + film.note + '</span> ' +
        '<span>+ ' + nbVotes + ' VOTES</span>' +
      '</div>' +
      '<button type="button" class="btn-coeur ' + (dansListe ? 'enregistre' : '') + '">' +
        (dansListe ? 'SAUVEGARDÉ' : '+ LISTE') +
      '</button>' +
    '</div>';

  // Apercu video au survol de la carte (facon Netflix, sans boutons YouTube)
  const zoneApercu = article.querySelector('.apercu-video');
  let minuteurSurvol = null;
  let minuteurFondu = null;

  article.addEventListener('mouseenter', function () {
    minuteurSurvol = setTimeout(async function () {
      const youtubeId = await chercherBandeAnnonce(film);
      if (!youtubeId || !article.matches(':hover')) return;

      const iframe = document.createElement('iframe');
      iframe.src = creerUrlApercu(youtubeId, film.debutExtrait, false);
      iframe.title = 'Extrait de ' + film.titre;
      iframe.allow = 'autoplay; encrypted-media';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';

      // On laisse la video demarrer en arriere-plan puis on l'affiche en fondu
      iframe.addEventListener('load', function () {
        minuteurFondu = setTimeout(function () {
          if (article.matches(':hover')) {
            article.classList.add('en-lecture');
          }
        }, 950);
      });

      zoneApercu.innerHTML = '';
      zoneApercu.appendChild(iframe);
    }, 350);
  });

  article.addEventListener('mouseleave', function () {
    clearTimeout(minuteurSurvol);
    clearTimeout(minuteurFondu);
    article.classList.remove('en-lecture');
    zoneApercu.innerHTML = '';
  });

  // Clic sur le bouton Watchlist sans ouvrir la modale
  const btnListe = article.querySelector('.btn-coeur');
  btnListe.addEventListener('click', function (e) {
    e.stopPropagation();
    const ajoute = basculerWatchlist(film.id);
    btnListe.classList.toggle('enregistre', ajoute);
    btnListe.textContent = ajoute ? 'SAUVEGARDÉ' : '+ LISTE';
  });

  // Clic sur la carte pour ouvrir la fiche & bande-annonce
  article.addEventListener('click', function () {
    ouvrirModaleFilm(film);
  });

  return article;
}

/* ===========================
   Modale native <dialog>
   =========================== */
async function ouvrirModaleFilm(film) {
  const modale = document.getElementById('modale-film');
  if (!modale) return;

  // Coupe l'apercu en arriere-plan pendant la lecture en grand
  const fondHero = document.getElementById('hero-video-fond');
  if (fondHero) {
    fondHero.classList.remove('actif');
    fondHero.innerHTML = '';
  }

  document.getElementById('modale-titre').textContent = film.titre;
  document.getElementById('modale-infos').textContent =
    film.realisateur + ' · ' + film.annee + ' · ' + film.duree + ' · NOTE TMDB ' + film.note;
  document.getElementById('modale-synopsis').textContent = film.synopsis;

  const zoneVideo = document.getElementById('zone-video');
  const youtubeId = await chercherBandeAnnonce(film);

  if (youtubeId) {
    zoneVideo.innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + youtubeId + '?autoplay=1&rel=0" ' +
      'title="Bande-annonce de ' + film.titre + '" allow="autoplay; encrypted-media" ' +
      'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
  } else {
    zoneVideo.innerHTML =
      '<img src="' + film.image + '" alt="' + film.titre + '">';
  }

  modale.showModal();

  // Arreter la video a la fermeture
  modale.addEventListener(
    'close',
    function () {
      zoneVideo.innerHTML = '';
    },
    { once: true }
  );
}

// Fermeture au clic en dehors du <dialog> pour les navigateurs sans closedby="any"
function initialiserModaleLightDismiss() {
  if ('closedBy' in HTMLDialogElement.prototype) return;

  const modales = document.querySelectorAll('dialog[closedby="any"]');
  modales.forEach(function (modale) {
    let clicDehors = false;

    function estEnDehors(e) {
      const rect = modale.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    }

    modale.addEventListener('pointerdown', function (e) {
      clicDehors = estEnDehors(e);
    });

    modale.addEventListener('pointerup', function (e) {
      if (clicDehors && estEnDehors(e)) {
        modale.close();
      }
    });
  });
}

/* ===========================
   Page Archives & Recherche TMDB
   =========================== */
async function initialiserPageArchives() {
  const grille = document.getElementById('grille-archives');
  const champ = document.getElementById('champ-recherche');
  const form = document.getElementById('form-recherche');
  const statut = document.getElementById('statut-tmdb');
  const boutonsOnglet = document.querySelectorAll('.filtre-btn');

  if (statut) {
    statut.textContent = tmdbActif()
      ? 'API TMDB CONNECTÉE — RECHERCHE EN DIRECT ACTIVÉE'
      : 'CATALOGUE LOCAL ACTIF (AJOUTEZ VOTRE CLÉ TMDB DANS JS/CONFIG.JS POUR RECHERCHER TOUS LES FILMS)';
  }

  const votes = await lireVotes();
  let tousLesFilms = await chargerSelectionTMDB();
  let modeActif = 'catalogue';

  // Verifier si l'URL demande directement ?vue=watchlist
  const params = new URLSearchParams(window.location.search);
  if (params.get('vue') === 'watchlist') {
    modeActif = 'watchlist';
    boutonsOnglet.forEach(function (b) {
      b.classList.toggle('actif', b.dataset.vue === 'watchlist');
    });
  }

  function afficher(liste) {
    grille.innerHTML = '';
    if (liste.length === 0) {
      grille.innerHTML = '<p style="color: var(--gris);">Aucun film trouvé.</p>';
      return;
    }
    liste.forEach(function (film) {
      const nbVotes = votes[film.id] || film.votes || 0;
      grille.appendChild(creerCarteFilm(film, nbVotes));
    });
  }

  function rafraichirVue() {
    if (modeActif === 'watchlist') {
      const ids = lireWatchlist();
      const favoris = tousLesFilms.filter(function (f) {
        return ids.includes(Number(f.id));
      });
      afficher(favoris);
    } else {
      afficher(tousLesFilms);
    }
  }

  boutonsOnglet.forEach(function (btn) {
    btn.addEventListener('click', function () {
      boutonsOnglet.forEach(function (b) {
        b.classList.remove('actif');
      });
      btn.classList.add('actif');
      modeActif = btn.dataset.vue;
      rafraichirVue();
    });
  });

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const resultats = await rechercherFilms(champ.value);
      afficher(resultats);
    });
  }

  rafraichirVue();
}

/* ===========================
   Page Vote (Prochaine seance)
   =========================== */
async function initialiserPageVote() {
  const grille = document.getElementById('grille-votes');
  const statutBdd = document.getElementById('statut-bdd');

  if (statutBdd) {
    statutBdd.textContent = 'BASE DE DONNÉES : ' + getNomBase();
  }

  async function afficherVotes() {
    const votes = await lireVotes();
    const candidats = FILMS_PAR_DEFAUT.slice(1, 5);

    let totalGlobal = 0;
    candidats.forEach(function (film) {
      totalGlobal += votes[film.id] || film.votes;
    });

    grille.innerHTML = '';

    candidats.forEach(function (film) {
      const nb = votes[film.id] || film.votes;
      const pourcent = totalGlobal > 0 ? Math.round((nb / totalGlobal) * 100) : 0;
      const deja = aDejaVote(film.id);

      const carte = document.createElement('article');
      carte.className = 'carte-vote';
      carte.innerHTML =
        '<img src="' + film.image + '" alt="' + film.titre + '">' +
        '<div class="carte-vote-corps">' +
          '<div>' +
            '<h3 class="film-titre">' + film.titre + '</h3>' +
            '<p class="film-real">' + film.realisateur + ' · ' + film.annee + ' · ' + film.duree + '</p>' +
          '</div>' +
          '<div>' +
            '<div class="film-meta">' +
              '<span>' + nb + ' VOTES</span>' +
              '<span>' + pourcent + '%</span>' +
            '</div>' +
            '<div class="barre-pourcentage">' +
              '<div class="barre-remplie" style="width: ' + pourcent + '%;"></div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn ' + (deja ? 'btn-contour' : 'btn-clair') + '" ' +
            (deja ? 'disabled' : '') + '>' +
            (deja ? 'VOTE ENREGISTRÉ' : 'VOTER POUR CE FILM') +
          '</button>' +
        '</div>';

      const bouton = carte.querySelector('button');
      bouton.addEventListener('click', async function () {
        await voterPourFilm(film.id);
        afficherVotes();
      });

      grille.appendChild(carte);
    });
  }

  afficherVotes();
}

/* ===========================
   Page Critiques (BDD + Form)
   =========================== */
async function initialiserPageCritiques() {
  const conteneur = document.getElementById('liste-critiques');
  const formulaire = document.getElementById('form-critique');
  const confirmation = document.getElementById('message-confirmation');
  const statutBdd = document.getElementById('statut-bdd');

  if (statutBdd) {
    statutBdd.textContent = 'BASE DE DONNÉES : ' + getNomBase();
  }

  async function afficherCritiques() {
    const critiques = await lireCritiques();
    conteneur.innerHTML = '';

    critiques.forEach(function (c) {
      const article = document.createElement('article');
      article.className = 'carte-critique';
      article.innerHTML =
        '<div class="critique-haut">' +
          '<h3 class="critique-film">' + c.film + '</h3>' +
          '<span class="critique-note">NOTE ' + c.note + ' / 5</span>' +
        '</div>' +
        '<p class="critique-texte"></p>' +
        '<p class="critique-auteur">PAR ' + c.auteur + ' · LE ' + c.date + '</p>';

      // Utilisation de textContent pour eviter toute injection HTML
      article.querySelector('.critique-texte').textContent = c.texte;
      conteneur.appendChild(article);
    });
  }

  if (formulaire) {
    formulaire.addEventListener('submit', async function (e) {
      e.preventDefault();

      await ajouterCritique({
        film: document.getElementById('critique-film').value,
        auteur: document.getElementById('critique-auteur').value.trim(),
        note: document.getElementById('critique-note').value,
        texte: document.getElementById('critique-texte').value.trim()
      });

      formulaire.reset();
      confirmation.classList.add('visible');
      setTimeout(function () {
        confirmation.classList.remove('visible');
      }, 4000);

      afficherCritiques();
    });
  }

  afficherCritiques();
}
