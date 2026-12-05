// Gestion de la base de donnees : Supabase (si configure) ou localStorage

function supabaseActif() {
  return CONFIG.SUPABASE_URL !== '' && CONFIG.SUPABASE_ANON_KEY !== '';
}

function getNomBase() {
  if (supabaseActif()) {
    return 'Supabase Cloud (PostgreSQL)';
  }
  return 'Base locale du navigateur';
}

/* ===========================
   1. Watchlist (favoris)
   =========================== */
function lireWatchlist() {
  const texte = localStorage.getItem('kino_watchlist');
  if (!texte) {
    // On pre-remplit 2 films pour la demo
    const depart = [843, 655];
    localStorage.setItem('kino_watchlist', JSON.stringify(depart));
    return depart;
  }
  return JSON.parse(texte);
}

function estDansWatchlist(idFilm) {
  const liste = lireWatchlist();
  return liste.includes(Number(idFilm));
}

function basculerWatchlist(idFilm) {
  const id = Number(idFilm);
  let liste = lireWatchlist();

  if (liste.includes(id)) {
    liste = liste.filter(function (item) {
      return item !== id;
    });
  } else {
    liste.push(id);
  }

  localStorage.setItem('kino_watchlist', JSON.stringify(liste));
  mettreAJourCompteurWatchlist();
  return liste.includes(id);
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
  // Si Supabase est branche, on lit la table "votes"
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

  // Enregistrement local
  localStorage.setItem('kino_votes', JSON.stringify(votes));
  const mesVotes = JSON.parse(localStorage.getItem('kino_mes_votes') || '[]');
  mesVotes.push(id);
  localStorage.setItem('kino_mes_votes', JSON.stringify(mesVotes));

  // Enregistrement Supabase si configure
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
