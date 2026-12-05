let filmCourantHero = 0;
let minuteurHero = null;
let delaiVideoHero = null;
let delaiAffichageHero = null;
let lecteurHeroYT = null;
let lecteurApercuActif = null;
let sonHeroActif = true;
let interactionUtilisateur = false;
let modeCompte = 'connexion';
let actionApresConnexion = null;
let compteurLecteurYT = 0;
let ytApiPrete = typeof YT !== 'undefined' && typeof YT.Player === 'function';
const fileAttenteYT = [];

window.onYouTubeIframeAPIReady = function () {
  ytApiPrete = true;
  while (fileAttenteYT.length > 0) {
    const fn = fileAttenteYT.shift();
    fn();
  }
};

function quandYouTubePret(callback) {
  if (ytApiPrete || (typeof YT !== 'undefined' && typeof YT.Player === 'function')) {
    ytApiPrete = true;
    callback();
  } else {
    fileAttenteYT.push(callback);
  }
}

function peutActiverSon() {
  return sonHeroActif && (interactionUtilisateur || (navigator.userActivation && navigator.userActivation.hasBeenActive));
}

function activerInteractionUtilisateur() {
  if (interactionUtilisateur) return;
  interactionUtilisateur = true;
  if (!sonHeroActif) return;
  if (lecteurApercuActif && typeof lecteurApercuActif.unMute === 'function') {
    lecteurApercuActif.unMute();
  } else if (lecteurHeroYT && typeof lecteurHeroYT.unMute === 'function') {
    lecteurHeroYT.unMute();
  }
}

document.addEventListener('pointerdown', activerInteractionUtilisateur, { once: true });
document.addEventListener('keydown', activerInteractionUtilisateur, { once: true });

function arreterVideoHero() {
  clearTimeout(delaiVideoHero);
  clearTimeout(delaiAffichageHero);
  delaiVideoHero = null;
  delaiAffichageHero = null;
  const zone = document.getElementById('hero-video-fond');
  if (zone) {
    zone.classList.remove('actif');
  }
  if (lecteurHeroYT && typeof lecteurHeroYT.destroy === 'function') {
    try {
      lecteurHeroYT.destroy();
    } catch (e) {}
  }
  lecteurHeroYT = null;
  if (zone) {
    zone.innerHTML = '';
  }
}

