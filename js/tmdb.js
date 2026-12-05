// Appels simples vers l'API gratuite TMDB (The Movie Database)

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMAGE = 'https://image.tmdb.org/t/p/w780';

function tmdbActif() {
  return CONFIG.TMDB_API_KEY !== '';
}

// Rechercher un film sur TMDB (ou dans le catalogue local si pas de cle API)
async function rechercherFilms(motCle) {
  const requete = motCle.trim();

  if (tmdbActif() && requete !== '') {
    try {
      const url =
        TMDB_BASE +
        '/search/movie?api_key=' +
        encodeURIComponent(CONFIG.TMDB_API_KEY) +
        '&language=fr-FR&query=' +
        encodeURIComponent(requete);

      const reponse = await fetch(url);
      if (reponse.ok) {
        const donnees = await reponse.json();
        return donnees.results.slice(0, 8).map(formaterFilmTMDB);
      }
    } catch (erreur) {
      console.log('API TMDB indisponible, utilisation du catalogue local.');
    }
  }

  // Filtrage simple dans le catalogue local
  const minuscule = requete.toLowerCase();
  return FILMS_PAR_DEFAUT.filter(function (film) {
    return (
      film.titre.toLowerCase().includes(minuscule) ||
      film.realisateur.toLowerCase().includes(minuscule) ||
      String(film.annee).includes(minuscule)
    );
  });
}

// Charger les films populaires du moment sur TMDB
async function chargerSelectionTMDB() {
  if (!tmdbActif()) {
    return FILMS_PAR_DEFAUT;
  }

  try {
    const url =
      TMDB_BASE +
      '/movie/top_rated?api_key=' +
      encodeURIComponent(CONFIG.TMDB_API_KEY) +
      '&language=fr-FR&page=1';

    const reponse = await fetch(url);
    if (reponse.ok) {
      const donnees = await reponse.json();
      const filmsApi = donnees.results.slice(0, 4).map(formaterFilmTMDB);
      return FILMS_PAR_DEFAUT.concat(filmsApi);
    }
  } catch (erreur) {
    console.log('Chargement TMDB impossible, affichage des films locaux.');
  }

  return FILMS_PAR_DEFAUT;
}

// Chercher la bande-annonce YouTube d'un film via TMDB
async function chercherBandeAnnonce(film) {
  if (film.youtubeId) {
    return film.youtubeId;
  }

  if (!tmdbActif()) {
    return '';
  }

  try {
    const url =
      TMDB_BASE +
      '/movie/' +
      film.id +
      '/videos?api_key=' +
      encodeURIComponent(CONFIG.TMDB_API_KEY) +
      '&language=fr-FR';

    const reponse = await fetch(url);
    if (reponse.ok) {
      const donnees = await reponse.json();
      const video = donnees.results.find(function (v) {
        return v.site === 'YouTube' && v.type === 'Trailer';
      });
      if (video) return video.key;
    }
  } catch (erreur) {
    console.log('Aucune bande-annonce trouvee via TMDB.');
  }

  return '';
}

// Transforme un objet TMDB au meme format que nos films locaux
function formaterFilmTMDB(item) {
  const image = item.backdrop_path
    ? TMDB_IMAGE + item.backdrop_path
    : 'images/in-the-mood.jpg';

  const annee = item.release_date ? item.release_date.slice(0, 4) : '----';

  return {
    id: item.id,
    titre: item.title,
    realisateur: 'Catalogue TMDB',
    pays: 'International',
    annee: annee,
    duree: 'VOSTFR',
    format: 'TMDB',
    categorie: '35mm',
    seance: 'ARCHIVES',
    note: item.vote_average ? item.vote_average.toFixed(1) : '7.5',
    votes: Math.floor((item.vote_count || 20) / 100),
    image: image,
    youtubeId: '',
    synopsis: item.overview || 'Aucun synopsis disponible en francais pour ce film.'
  };
}
