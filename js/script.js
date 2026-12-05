// Script principal de Kino Lille (Layout Netflix/Prime, apercus scenes HD sans pub, API TMDB + BDD)

let filmCourantHero = 0;
let minuteurHero = null;

document.addEventListener('DOMContentLoaded', function () {
  initialiserMenuMobile();
  initialiserEnteteScroll();
  initialiserRechercheRapide();
  initialiserModaleLightDismiss();
  initialiserFlechesDefilement();
  mettreAJourCompteurWatchlist();

  // Synchronise la Watchlist avec Supabase si configure
  synchroniserWatchlistDepuisSupabase();

  if (document.getElementById('hero-diapo')) {
    initialiserAccueilStreaming();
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
   Navigation, scroll & recherche rapide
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

function initialiserRechercheRapide() {
  const form = document.getElementById('recherche-rapide');
  const champ = document.getElementById('champ-nav');
  if (!form || !champ) return;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const mot = champ.value.trim();
    if (mot !== '') {
      window.location.href = 'archives.html?q=' + encodeURIComponent(mot);
    }
  });
}

function initialiserFlechesDefilement() {
  const boutons = document.querySelectorAll('.btn-defiler');
  boutons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const rangee = document.getElementById(btn.dataset.cible);
      if (!rangee) return;
      const direction = Number(btn.dataset.dir);
      rangee.scrollBy({ left: direction * 720, behavior: 'smooth' });
    });
  });
}

/* ===========================
   Accueil Netflix / Amazon Prime
   =========================== */