document.addEventListener('DOMContentLoaded', function () {
  initialiserTransitionsPages();
  initialiserMenuMobile();
  initialiserEnteteScroll();
  initialiserRechercheRapide();
  initialiserFermetureModales();
  initialiserFlechesDefilement();
  initialiserSystemeCompte();
  mettreAJourInterfaceCompte();
  mettreAJourCompteurWatchlist();

  if (getUtilisateurConnecte()) {
    synchroniserWatchlistDepuisSupabase();
  }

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

function mettreAJourInterfaceCompte() {
  const zone = document.getElementById('zone-compte');
  const user = getUtilisateurConnecte();

  if (zone) {
    if (user) {
      zone.innerHTML =
        '<div class="zone-utilisateur">' +
          '<span class="badge-pseudo">' + user.pseudo + '</span>' +
          '<button type="button" class="btn-deconnexion" id="btn-deconnexion">Quitter</button>' +
        '</div>';

      document.getElementById('btn-deconnexion').addEventListener('click', function () {
        seDeconnecter();
        mettreAJourVerrouCritiques();
        if (document.getElementById('grille-archives')) {
          initialiserPageArchives();
        }
        if (document.getElementById('grille-votes')) {
          initialiserPageVote();
        }
      });
    } else {
      zone.innerHTML = '<button type="button" class="btn-compte-nav" id="btn-connexion-nav">Connexion</button>';
      document.getElementById('btn-connexion-nav').addEventListener('click', function () {
        ouvrirModaleCompte('Connectez-vous ou créez un compte pour enregistrer votre liste, critiquer et voter.');
      });
    }
  }

  mettreAJourVerrouCritiques();
}

function mettreAJourVerrouCritiques() {
  const verrou = document.getElementById('verrou-critique');
  const form = document.getElementById('form-critique');
  const champAuteur = document.getElementById('critique-auteur');
  if (!verrou || !form) return;

  const user = getUtilisateurConnecte();
  if (user) {
    verrou.style.display = 'none';
    form.style.display = 'block';
    if (champAuteur) champAuteur.value = user.pseudo;
  } else {
    verrou.style.display = 'block';
    form.style.display = 'none';
  }
}

function ouvrirModaleCompte(motif, callbackSucces) {
  const modale = document.getElementById('modale-compte');
  if (!modale) return;

  const motifEl = document.getElementById('motif-compte');
  const erreurEl = document.getElementById('erreur-compte');

  if (motifEl && motif) motifEl.textContent = motif;
  if (erreurEl) {
    erreurEl.textContent = '';
    erreurEl.classList.remove('visible');
  }

  actionApresConnexion = callbackSucces || null;
  modale.showModal();
}

function initialiserSystemeCompte() {
  const modale = document.getElementById('modale-compte');
  const ongletCo = document.getElementById('onglet-connexion');
  const ongletIns = document.getElementById('onglet-inscription');
  const groupePseudo = document.getElementById('groupe-pseudo');
  const champPseudo = document.getElementById('compte-pseudo');
  const btnValider = document.getElementById('btn-valider-compte');
  const form = document.getElementById('form-compte');
  const erreurEl = document.getElementById('erreur-compte');

  if (!modale || !form) return;

  function choisirMode(mode) {
    modeCompte = mode;
    const estInscription = mode === 'inscription';
    ongletCo.classList.toggle('actif', !estInscription);
    ongletIns.classList.toggle('actif', estInscription);
    groupePseudo.style.display = estInscription ? 'block' : 'none';
    champPseudo.required = estInscription;
    btnValider.textContent = estInscription ? 'Créer mon compte' : 'Se connecter';
    erreurEl.classList.remove('visible');
  }

  ongletCo.addEventListener('click', function () {
    choisirMode('connexion');
  });

  ongletIns.addEventListener('click', function () {
    choisirMode('inscription');
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    erreurEl.classList.remove('visible');

    const email = document.getElementById('compte-email').value;
    const mdp = document.getElementById('compte-mdp').value;
    const pseudo = champPseudo.value;

    let resultat;
    if (modeCompte === 'inscription') {
      resultat = await creerCompte(pseudo, email, mdp);
    } else {
      resultat = await seConnecter(email, mdp);
    }

    if (!resultat.ok) {
      erreurEl.textContent = resultat.message;
      erreurEl.classList.add('visible');
      return;
    }

    form.reset();
    modale.close();
    mettreAJourInterfaceCompte();
    mettreAJourCompteurWatchlist();

    if (typeof actionApresConnexion === 'function') {
      const fn = actionApresConnexion;
      actionApresConnexion = null;
      fn();
    }
  });
}

function initialiserTransitionsPages() {
  const barre = document.createElement('div');
  barre.className = 'barre-transition';
  document.body.prepend(barre);

  window.addEventListener('pageshow', function () {
    document.body.classList.remove('page-sortie');
  });

  document.addEventListener('click', function (e) {
    const lien = e.target.closest('a[href]');
    if (!lien) return;
    if (lien.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey) return;

    const href = lien.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || href.startsWith('mailto:')) return;

    const destination = new URL(href, window.location.href);
    if (destination.pathname === window.location.pathname && destination.search === window.location.search) {
      return;
    }

    e.preventDefault();
    arreterVideoHero();
    document.body.classList.add('page-sortie');
    setTimeout(function () {
      window.location.href = destination.href;
    }, 220);
  });
}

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

async function initialiserAccueilStreaming() {
  const populaires = await chargerPopulairesTMDB();
  const top10 = await chargerTop10TMDB();
  const recents = await chargerRecentsTMDB();

  initialiserHero(populaires.slice(0, 4));
  remplirConteneurFilms('rangee-populaires', populaires);
  remplirRangeeTop10('rangee-top10', top10);
  remplirConteneurFilms('rangee-recents', recents);
  initialiserSectionGenres();
}

function remplirConteneurFilms(idConteneur, listeFilms) {
  const conteneur = document.getElementById(idConteneur);
  if (!conteneur) return;

  conteneur.innerHTML = '';
  listeFilms.forEach(function (film, i) {
    conteneur.appendChild(creerCarteFilm(film));
    if (i < 10) {
      chercherBandeAnnonce(film);
    }
  });
}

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

function initialiserHero(filmsHero) {
  const barres = document.querySelectorAll('.diapo-barre');
  const sectionHero = document.getElementById('hero-diapo');
  const zoneVideoFond = document.getElementById('hero-video-fond');
  const btnSon = document.getElementById('hero-son');

  function lancerVideoHero(film, delaiMs) {
    arreterVideoHero();
    if (!zoneVideoFond) return;

    const attente = typeof delaiMs === 'number' ? delaiMs : 0;

    delaiVideoHero = setTimeout(async function () {
      delaiVideoHero = null;
      const youtubeId = await chercherBandeAnnonce(film);
      if (!youtubeId || filmsHero[filmCourantHero].id !== film.id) return;
      if (window.scrollY > 480) return;

      quandYouTubePret(function () {
        if (filmsHero[filmCourantHero].id !== film.id) return;
        compteurLecteurYT += 1;
        const idDiv = 'yt-hero-' + compteurLecteurYT;
        zoneVideoFond.innerHTML = '<div id="' + idDiv + '"></div>';

        lecteurHeroYT = new YT.Player(idDiv, {
          width: '100%',
          height: '100%',
          videoId: youtubeId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            cc_load_policy: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            start: 18
          },
          events: {
            onReady: function (event) {
              if (peutActiverSon()) {
                event.target.unMute();
              } else {
                event.target.mute();
              }
              event.target.playVideo();
            },
            onStateChange: function (event) {
              if (event.data === 1) {
                clearTimeout(delaiAffichageHero);
                delaiAffichageHero = setTimeout(function () {
                  zoneVideoFond.classList.add('actif');
                }, 300);
              } else if (event.data === 0) {
                event.target.seekTo(18);
                event.target.playVideo();
              } else {
                zoneVideoFond.classList.remove('actif');
              }
            },
            onError: function () {
              arreterVideoHero();
            }
          }
        });
      });
    }, attente);
  }

  function afficherSlide(index) {
    filmCourantHero = index;
    const film = filmsHero[index];

    document.getElementById('hero-image').src = film.imageHero || film.image;
    document.getElementById('hero-image').alt = 'Scène du film ' + film.titre;
    document.getElementById('hero-seance').textContent = 'N°' + (index + 1) + ' des tendances';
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

    lancerVideoHero(film);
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
      if (!lecteurHeroYT && !delaiVideoHero) {
        lancerVideoHero(filmsHero[filmCourantHero]);
      }
    });
    sectionHero.addEventListener('mouseleave', function () {
      relancerMinuteur();
    });
  }

  window.addEventListener('scroll', function () {
    if (window.scrollY > 480 && (lecteurHeroYT || delaiVideoHero)) {
      arreterVideoHero();
    }
  });

  if (btnSon) {
    btnSon.textContent = sonHeroActif ? 'Son : actif' : 'Son : coupé';
    btnSon.addEventListener('click', function () {
      sonHeroActif = !sonHeroActif;
      btnSon.textContent = sonHeroActif ? 'Son : actif' : 'Son : coupé';
      if (lecteurHeroYT && typeof lecteurHeroYT.mute === 'function') {
        if (sonHeroActif) {
          lecteurHeroYT.unMute();
        } else {
          lecteurHeroYT.mute();
        }
      } else {
        lancerVideoHero(filmsHero[filmCourantHero], 0);
      }
    });
  }

  const btnBandeAnnonce = document.getElementById('hero-bande-annonce');
  if (btnBandeAnnonce) {
    btnBandeAnnonce.addEventListener('click', function () {
      arreterVideoHero();
      ouvrirModaleFilm(filmsHero[filmCourantHero]);
    });
  }

  const btnWatchlist = document.getElementById('hero-watchlist');
  if (btnWatchlist) {
    btnWatchlist.addEventListener('click', async function () {
      const film = filmsHero[filmCourantHero];
      const res = await basculerWatchlist(film);
      if (res.besoinConnexion) {
        ouvrirModaleCompte('Connectez-vous ou créez un compte pour ajouter ce film à Ma Liste.', async function () {
          const r2 = await basculerWatchlist(film);
          btnWatchlist.textContent = r2.ajoute ? '✓ Dans Ma Liste' : '+ Ma Liste';
        });
        return;
      }
      btnWatchlist.textContent = res.ajoute ? '✓ Dans Ma Liste' : '+ Ma Liste';
    });
  }

  function relancerMinuteur() {
    clearInterval(minuteurHero);
    minuteurHero = setInterval(function () {
      const suivant = (filmCourantHero + 1) % filmsHero.length;
      afficherSlide(suivant);
    }, 25000);
  }

  filmsHero.forEach(function (f) {
    chercherBandeAnnonce(f);
  });

  afficherSlide(0);
  relancerMinuteur();
}

