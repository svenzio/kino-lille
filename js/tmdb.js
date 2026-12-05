// Appels vers l'API gratuite TMDB (The Movie Database)

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG_CARTE = 'https://image.tmdb.org/t/p/w780';
const TMDB_IMG_HERO = 'https://image.tmdb.org/t/p/w1280';

// Cache simple en memoire pour eviter de redemander deux fois la meme bande-annonce
const cacheVideos = {};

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

// Fonction generique pour appeler une route TMDB en francais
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

// 1. Films tendances de la semaine (facon Netflix Top Tendances)
async function chargerTendancesTMDB() {
  const donnees = await appelerTMDB('/trending/movie/week');
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path);
    })
    .slice(0, 12)
    .map(function (f) {
      return formaterFilmTMDB(f, 'TENDANCE');
    });
}

// 2. Films actuellement au cinema / Nouveautes
async function chargerNouveautesTMDB() {
  const donnees = await appelerTMDB('/movie/now_playing', 'region=FR&page=1');
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path);
    })
    .slice(0, 12)
    .map(function (f) {
      return formaterFilmTMDB(f, 'NOUVEAUTÉ');
    });
}

// 3. Films les mieux notes de tous les temps
async function chargerClassiquesTMDB() {
  const donnees = await appelerTMDB('/movie/top_rated', 'page=1');
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path);
    })
    .slice(0, 12)
    .map(function (f) {
      return formaterFilmTMDB(f, 'CLASSIQUE');
    });
}

// 4. Decouvrir par genre (Action, Sci-Fi, Thriller, Drame, Animation, Comedie)
async function chargerParGenreTMDB(idGenre) {
  const donnees = await appelerTMDB(
    '/discover/movie',
    'with_genres=' + idGenre + '&sort_by=popularity.desc&vote_count.gte=200'
  );
  if (!donnees || !donnees.results) return FILMS_PAR_DEFAUT;

  const etiquette = (NOMS_GENRES[idGenre] || 'TMDB').toUpperCase();
  return donnees.results
    .filter(function (f) {
      return Boolean(f.backdrop_path);
    })
    .slice(0, 8)
    .map(function (f) {
      return formaterFilmTMDB(f, etiquette);
    });
}

// 5. Rechercher un film sur tout le catalogue mondial TMDB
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
      film.realisateur.toLowerCase().includes(minuscule) ||
      String(film.annee).includes(minuscule)
    );
  });
}

// 6. Recuperer la bande-annonce YouTube d'un film (FR puis EN si absente)
async function chercherBandeAnnonce(film) {
  if (film.youtubeId) {
    return film.youtubeId;
  }

  if (cacheVideos[film.id] !== undefined) {
    return cacheVideos[film.id];
  }

  if (!tmdbActif()) {
    return '';
  }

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

// 7. Recuperer la duree reelle d'un film pour la fenetre modale
async function chargerDetailsFilm(idFilm) {
  const donnees = await appelerTMDB('/movie/' + idFilm);
  if (!donnees) return null;
  return {
    duree: donnees.runtime ? donnees.runtime + ' MIN' : 'VOSTFR',
    genres: (donnees.genres || [])
      .slice(0, 2)
      .map(function (g) {
        return g.name;
      })
      .join(' · ')
  };
}

// Transforme un film JSON renvoye par TMDB au format utilise par nos cartes
function formaterFilmTMDB(item, badge) {
  const imageCarte = item.backdrop_path
    ? TMDB_IMG_CARTE + item.backdrop_path
    : TMDB_IMG_CARTE + item.poster_path;

  const imageHero = item.backdrop_path
    ? TMDB_IMG_HERO + item.backdrop_path
    : imageCarte;

  const annee = item.release_date ? item.release_date.slice(0, 4) : '----';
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
    realisateur: genres || 'Cinéma international',
    pays: (item.original_language || 'FR').toUpperCase(),
    annee: annee,
    duree: 'HD · VOSTFR',
    format: badge || 'TMDB',
    categorie: '35mm',
    seance: badge === 'TENDANCE' ? 'TENDANCE DE LA SEMAINE' : 'CATALOGUE TMDB',
    note: item.vote_average ? item.vote_average.toFixed(1) : '7.5',
    votes: item.vote_count || 0,
    image: imageCarte,
    imageHero: imageHero,
    youtubeId: '',
    debutExtrait: 18,
    synopsis: item.overview || 'Aucun synopsis disponible en français pour ce film.'
  };
}
