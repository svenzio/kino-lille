// Appels simples vers l'API gratuite TMDB (vrais films connus + scenes HD)

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_BACKDROP = 'https://image.tmdb.org/t/p/w780';
const TMDB_HERO = 'https://image.tmdb.org/t/p/w1280';
const TMDB_POSTER = 'https://image.tmdb.org/t/p/w500';

// Caches simples pour eviter les appels en double
const cacheVideos = {};
const cacheScenes = {};

const NOMS_GENRES = {
  28: 'Action',
  12: 'Aventure',
  16: 'Animation',
  35: 'Comédie',
  80: 'Crime',
  99: 'Documentaire',
  18: 'Drame',
  14: 'Fantastique',
  27: 'Horreur',
  9648: 'Mystère',
  10749: 'Romance',
  878: 'Science-Fiction',
  53: 'Thriller'
};

function tmdbActif() {
  return Boolean(CONFIG.TMDB_API_KEY);
}

async function appelerTMDB(route, paramsSupplementaires) {
  if (!tmdbActif()) return null;

  const extra = paramsSupplementaires ? '&' + paramsSupplementaires : '';
  const url =
    TMDB_BASE +
    route +
    '?api_key=' +
    encodeURIComponent(CONFIG.TMDB_API_KEY) +
    '&language=fr-FR' +
    extra;

  try {
    const reponse = await fetch(url);
    if (!reponse.ok) return null;
    return await reponse.json();
  } catch (erreur) {
    console.log('Erreur reseau TMDB :', erreur);
    return null;
  }
}

// 1. Vrais films populaires deja sortis (minimum 4000 votes = uniquement des gros films connus)
async function chargerPopulairesTMDB() {
  const donnees = await appelerTMDB(
    '/discover/movie',
    'sort_by=popularity.desc&vote_count.gte=4000&primary_release_date.lte=2026-12-05&page=1'
  );
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path && f.poster_path && f.overview);
    })
    .slice(0, 12)
    .map(function (f) {
      return formaterFilmTMDB(f, 'POPULAIRE');
    });
}

// 2. Top 10 des films les plus cultes / mieux notes (minimum 8000 votes)
async function chargerTop10TMDB() {
  const donnees = await appelerTMDB(
    '/discover/movie',
    'sort_by=vote_average.desc&vote_count.gte=12000&primary_release_date.lte=2026-12-05&page=1'
  );
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.poster_path && f.backdrop_path);
    })
    .slice(0, 10)
    .map(function (f) {
      return formaterFilmTMDB(f, 'TOP 10');
    });
}

// 3. Films recents (2023 - 2026) vraiment connus et sortis
async function chargerRecentsTMDB() {
  const donnees = await appelerTMDB(
    '/discover/movie',
    'sort_by=popularity.desc&vote_count.gte=1500&primary_release_date.gte=2023-01-01&primary_release_date.lte=2026-12-05&page=1'
  );
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path && f.overview);
    })
    .slice(0, 12)
    .map(function (f) {
      return formaterFilmTMDB(f, 'RÉCENT');
    });
}

// 4. Films connus par genre (Action, Sci-Fi, Thriller, Drame, Animation, Horreur, Comedie)
async function chargerParGenreTMDB(idGenre) {
  const donnees = await appelerTMDB(
    '/discover/movie',
    'with_genres=' + idGenre + '&sort_by=popularity.desc&vote_count.gte=3000&primary_release_date.lte=2026-12-05'
  );
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  const etiquette = (NOMS_GENRES[idGenre] || 'FILM').toUpperCase();
  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path);
    })
    .slice(0, 8)
    .map(function (f) {
      return formaterFilmTMDB(f, etiquette);
    });
}

// 5. Recherche mondiale sur tout TMDB
async function rechercherFilms(motCle) {
  const requete = motCle.trim();

  if (tmdbActif() && requete !== '') {
    const donnees = await appelerTMDB('/search/movie', 'query=' + encodeURIComponent(requete));
    if (donnees && donnees.results) {
      return donnees.results
        .filter(function (f) {
          return Boolean(f.backdrop_path || f.poster_path);
        })
        .slice(0, 16)
        .map(function (f) {
          return formaterFilmTMDB(f, 'TMDB');
        });
    }
  }

  const minuscule = requete.toLowerCase();
  return FILMS_PAR_DEFAUT.filter(function (film) {
    return (
      film.titre.toLowerCase().includes(minuscule) ||
      film.realisateur.toLowerCase().includes(minuscule)
    );
  });
}