function creerCarteFilm(film) {
  const article = document.createElement('article');
  article.className = 'carte-film';

  const dansListe = estDansWatchlist(film.id);
  const match = film.recommandation || Math.min(99, Math.round(Number(film.note) * 11));

  article.innerHTML =
    '<div class="cadre-image">' +
      '<img src="' + film.image + '" alt="Scène de ' + film.titre + '" loading="lazy">' +
      '<div class="apercu-video"></div>' +
      '<span class="badge-format">' + film.format + '</span>' +
      '<span class="badge-apercu"><span class="point-rouge"></span>APERÇU</span>' +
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

  const zoneApercu = article.querySelector('.apercu-video');
  let minuteurAffichage = null;
  let lecteurYT = null;

  function arreterApercu() {
    clearTimeout(minuteurAffichage);
    article.classList.remove('video-prete');
    if (lecteurApercuActif === lecteurYT) {
      lecteurApercuActif = null;
    }
    if (lecteurYT && typeof lecteurYT.destroy === 'function') {
      try {
        lecteurYT.destroy();
      } catch (e) {}
    }
    lecteurYT = null;
    zoneApercu.innerHTML = '';
    if (window.scrollY <= 480 && peutActiverSon() && lecteurHeroYT && typeof lecteurHeroYT.unMute === 'function') {
      lecteurHeroYT.unMute();
    }
  }

  article.addEventListener('mouseenter', async function () {
    if (lecteurYT) return;
    if (lecteurHeroYT && typeof lecteurHeroYT.mute === 'function') {
      lecteurHeroYT.mute();
    }

    const youtubeId = await chercherBandeAnnonce(film);
    if (!youtubeId || !article.matches(':hover') || lecteurYT) return;

    quandYouTubePret(function () {
      if (!article.matches(':hover') || lecteurYT) return;
      compteurLecteurYT += 1;
      const idDiv = 'yt-apercu-' + compteurLecteurYT;
      zoneApercu.innerHTML = '<div id="' + idDiv + '"></div>';

      lecteurYT = new YT.Player(idDiv, {
        width: '100%',
        height: '380',
        videoId: youtubeId,
        host: 'https://www.youtube-nocookie.com',
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          cc_load_policy: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: 20
        },
        events: {
          onReady: function (event) {
            lecteurApercuActif = event.target;
            if (peutActiverSon()) {
              event.target.unMute();
            } else {
              event.target.mute();
            }
            event.target.playVideo();
          },
          onStateChange: function (event) {
            if (event.data === 1 && article.matches(':hover')) {
              clearTimeout(minuteurAffichage);
              minuteurAffichage = setTimeout(function () {
                if (article.matches(':hover')) {
                  article.classList.add('video-prete');
                }
              }, 250);
            } else if (event.data === 0) {
              event.target.seekTo(20);
              event.target.playVideo();
            } else {
              article.classList.remove('video-prete');
            }
          },
          onError: function () {
            arreterApercu();
          }
        }
      });
    });
  });

  article.addEventListener('mouseleave', arreterApercu);

  const btnListe = article.querySelector('.btn-liste');
  btnListe.addEventListener('click', async function (e) {
    e.stopPropagation();
    const res = await basculerWatchlist(film);
    if (res.besoinConnexion) {
      ouvrirModaleCompte('Créez un compte ou connectez-vous pour enregistrer des films dans Ma Liste.', async function () {
        const r2 = await basculerWatchlist(film);
        btnListe.classList.toggle('enregistre', r2.ajoute);
        btnListe.textContent = r2.ajoute ? '✓ Ma Liste' : '+ Ma Liste';
      });
      return;
    }
    btnListe.classList.toggle('enregistre', res.ajoute);
    btnListe.textContent = res.ajoute ? '✓ Ma Liste' : '+ Ma Liste';
  });

  article.addEventListener('click', function () {
    arreterApercu();
    ouvrirModaleFilm(film);
  });

  return article;
}

