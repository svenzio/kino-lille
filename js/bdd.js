// Gestion de la sauvegarde locale (localStorage) et optionnelle (Supabase)

function supabaseActif() {
  return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}

function getNomBase() {
  if (supabaseActif()) {
    return 'Supabase Cloud (PostgreSQL)';
  }
  return 'Sauvegarde locale (navigateur)';
}

/* ===========================
   1. Watchlist (tous les films TMDB)
   =========================== */
function lireWatchlist() {
  const texte = localStorage.getItem('kino_watchlist_films');
  if (!texte) {
    const depart = FILMS_PAR_DEFAUT.slice(0, 2);
    localStorage.setItem('kino_watchlist_films', JSON.stringify(depart));
    return depart;
  }
  try {
    return JSON.parse(texte);
  } catch (e) {
    return [];
  }
}

function estDansWatchlist(idFilm) {
  const id = Number(idFilm);
  const liste = lireWatchlist();
  return liste.some(function (f) {
    return Number(f.id) === id;
  });
}

function basculerWatchlist(film) {
  const id = Number(film.id);
  let liste = lireWatchlist();

  if (estDansWatchlist(id)) {
    liste = liste.filter(function (f) {
      return Number(f.id) !== id;
    });
  } else {
    liste.unshift(film);
  }

  localStorage.setItem('kino_watchlist_films', JSON.stringify(liste));
  mettreAJourCompteurWatchlist();
  return estDansWatchlist(id);
}

function mettreAJourCompteurWatchlist() {
  const compteur = document.getElementById('compteur-watchlist');
  if (!compteur) return;
  const nb = lireWatchlist().length;
  compteur.textContent = nb < 10 ? '0' + nb : String(nb);
}

/* ===========================
   2. Votes (Prochaine seance)
   =========================== */
async function lireVotes() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/votes?select=*', {
        headers: {
          apikey: CONFIG.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + CONFIG.SUPABASE_ANON_KEY
        }
      });
      if (reponse.ok) {
        const lignes = await reponse.json();
        const resultat = {};
        lignes.forEach(function (ligne) {
          resultat[ligne.film_id] = ligne.total;
        });
        return resultat;
      }
    } catch (erreur) {
      console.log('Lecture Supabase impossible, bascule en local.');
    }
  }

  const texte = localStorage.getItem('kino_votes');
  if (!texte) {
    const init = {};
    FILMS_PAR_DEFAUT.forEach(function (film) {
      init[film.id] = film.votes;
    });
    localStorage.setItem('kino_votes', JSON.stringify(init));
    return init;
  }
  return JSON.parse(texte);
}

function aDejaVote(idFilm) {
  const votesPerso = JSON.parse(localStorage.getItem('kino_mes_votes') || '[]');
  return votesPerso.includes(Number(idFilm));
}

async function voterPourFilm(idFilm) {
  const id = Number(idFilm);
  if (aDejaVote(id)) {
    return false;
  }

  const votes = await lireVotes();
  const nouveauTotal = (votes[id] || 0) + 1;
  votes[id] = nouveauTotal;

  localStorage.setItem('kino_votes', JSON.stringify(votes));
  const mesVotes = JSON.parse(localStorage.getItem('kino_mes_votes') || '[]');
  mesVotes.push(id);
  localStorage.setItem('kino_mes_votes', JSON.stringify(mesVotes));

  if (supabaseActif()) {
    try {
      await fetch(CONFIG.SUPABASE_URL + '/rest/v1/votes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: CONFIG.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + CONFIG.SUPABASE_ANON_KEY,
          Prefer: 'resolution=merge-duplicates'
        },
        body: JSON.stringify({ film_id: id, total: nouveauTotal })
      });
    } catch (erreur) {
      console.log('Enregistrement vote Supabase ignore.');
    }
  }

  return true;
}

/* ===========================
   3. Critiques des membres
   =========================== */
async function lireCritiques() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/critiques?select=*&order=id.desc', {
        headers: {
          apikey: CONFIG.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + CONFIG.SUPABASE_ANON_KEY
        }
      });
      if (reponse.ok) {
        return await reponse.json();
      }
    } catch (erreur) {
      console.log('Lecture critiques Supabase impossible, bascule en local.');
    }
  }

  const texte = localStorage.getItem('kino_critiques');
  if (!texte) {
    localStorage.setItem('kino_critiques', JSON.stringify(CRITIQUES_PAR_DEFAUT));
    return CRITIQUES_PAR_DEFAUT;
  }
  return JSON.parse(texte);
}

async function ajouterCritique(nouvelleCritique) {
  const aujourdHui = new Date().toLocaleDateString('fr-FR');
  const objet = {
    id: Date.now(),
    film: nouvelleCritique.film,
    auteur: nouvelleCritique.auteur,
    note: Number(nouvelleCritique.note),
    date: aujourdHui,
    texte: nouvelleCritique.texte
  };

  if (supabaseActif()) {
    try {
      await fetch(CONFIG.SUPABASE_URL + '/rest/v1/critiques', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: CONFIG.SUPABASE_ANON_KEY,
          Authorization: 'Bearer ' + CONFIG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          film: objet.film,
          auteur: objet.auteur,
          note: objet.note,
          date: objet.date,
          texte: objet.texte
        })
      });
    } catch (erreur) {
      console.log('Erreur ajout critique sur Supabase.');
    }
  }

  const liste = await lireCritiques();
  liste.unshift(objet);
  localStorage.setItem('kino_critiques', JSON.stringify(liste));
  return objet;
}
