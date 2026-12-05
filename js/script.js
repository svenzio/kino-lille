// Script principal de Kino Lille (Hero dynamique, rangees TMDB facon Netflix, apercus video)

let filmCourantHero = 0;
let minuteurHero = null;
let delaiVideoHero = null;
let sonHeroActif = false;

// Construit l'URL d'un extrait YouTube muet en lecture automatique (sans controles)
function creerUrlApercu(youtubeId, debut, avecSon) {
  const muet = avecSon ? 0 : 1;
  const secondes = debut || 18;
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
  initialiserFlechesDefilement();
  mettreAJourCompteurWatchlist();

  if (document.getElementById('hero-diapo')) {
    initialiserAccueilNetflix();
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
   Navigation mobile & Scroll
   =========================== */
function initialiserMenuMobile() {
  const bouton = document.getElementById('bouton-burger');
  const menu = document.getElementById('menu-principal');
  if (!bouton || !menu) return;

  bouton.addEventListener('click', function () {
    menu.classList.toggle('ouvert');
  });
}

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

// Fleches gauche/droite pour faire defiler les rangees de films
function initialiserFlechesDefilement() {
  const boutons = document.querySelectorAll('.btn-defiler');
  boutons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const rangee = document.getElementById(btn.dataset.cible);
      if (!rangee) return;
      const direction = Number(btn.dataset.dir);
      rangee.scrollBy({ left: direction * 680, behavior: 'smooth' });
    });
  });
}

/* ===========================
   Page Accueil (facon Netflix / Prime)
   =========================== */
async function initialiserAccueilNetflix() {
  // On charge les 3 rangees en parallele depuis l'API TMDB
  const [tendances, nouveautes, classiques] = await Promise.all([
    chargerTendancesTMDB(),
    chargerNouveautesTMDB(),
    chargerClassiquesTMDB()
  ]);

  // 1. Hero plein ecran avec les 4 premieres tendances TMDB
  initialiserHero(tendances.slice(0, 4));

  // 2. Remplissage des rangees horizontales
  remplirConteneurFilms('rangee-tendances', tendances);
  remplirConteneurFilms('rangee-nouveautes', nouveautes);
  remplirConteneurFilms('rangee-classiques', classiques);

  // 3. Section Explorer par genre (onglets cliquables)
  initialiserSectionGenres();
}

function remplirConteneurFilms(idConteneur, listeFilms) {
  const conteneur = document.getElementById(idConteneur);
  if (!conteneur) return;

  conteneur.innerHTML = '';
  listeFilms.forEach(function (film) {
    conteneur.appendChild(creerCarteFilm(film));
  });
}

async function initialiserSectionGenres() {
  const boutons = document.querySelectorAll('#genres .filtre-btn');
  const grille = document.getElementById('grille-genres');
  if (!grille || boutons.length === 0) return;

  async function chargerGenre(idGenre) {
    grille.innerHTML = '<p style="color: var(--gris);">Chargement des films…</p>';
    const films = await chargerParGenreTMDB(idGenre);
    remplirConteneurFilms('grille-genres', films);
  }

  boutons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      boutons.forEach(function (b) {
        b.classList.remove('actif');
      });
      btn.classList.add('actif');
      chargerGenre(Number(btn.dataset.genre));
    });
  });

  // Charge Science-Fiction (878) par defaut
  chargerGenre(878);
}

/* ===========================
   Diaporama Hero (01 / 04) + Video fond
   =========================== */