async function ouvrirModaleFilm(film) {
  const modale = document.getElementById('modale-film');
  if (!modale) return;

  arreterVideoHero();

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
      const res = await basculerWatchlist(film);
      if (res.besoinConnexion) {
        modale.close();
        ouvrirModaleCompte('Connectez-vous ou créez un compte pour ajouter ce film à Ma Liste.', async function () {
          await basculerWatchlist(film);
        });
        return;
      }
      btnWatchModale.textContent = res.ajoute ? '✓ Dans Ma Liste' : '+ Ma Liste';
    };
  }

  const zoneVideo = document.getElementById('zone-video');
  zoneVideo.innerHTML = '<img src="' + (film.imageHero || film.image) + '" alt="' + film.titre + '">';

  modale.showModal();

  const youtubeId = await chercherBandeAnnonce(film);
  const details = await chargerDetailsFilm(film.id);

  if (details) {
    document.getElementById('modale-infos').innerHTML =
      '<span class="badge-match">' + (film.recommandation || 94) + '% Recommandé</span>' +
      '<span>' + film.annee + '</span>' +
      '<span>' + details.duree + '</span>' +
      '<span class="badge-hd">4K HD</span>' +
      '<span>TMDB ' + film.note + '</span>' +
      '<span>' + (details.genres || film.realisateur) + '</span>';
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

function initialiserFermetureModales() {
  const modales = document.querySelectorAll('dialog');
  modales.forEach(function (modale) {
    modale.addEventListener('click', function (e) {
      if (e.target === modale) {
        modale.close();
      }
    });
  });
}

async function initialiserPageArchives() {
  const grille = document.getElementById('grille-archives');
  const champ = document.getElementById('champ-recherche');
  const form = document.getElementById('form-recherche');
  const boutonsOnglet = document.querySelectorAll('.filtre-btn');

  const populaires = await chargerPopulairesTMDB();
  const top10 = await chargerTop10TMDB();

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
      if (!getUtilisateurConnecte()) {
        grille.innerHTML =
          '<div style="grid-column: 1 / -1; padding: 28px; background: var(--noir-carte); border: 1px solid var(--bordure); border-radius: 6px;">' +
            '<p style="color: var(--gris); margin-bottom: 16px;">Connectez-vous ou créez un compte pour retrouver votre liste personnelle de films.</p>' +
            '<button type="button" class="btn btn-clair" id="btn-co-watchlist">Se connecter / Créer un compte</button>' +
          '</div>';
        document.getElementById('btn-co-watchlist').addEventListener('click', function () {
          ouvrirModaleCompte('Connectez-vous pour accéder à Ma Liste.', rafraichirVue);
        });
        return;
      }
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

async function initialiserPageVote() {
  const grille = document.getElementById('grille-votes');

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
        const res = await voterPourFilm(film.id);
        if (res.besoinConnexion) {
          ouvrirModaleCompte('Connectez-vous ou créez un compte pour voter pour la prochaine séance.', async function () {
            await voterPourFilm(film.id);
            afficherVotes();
          });
          return;
        }
        afficherVotes();
      });

      grille.appendChild(carte);
    });
  }

  afficherVotes();
}

