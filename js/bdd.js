// Gestion de la base de donnees : Supabase (PostgreSQL cloud) + secours localStorage

function supabaseActif() {
  return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}

function getNomBase() {
  if (supabaseActif()) {
    return 'Supabase PostgreSQL (Connecté)';
  }
  return 'Base locale du navigateur (prête pour Supabase)';
}

function headersSupabase() {
  return {
    'Content-Type': 'application/json',
    apikey: CONFIG.SUPABASE_ANON_KEY,
    Authorization: 'Bearer ' + CONFIG.SUPABASE_ANON_KEY
  };
}

/* ===========================
   1. Ma Liste / Watchlist (table "watchlist" sur Supabase + localStorage)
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

async function synchroniserWatchlistDepuisSupabase() {
  if (!supabaseActif()) return lireWatchlist();

  try {
    const reponse = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/watchlist?select=*&order=created_at.desc', {
      headers: headersSupabase()
    });
    if (reponse.ok) {
      const lignes = await reponse.json();
      const films = lignes.map(function (l) {
        return {
          id: l.film_id,
          titre: l.titre,
          realisateur: l.genres || 'Cinéma',
          annee: l.annee || '----',
          note: l.note || '8.0',
          recommandation: 92,
          format: 'MA LISTE',
          duree: 'HD · VOSTFR',
          image: l.image,
          imageHero: l.image,
          affiche: l.image,
          synopsis: l.synopsis || ''
        };
      });
      localStorage.setItem('kino_watchlist_films', JSON.stringify(films));
      mettreAJourCompteurWatchlist();
      return films;
    }
  } catch (erreur) {
    console.log('Sync watchlist Supabase impossible, utilisation locale.');
  }
  return lireWatchlist();
}

function estDansWatchlist(idFilm) {
  const id = Number(idFilm);
  return lireWatchlist().some(function (f) {
    return Number(f.id) === id;
  });
}

async function basculerWatchlist(film) {
  const id = Number(film.id);
  let liste = lireWatchlist();
  const dejaPresent = estDansWatchlist(id);

  if (dejaPresent) {
    liste = liste.filter(function (f) {
      return Number(f.id) !== id;
    });
    if (supabaseActif()) {
      try {
        await fetch(CONFIG.SUPABASE_URL + '/rest/v1/watchlist?film_id=eq.' + id, {
          method: 'DELETE',
          headers: headersSupabase()
        });
      } catch (e) {}
    }
  } else {
    liste.unshift(film);
    if (supabaseActif()) {
      try {
        await fetch(CONFIG.SUPABASE_URL + '/rest/v1/watchlist', {
          method: 'POST',
          headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, headersSupabase()),
          body: JSON.stringify({
            film_id: id,
            titre: film.titre,
            genres: film.realisateur,
            annee: String(film.annee),
            note: String(film.note),
            image: film.image,
            synopsis: film.synopsis || ''
          })
        });
      } catch (e) {}
    }
  }

  localStorage.setItem('kino_watchlist_films', JSON.stringify(liste));
  mettreAJourCompteurWatchlist();
  return !dejaPresent;
}

function mettreAJourCompteurWatchlist() {
  const compteur = document.getElementById('compteur-watchlist');
  if (!compteur) return;
  const nb = lireWatchlist().length;
  compteur.textContent = nb < 10 ? '0' + nb : String(nb);
}

/* ===========================
   2. Votes (table "votes" sur Supabase + localStorage)
   =========================== */
async function lireVotes() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/votes?select=*', {
        headers: headersSupabase()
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
      console.log('Lecture votes Supabase impossible, bascule en local.');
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
  if (aDejaVote(id)) return false;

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
        headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, headersSupabase()),
        body: JSON.stringify({ film_id: id, total: nouveauTotal })
      });
    } catch (erreur) {}
  }

  return true;
}

/* ===========================
   3. Critiques des membres (table "critiques" sur Supabase + localStorage)
   =========================== */
async function lireCritiques() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(CONFIG.SUPABASE_URL + '/rest/v1/critiques?select=*&order=id.desc', {
        headers: headersSupabase()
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
        headers: headersSupabase(),
        body: JSON.stringify({
          film: objet.film,
          auteur: objet.auteur,
          note: objet.note,
          date: objet.date,
          texte: objet.texte
        })
      });
    } catch (erreur) {}
  }

  const liste = await lireCritiques();
  liste.unshift(objet);
  localStorage.setItem('kino_critiques', JSON.stringify(liste));
  return objet;
}