function initialiserHero(filmsHero) {
  const sectionHero = document.getElementById('hero-diapo');
  const zoneVideoFond = document.getElementById('hero-video-fond');
  const barres = document.querySelectorAll('.diapo-barre');
  const btnSon = document.getElementById('hero-son');

  async function lancerVideoFond(film) {
    if (!zoneVideoFond) return;
    clearTimeout(delaiVideoHero);
    zoneVideoFond.classList.remove('actif');
    zoneVideoFond.innerHTML = '';

    const youtubeId = await chercherBandeAnnonce(film);
    if (!youtubeId) return;

    // Verifie que l'utilisateur n'a pas deja change de film entre-temps
    if (filmsHero[filmCourantHero].id !== film.id) return;

    delaiVideoHero = setTimeout(function () {
      const iframe = document.createElement('iframe');
      iframe.src = creerUrlApercu(youtubeId, film.debutExtrait, sonHeroActif);
      iframe.title = 'Aperçu de ' + film.titre;
      iframe.allow = 'autoplay; encrypted-media';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.addEventListener('load', function () {
        setTimeout(function () {
          zoneVideoFond.classList.add('actif');
        }, 900);
      });
      zoneVideoFond.appendChild(iframe);
    }, 800);
  }

  function afficherSlide(index) {
    filmCourantHero = index;
    const film = filmsHero[index];

    document.getElementById('hero-image').src = film.imageHero || film.image;
    document.getElementById('hero-image').alt = 'Photogramme du film ' + film.titre;
    document.getElementById('hero-seance').textContent = film.seance + ' · ' + film.format;
    document.getElementById('hero-titre').textContent = film.titre;
    document.getElementById('hero-infos').textContent =
      film.realisateur + ' · ' + film.annee + ' · ' + film.duree + ' · TMDB ' + film.note;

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

  if (sectionHero) {
    sectionHero.addEventListener('mouseenter', function () {
      clearInterval(minuteurHero);
    });
    sectionHero.addEventListener('mouseleave', function () {
      relancerMinuteur();
    });
  }

  if (btnSon) {
    btnSon.addEventListener('click', function () {
      sonHeroActif = !sonHeroActif;
      btnSon.textContent = sonHeroActif ? 'SON : ACTIF' : 'SON : COUPÉ';
      lancerVideoFond(filmsHero[filmCourantHero]);
    });
  }

  const btnBandeAnnonce = document.getElementById('hero-bande-annonce');
  if (btnBandeAnnonce) {
    btnBandeAnnonce.addEventListener('click', function () {
      ouvrirModaleFilm(filmsHero[filmCourantHero]);
    });
  }

  const btnWatchlist = document.getElementById('hero-watchlist');
  if (btnWatchlist) {
    btnWatchlist.addEventListener('click', function () {
      const film = filmsHero[filmCourantHero];
      const ajoute = basculerWatchlist(film);
      btnWatchlist.textContent = ajoute ? 'DANS MA WATCHLIST' : 'AJOUTER À MA WATCHLIST';
    });
  }

  function relancerMinuteur() {
    clearInterval(minuteurHero);
    minuteurHero = setInterval(function () {
      const suivant = (filmCourantHero + 1) % filmsHero.length;
      afficherSlide(suivant);
    }, 14000);
  }

  afficherSlide(0);
  relancerMinuteur();
}

/* ===========================
   Carte Film + Apercu au survol
   =========================== */
function creerCarteFilm(film) {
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
        '<span>' + film.annee + '</span>' +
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

  // Bouton Watchlist
  const btnListe = article.querySelector('.btn-coeur');
  btnListe.addEventListener('click', function (e) {
    e.stopPropagation();
    const ajoute = basculerWatchlist(film);
    btnListe.classList.toggle('enregistre', ajoute);
    btnListe.textContent = ajoute ? 'SAUVEGARDÉ' : '+ LISTE';
  });

  // Clic sur la carte pour ouvrir la fiche complete + bande-annonce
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

  // Bouton Watchlist dans la modale
  const btnWatchModale = document.getElementById('modale-btn-watchlist');
  if (btnWatchModale) {
    btnWatchModale.textContent = estDansWatchlist(film.id)
      ? 'DANS MA WATCHLIST'
      : 'AJOUTER À MA WATCHLIST';

    btnWatchModale.onclick = function () {
      const ajoute = basculerWatchlist(film);
      btnWatchModale.textContent = ajoute ? 'DANS MA WATCHLIST' : 'AJOUTER À MA WATCHLIST';
    };
  }

  const zoneVideo = document.getElementById('zone-video');
  zoneVideo.innerHTML = '<img src="' + (film.imageHero || film.image) + '" alt="' + film.titre + '">';

  modale.showModal();

  // Charge en parallele la bande-annonce YouTube et les details (duree reelle)
  const [youtubeId, details] = await Promise.all([
    chercherBandeAnnonce(film),
    chargerDetailsFilm(film.id)
  ]);

  if (details) {
    document.getElementById('modale-infos').textContent =
      (details.genres || film.realisateur) +
      ' · ' +
      film.annee +
      ' · ' +
      details.duree +
      ' · NOTE TMDB ' +
      film.note;
  }

  if (youtubeId && modale.open) {
    zoneVideo.innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + youtubeId + '?autoplay=1&rel=0" ' +
      'title="Bande-annonce de ' + film.titre + '" allow="autoplay; encrypted-media" ' +
      'referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
  }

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
      ? 'API TMDB CONNECTÉE — RECHERCHE MONDIALE EN DIRECT ACTIVÉE'
      : 'CATALOGUE LOCAL ACTIF';
  }

  const [tendances, classiques] = await Promise.all([
    chargerTendancesTMDB(),
    chargerClassiquesTMDB()
  ]);

  const catalogueInitial = tendances.slice(0, 8).concat(classiques.slice(0, 8));
  let modeActif = 'catalogue';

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
      grille.appendChild(creerCarteFilm(film));
    });
  }

  function rafraichirVue() {
    if (modeActif === 'watchlist') {
      afficher(lireWatchlist());
    } else {
      afficher(catalogueInitial);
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
      if (champ.value.trim() === '') {
        rafraichirVue();
        return;
      }
      grille.innerHTML = '<p style="color: var(--gris);">Recherche sur TMDB…</p>';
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
    statutBdd.textContent = 'STOCKAGE : ' + getNomBase();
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
   Page Critiques (localStorage / Supabase)
   =========================== */
async function initialiserPageCritiques() {
  const conteneur = document.getElementById('liste-critiques');
  const formulaire = document.getElementById('form-critique');
  const confirmation = document.getElementById('message-confirmation');
  const statutBdd = document.getElementById('statut-bdd');

  if (statutBdd) {
    statutBdd.textContent = 'STOCKAGE : ' + getNomBase();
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