async function initialiserPageCritiques() {
  const conteneur = document.getElementById('liste-critiques');
  const formulaire = document.getElementById('form-critique');
  const confirmation = document.getElementById('message-confirmation');
  const btnOuvrirCo = document.getElementById('btn-ouvrir-connexion-critique');
  const champFilm = document.getElementById('critique-film');
  const champNote = document.getElementById('critique-note');
  const boutonsEtoiles = document.querySelectorAll('#selecteur-etoiles .etoile-btn');
  const texteNote = document.getElementById('texte-note-choix');
  const blocApercuForm = document.getElementById('apercu-film-form');

  if (btnOuvrirCo) {
    btnOuvrirCo.addEventListener('click', function () {
      ouvrirModaleCompte('Connectez-vous ou créez un compte pour publier votre critique.', function () {
        mettreAJourVerrouCritiques();
      });
    });
  }

  boutonsEtoiles.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const valeur = Number(btn.dataset.val);
      champNote.value = String(valeur);
      if (texteNote) texteNote.textContent = valeur + ' / 5';
      boutonsEtoiles.forEach(function (b) {
        b.classList.toggle('active', Number(b.dataset.val) <= valeur);
      });
    });
  });

  let minuteurApercuForm = null;
  if (champFilm && blocApercuForm) {
    champFilm.addEventListener('input', function () {
      clearTimeout(minuteurApercuForm);
      const valeur = champFilm.value.trim();
      if (valeur.length < 2) {
        blocApercuForm.style.display = 'none';
        return;
      }
      minuteurApercuForm = setTimeout(async function () {
        const info = await chercherAfficheFilm(valeur);
        if (info && info.affiche) {
          document.getElementById('apercu-film-img').src = info.affiche;
          document.getElementById('apercu-film-nom').textContent = valeur;
          document.getElementById('apercu-film-meta').textContent =
            (info.annee ? info.annee : '') + (info.note ? ' · TMDB ' + info.note : '');
          blocApercuForm.style.display = 'flex';
        }
      }, 450);
    });
  }

  mettreAJourVerrouCritiques();

  function genererEtoiles(note) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      html += '<span class="' + (i <= note ? 'etoile-pleine' : 'etoile-vide') + '">&#9733;</span>';
    }
    return html;
  }

  async function afficherCritiques() {
    const critiques = await lireCritiques();
    conteneur.innerHTML = '';

    for (let i = 0; i < critiques.length; i++) {
      const c = critiques[i];
      const infoFilm = await chercherAfficheFilm(c.film);
      const initiale = (c.auteur || 'K').trim().charAt(0).toUpperCase();

      const article = document.createElement('article');
      article.className = 'carte-critique';
      article.innerHTML =
        '<div class="critique-affiche">' +
          '<img src="' + (infoFilm.affiche || 'images/in-the-mood.jpg') + '" alt="Affiche de ' + c.film + '" loading="lazy">' +
        '</div>' +
        '<div class="critique-corps">' +
          '<div class="critique-haut">' +
            '<div>' +
              '<h3 class="critique-film">' + c.film + '</h3>' +
              (infoFilm.annee ? '<span class="critique-annee">' + infoFilm.annee + (infoFilm.note ? ' · TMDB ' + infoFilm.note : '') + '</span>' : '') +
            '</div>' +
            '<div class="critique-note-bloc">' +
              '<span class="critique-etoiles">' + genererEtoiles(Number(c.note)) + '</span>' +
              '<span class="critique-note">' + c.note + ' / 5</span>' +
            '</div>' +
          '</div>' +
          '<p class="critique-texte"></p>' +
          '<div class="critique-pied">' +
            '<span class="avatar-auteur">' + initiale + '</span>' +
            '<span class="critique-auteur">Par <strong>' + c.auteur + '</strong> · le ' + c.date + '</span>' +
          '</div>' +
        '</div>';

      article.querySelector('.critique-texte').textContent = c.texte;
      conteneur.appendChild(article);
    }
  }

  if (formulaire) {
    formulaire.addEventListener('submit', async function (e) {
      e.preventDefault();

      const res = await ajouterCritique({
        film: champFilm.value.trim(),
        note: champNote.value,
        texte: document.getElementById('critique-texte').value.trim()
      });

      if (res.besoinConnexion) {
        ouvrirModaleCompte('Connectez-vous pour publier une critique.');
        return;
      }

      champFilm.value = '';
      document.getElementById('critique-texte').value = '';
      if (blocApercuForm) blocApercuForm.style.display = 'none';
      confirmation.classList.add('visible');
      setTimeout(function () {
        confirmation.classList.remove('visible');
      }, 4000);

      afficherCritiques();
    });
  }

  afficherCritiques();
}