async function initialiserAccueilStreaming() {
  const [populaires, top10, recents] = await Promise.all([
    chargerPopulairesTMDB(),
    chargerTop10TMDB(),
    chargerRecentsTMDB()
  ]);

  // 1. Hero plein ecran avec les 4 plus gros films populaires
  initialiserHero(populaires.slice(0, 4));

  // 2. Rangees horizontales
  remplirConteneurFilms('rangee-populaires', populaires);
  remplirRangeeTop10('rangee-top10', top10);
  remplirConteneurFilms('rangee-recents', recents);

  // 3. Onglets par genre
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

// Rangee Top 10 numerotee (1 a 10 avec affiches verticales facon Netflix)
function remplirRangeeTop10(idConteneur, listeFilms) {
  const conteneur = document.getElementById(idConteneur);
  if (!conteneur) return;

  conteneur.innerHTML = '';
  listeFilms.forEach(function (film, index) {
    const article = document.createElement('article');
    article.className = 'carte-top10';
    article.innerHTML =
      '<span class="rang-numero">' + (index + 1) + '</span>' +
      '<img class="affiche-top10" src="' + (film.affiche || film.image) + '" alt="Affiche de ' + film.titre + '" loading="lazy">';

    article.addEventListener('click', function () {
      ouvrirModaleFilm(film);
    });

    conteneur.appendChild(article);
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

  chargerGenre(878);
}

/* ===========================
   Hero Billboard (Diaporama 01 / 04, zero pub)
   =========================== */
function initialiserHero(filmsHero) {
  const barres = document.querySelectorAll('.diapo-barre');
  const sectionHero = document.getElementById('hero-diapo');

  function afficherSlide(index) {
    filmCourantHero = index;
    const film = filmsHero[index];

    document.getElementById('hero-image').src = film.imageHero || film.image;
    document.getElementById('hero-image').alt = 'Scène du film ' + film.titre;
    document.getElementById('hero-seance').textContent = 'N°' + (index + 1) + ' DES TENDANCES · FILM EN SALLE / STREAMING';
    document.getElementById('hero-titre').textContent = film.titre;
    document.getElementById('hero-match').textContent = (film.recommandation || 94) + '% Recommandé';
    document.getElementById('hero-annee').textContent = film.annee;
    document.getElementById('hero-note').textContent = 'TMDB ' + film.note;
    document.getElementById('hero-genre').textContent = film.realisateur;
    document.getElementById('hero-synopsis').textContent = film.synopsis;

    document.getElementById('hero-numero').textContent = '0' + (index + 1);

    barres.forEach(function (barre, i) {
      barre.classList.toggle('active', i === index);
    });

    const btnWatch = document.getElementById('hero-watchlist');
    if (btnWatch) {
      btnWatch.textContent = estDansWatchlist(film.id) ? '✓ Dans Ma Liste' : '+ Ma Liste';
    }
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

  const btnBandeAnnonce = document.getElementById('hero-bande-annonce');
  if (btnBandeAnnonce) {
    btnBandeAnnonce.addEventListener('click', function () {
      ouvrirModaleFilm(filmsHero[filmCourantHero]);
    });
  }

  const btnWatchlist = document.getElementById('hero-watchlist');
  if (btnWatchlist) {
    btnWatchlist.addEventListener('click', async function () {
      const film = filmsHero[filmCourantHero];
      const ajoute = await basculerWatchlist(film);
      btnWatchlist.textContent = ajoute ? '✓ Dans Ma Liste' : '+ Ma Liste';
    });
  }

  function relancerMinuteur() {
    clearInterval(minuteurHero);
    minuteurHero = setInterval(function () {
      const suivant = (filmCourantHero + 1) % filmsHero.length;
      afficherSlide(suivant);
    }, 8000);
  }

  afficherSlide(0);
  relancerMinuteur();
}

/* ===========================
   Carte Film (Apercu anime de vraies scenes HD au survol : ZERO pub, ZERO bouton YouTube)
   =========================== */
function creerCarteFilm(film) {
  const article = document.createElement('article');
  article.className = 'carte-film';

  const dansListe = estDansWatchlist(film.id);
  const match = film.recommandation || Math.min(99, Math.round(Number(film.note) * 11));

  article.innerHTML =
    '<div class="cadre-image">' +
      '<img src="' + film.image + '" alt="Scène de ' + film.titre + '" loading="lazy">' +
      '<span class="badge-format">' + film.format + '</span>' +
      '<span class="badge-apercu"><span class="point-rouge"></span>APERÇU HD</span>' +
      '<div class="points-scenes"></div>' +
    '</div>' +
    '<div class="carte-infos">' +
      '<h3 class="film-titre">' + film.titre + '</h3>' +
      '<div class="film-meta-rapide">' +
        '<span class="badge-match">' + match + '%</span>' +
        '<span>' + film.annee + '</span>' +
        '<span>TMDB ' + film.note + '</span>' +
      '</div>' +
      '<p class="film-extrait-texte"></p>' +
      '<div class="carte-actions">' +
        '<button type="button" class="btn-mini btn-lire">&#9654; Bande-annonce</button>' +
        '<button type="button" class="btn-mini btn-liste ' + (dansListe ? 'enregistre' : '') + '">' +
          (dansListe ? '✓ Ma Liste' : '+ Ma Liste') +
        '</button>' +
      '</div>' +
    '</div>';

  article.querySelector('.film-extrait-texte').textContent = film.synopsis;

  // Apercu anime des vraies scenes HD du film au survol (zéro pub, zéro iframe YouTube)
  const imageEl = article.querySelector('.cadre-image img');
  const pointsEl = article.querySelector('.points-scenes');
  let minuteurScenes = null;

  article.addEventListener('mouseenter', async function () {
    const scenes = await chargerScenesFilm(film);
    if (!article.matches(':hover')) return;

    article.classList.add('en-apercu');

    if (scenes.length > 1) {
      let idx = 0;

      function majPoints() {
        pointsEl.innerHTML = scenes
          .map(function (_, i) {
            return '<span class="point-scene ' + (i === idx ? 'actif' : '') + '"></span>';
          })
          .join('');
      }

      majPoints();
      minuteurScenes = setInterval(function () {
        idx = (idx + 1) % scenes.length;
        imageEl.src = scenes[idx];
        majPoints();
      }, 1600);
    }
  });

  article.addEventListener('mouseleave', function () {
    clearInterval(minuteurScenes);
    article.classList.remove('en-apercu');
    imageEl.src = film.image;
    pointsEl.innerHTML = '';
  });

  // Bouton + Ma Liste
  const btnListe = article.querySelector('.btn-liste');
  btnListe.addEventListener('click', async function (e) {
    e.stopPropagation();
    const ajoute = await basculerWatchlist(film);
    btnListe.classList.toggle('enregistre', ajoute);
    btnListe.textContent = ajoute ? '✓ Ma Liste' : '+ Ma Liste';
  });

  // Clic sur la carte ou sur "Bande-annonce"
  article.addEventListener('click', function () {
    ouvrirModaleFilm(film);
  });

  return article;
}

/* ===========================
   Modale native <dialog> (Bande-annonce sans boutons de playlist |< >|)
   =========================== */
async function ouvrirModaleFilm(film) {
  const modale = document.getElementById('modale-film');
  if (!modale) return;

  document.getElementById('modale-titre').textContent = film.titre;
  document.getElementById('modale-infos').innerHTML =
    '<span class="badge-match">' + (film.recommandation || 94) + '% Recommandé</span>' +
    '<span>' + film.annee + '</span>' +
    '<span class="badge-hd">HD</span>' +
    '<span>TMDB ' + film.note + '</span>' +
    '<span>' + film.realisateur + '</span>';
  document.getElementById('modale-synopsis').textContent = film.synopsis;

  const btnWatchModale = document.getElementById('modale-btn-watchlist');
  if (btnWatchModale) {
    btnWatchModale.textContent = estDansWatchlist(film.id) ? '✓ Dans Ma Liste' : '+ Ma Liste';
    btnWatchModale.onclick = async function () {
      const ajoute = await basculerWatchlist(film);
      btnWatchModale.textContent = ajoute ? '✓ Dans Ma Liste' : '+ Ma Liste';
    };
  }

  const zoneVideo = document.getElementById('zone-video');
  zoneVideo.innerHTML = '<img src="' + (film.imageHero || film.image) + '" alt="' + film.titre + '">';

  modale.showModal();

  const [youtubeId, details] = await Promise.all([
    chercherBandeAnnonce(film),
    chargerDetailsFilm(film.id)
  ]);

  if (details) {
    document.getElementById('modale-infos').innerHTML =
      '<span class="badge-match">' + (film.recommandation || 94) + '% Recommandé</span>' +
      '<span>' + film.annee + '</span>' +
      '<span>' + details.duree + '</span>' +
      '<span class="badge-hd">4K HD</span>' +
      '<span>TMDB ' + film.note + '</span>' +
      '<span>' + (details.genres || film.realisateur) + '</span>';
  }

  // Sans loop/playlist pour eviter les boutons |< >| de YouTube
  if (youtubeId && modale.open) {
    zoneVideo.innerHTML =
      '<iframe src="https://www.youtube-nocookie.com/embed/' + youtubeId + '?autoplay=1&rel=0&modestbranding=1" ' +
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
   Page Catalogue & Ma Liste (archives.html)
   =========================== */
async function initialiserPageArchives() {
  const grille = document.getElementById('grille-archives');
  const champ = document.getElementById('champ-recherche');
  const form = document.getElementById('form-recherche');
  const statut = document.getElementById('statut-tmdb');
  const boutonsOnglet = document.querySelectorAll('.filtre-btn');

  if (statut) {
    statut.textContent = 'API TMDB CONNECTÉE · BASE : ' + getNomBase();
  }

  const [populaires, top10] = await Promise.all([
    chargerPopulairesTMDB(),
    chargerTop10TMDB()
  ]);

  const catalogueInitial = populaires.concat(top10);
  let modeActif = 'catalogue';

  const params = new URLSearchParams(window.location.search);
  const rechercheUrl = params.get('q');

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

  async function rafraichirVue() {
    if (modeActif === 'watchlist') {
      const favoris = await synchroniserWatchlistDepuisSupabase();
      afficher(favoris);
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

  if (rechercheUrl) {
    champ.value = rechercheUrl;
    const resultats = await rechercherFilms(rechercheUrl);
    afficher(resultats);
  } else {
    rafraichirVue();
  }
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
            '<div class="film-meta-rapide" style="justify-content: space-between;">' +
              '<span>' + nb + ' VOTES</span>' +
              '<span>' + pourcent + '%</span>' +
            '</div>' +
            '<div class="barre-pourcentage">' +
              '<div class="barre-remplie" style="width: ' + pourcent + '%;"></div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn ' + (deja ? 'btn-contour' : 'btn-clair') + '" ' +
            (deja ? 'disabled' : '') + '>' +
            (deja ? 'Vote enregistré' : 'Voter pour ce film') +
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
   Page Critiques (Supabase / localStorage)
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