// 6. Recuperer plusieurs vraies scenes HD du film pour l'apercu au survol (ZERO pub, ZERO YouTube)
async function chargerScenesFilm(film) {
  if (cacheScenes[film.id]) {
    return cacheScenes[film.id];
  }

  const scenes = [film.image];

  if (!tmdbActif()) {
    cacheScenes[film.id] = scenes;
    return scenes;
  }

  try {
    const url =
      TMDB_BASE +
      '/movie/' +
      film.id +
      '/images?api_key=' +
      encodeURIComponent(CONFIG.TMDB_API_KEY) +
      '&include_image_language=null';

    const reponse = await fetch(url);
    if (reponse.ok) {
      const donnees = await reponse.json();
      const photos = (donnees.backdrops || []).slice(0, 4);
      photos.forEach(function (p) {
        const lien = TMDB_BACKDROP + p.file_path;
        if (!scenes.includes(lien)) {
          scenes.push(lien);
        }
      });
    }
  } catch (erreur) {
    console.log('Impossible de charger les scenes supplementaires.');
  }

  cacheScenes[film.id] = scenes.slice(0, 4);
  return cacheScenes[film.id];
}

// 7. Bande-annonce YouTube officielle (uniquement au clic sur "Bande-annonce")
async function chercherBandeAnnonce(film) {
  if (film.youtubeId) return film.youtubeId;
  if (cacheVideos[film.id] !== undefined) return cacheVideos[film.id];
  if (!tmdbActif()) return '';

  const langues = ['fr-FR', 'en-US'];

  for (let i = 0; i < langues.length; i++) {
    try {
      const url =
        TMDB_BASE +
        '/movie/' +
        film.id +
        '/videos?api_key=' +
        encodeURIComponent(CONFIG.TMDB_API_KEY) +
        '&language=' +
        langues[i];

      const reponse = await fetch(url);
      if (reponse.ok) {
        const donnees = await reponse.json();
        const video =
          donnees.results.find(function (v) {
            return v.site === 'YouTube' && v.type === 'Trailer';
          }) ||
          donnees.results.find(function (v) {
            return v.site === 'YouTube' && v.type === 'Teaser';
          });

        if (video) {
          cacheVideos[film.id] = video.key;
          return video.key;
        }
      }
    } catch (erreur) {
      console.log('Erreur bande-annonce TMDB.');
    }
  }

  cacheVideos[film.id] = '';
  return '';
}

// 8. Details du film (duree reelle + genres) pour la modale
async function chargerDetailsFilm(idFilm) {
  const donnees = await appelerTMDB('/movie/' + idFilm);
  if (!donnees) return null;

  let dureeTexte = 'HD · VOSTFR';
  if (donnees.runtime) {
    const h = Math.floor(donnees.runtime / 60);
    const m = donnees.runtime % 60;
    dureeTexte = h + 'h ' + (m < 10 ? '0' + m : m);
  }

  return {
    duree: dureeTexte,
    genres: (donnees.genres || [])
      .slice(0, 3)
      .map(function (g) {
        return g.name;
      })
      .join(' · ')
  };
}

function formaterFilmTMDB(item, badge) {
  const imageCarte = item.backdrop_path
    ? TMDB_BACKDROP + item.backdrop_path
    : TMDB_BACKDROP + item.poster_path;

  const imageHero = item.backdrop_path
    ? TMDB_HERO + item.backdrop_path
    : imageCarte;

  const affiche = item.poster_path
    ? TMDB_POSTER + item.poster_path
    : imageCarte;

  const annee = item.release_date ? item.release_date.slice(0, 4) : '----';
  const note = item.vote_average ? item.vote_average.toFixed(1) : '7.5';
  const recommandation = Math.min(99, Math.round(Number(note) * 11));

  const genres = (item.genre_ids || [])
    .slice(0, 2)
    .map(function (id) {
      return NOMS_GENRES[id];
    })
    .filter(Boolean)
    .join(' · ');

  return {
    id: item.id,
    titre: item.title,
    realisateur: genres || 'Cinéma',
    annee: annee,
    duree: 'HD · VOSTFR',
    format: badge || 'HD',
    seance: badge === 'POPULAIRE' ? 'N°1 DES TENDANCES · TMDB' : 'SÉLECTION KINO',
    note: note,
    recommandation: recommandation,
    votes: item.vote_count || 0,
    image: imageCarte,
    imageHero: imageHero,
    affiche: affiche,
    youtubeId: '',
    synopsis: item.overview || 'Aucun synopsis disponible en français pour ce film.'
  };
}
