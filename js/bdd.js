function supabaseActif() {
  return Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
}

function getNomBase() {
  if (supabaseActif()) {
    return 'Supabase PostgreSQL (Connecté)';
  }
  return 'Base locale du navigateur';
}

function getBaseSupabaseUrl() {
  return CONFIG.SUPABASE_URL.replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '');
}

function headersSupabase(token) {
  const headers = {
    'Content-Type': 'application/json',
    apikey: CONFIG.SUPABASE_ANON_KEY
  };
  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }
  return headers;
}

function getUtilisateurConnecte() {
  const texte = localStorage.getItem('kino_session');
  if (!texte) return null;
  try {
    return JSON.parse(texte);
  } catch (e) {
    return null;
  }
}

function sauvegarderSession(utilisateur) {
  localStorage.setItem('kino_session', JSON.stringify(utilisateur));
}

function seDeconnecter() {
  localStorage.removeItem('kino_session');
  mettreAJourInterfaceCompte();
  mettreAJourCompteurWatchlist();
}

async function creerCompte(pseudo, email, motDePasse) {
  const emailPropre = email.trim().toLowerCase();
  const pseudoPropre = pseudo.trim();

  if (motDePasse.length < 6) {
    return { ok: false, message: 'Le mot de passe doit contenir au moins 6 caractères.' };
  }

  if (supabaseActif()) {
    try {
      const reponse = await fetch(getBaseSupabaseUrl() + '/auth/v1/signup', {
        method: 'POST',
        headers: headersSupabase(),
        body: JSON.stringify({
          email: emailPropre,
          password: motDePasse,
          data: { pseudo: pseudoPropre }
        })
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        return { ok: false, message: donnees.msg || donnees.error_description || 'Impossible de créer le compte.' };
      }
      const user = donnees.user || donnees;
      const session = {
        id: user.id || emailPropre,
        pseudo: pseudoPropre,
        email: emailPropre,
        token: donnees.access_token || ''
      };
      sauvegarderSession(session);
      await synchroniserWatchlistDepuisSupabase();
      return { ok: true, utilisateur: session };
    } catch (erreur) {
      return { ok: false, message: 'Erreur réseau lors de la création du compte.' };
    }
  }

  const comptes = JSON.parse(localStorage.getItem('kino_comptes') || '[]');
  const existe = comptes.some(function (c) {
    return c.email === emailPropre;
  });

  if (existe) {
    return { ok: false, message: 'Un compte existe déjà avec cette adresse e-mail.' };
  }

  const nouveau = {
    id: 'user_' + Date.now(),
    pseudo: pseudoPropre,
    email: emailPropre,
    motDePasse: motDePasse
  };
  comptes.push(nouveau);
  localStorage.setItem('kino_comptes', JSON.stringify(comptes));

  const session = { id: nouveau.id, pseudo: nouveau.pseudo, email: nouveau.email, token: '' };
  sauvegarderSession(session);
  return { ok: true, utilisateur: session };
}

async function seConnecter(email, motDePasse) {
  const emailPropre = email.trim().toLowerCase();

  if (supabaseActif()) {
    try {
      const reponse = await fetch(getBaseSupabaseUrl() + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: headersSupabase(),
        body: JSON.stringify({
          email: emailPropre,
          password: motDePasse
        })
      });
      const donnees = await reponse.json();
      if (!reponse.ok) {
        return { ok: false, message: 'Email ou mot de passe incorrect.' };
      }
      const meta = donnees.user && donnees.user.user_metadata ? donnees.user.user_metadata : {};
      const session = {
        id: donnees.user.id,
        pseudo: meta.pseudo || emailPropre.split('@')[0],
        email: emailPropre,
        token: donnees.access_token
      };
      sauvegarderSession(session);
      await synchroniserWatchlistDepuisSupabase();
      return { ok: true, utilisateur: session };
    } catch (erreur) {
      return { ok: false, message: 'Erreur réseau lors de la connexion.' };
    }
  }

  const comptes = JSON.parse(localStorage.getItem('kino_comptes') || '[]');
  const trouve = comptes.find(function (c) {
    return c.email === emailPropre && c.motDePasse === motDePasse;
  });

  if (!trouve) {
    return { ok: false, message: 'Email ou mot de passe incorrect.' };
  }

  const session = { id: trouve.id, pseudo: trouve.pseudo, email: trouve.email, token: '' };
  sauvegarderSession(session);
  return { ok: true, utilisateur: session };
}

function cleWatchlistLocale() {
  const user = getUtilisateurConnecte();
  if (!user) return null;
  return 'kino_watchlist_' + user.id;
}

function lireWatchlist() {
  const cle = cleWatchlistLocale();
  if (!cle) return [];
  const texte = localStorage.getItem(cle);
  if (!texte) return [];
  try {
    return JSON.parse(texte);
  } catch (e) {
    return [];
  }
}

async function synchroniserWatchlistDepuisSupabase() {
  const user = getUtilisateurConnecte();
  if (!user || !supabaseActif()) return lireWatchlist();

  try {
    const url =
      getBaseSupabaseUrl() +
      '/rest/v1/watchlist?user_id=eq.' +
      encodeURIComponent(user.id) +
      '&select=*&order=created_at.desc';

    const reponse = await fetch(url, {
      headers: headersSupabase(user.token)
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
      localStorage.setItem(cleWatchlistLocale(), JSON.stringify(films));
      mettreAJourCompteurWatchlist();
      return films;
    }
  } catch (erreur) {}
  return lireWatchlist();
}

function estDansWatchlist(idFilm) {
  const id = Number(idFilm);
  return lireWatchlist().some(function (f) {
    return Number(f.id) === id;
  });
}

async function basculerWatchlist(film) {
  const user = getUtilisateurConnecte();
  if (!user) {
    return { besoinConnexion: true };
  }

  const id = Number(film.id);
  let liste = lireWatchlist();
  const dejaPresent = estDansWatchlist(id);

  if (dejaPresent) {
    liste = liste.filter(function (f) {
      return Number(f.id) !== id;
    });
    if (supabaseActif()) {
      try {
        await fetch(
          getBaseSupabaseUrl() +
            '/rest/v1/watchlist?user_id=eq.' +
            encodeURIComponent(user.id) +
            '&film_id=eq.' +
            id,
          {
            method: 'DELETE',
            headers: headersSupabase(user.token)
          }
        );
      } catch (e) {}
    }
  } else {
    liste.unshift(film);
    if (supabaseActif()) {
      try {
        await fetch(getBaseSupabaseUrl() + '/rest/v1/watchlist', {
          method: 'POST',
          headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, headersSupabase(user.token)),
          body: JSON.stringify({
            user_id: user.id,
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

  localStorage.setItem(cleWatchlistLocale(), JSON.stringify(liste));
  mettreAJourCompteurWatchlist();
  return { ajoute: !dejaPresent };
}

function mettreAJourCompteurWatchlist() {
  const compteur = document.getElementById('compteur-watchlist');
  if (!compteur) return;
  const nb = lireWatchlist().length;
  compteur.textContent = nb < 10 ? '0' + nb : String(nb);
}

async function lireVotes() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(getBaseSupabaseUrl() + '/rest/v1/votes?select=*', {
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
    } catch (erreur) {}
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
  const user = getUtilisateurConnecte();
  if (!user) return false;
  const cle = 'kino_votes_' + user.id;
  const votesPerso = JSON.parse(localStorage.getItem(cle) || '[]');
  return votesPerso.includes(Number(idFilm));
}

async function voterPourFilm(idFilm) {
  const user = getUtilisateurConnecte();
  if (!user) {
    return { besoinConnexion: true };
  }

  const id = Number(idFilm);
  if (aDejaVote(id)) return { ok: false };

  const votes = await lireVotes();
  const nouveauTotal = (votes[id] || 0) + 1;
  votes[id] = nouveauTotal;

  localStorage.setItem('kino_votes', JSON.stringify(votes));
  const cle = 'kino_votes_' + user.id;
  const mesVotes = JSON.parse(localStorage.getItem(cle) || '[]');
  mesVotes.push(id);
  localStorage.setItem(cle, JSON.stringify(mesVotes));

  if (supabaseActif()) {
    try {
      await fetch(getBaseSupabaseUrl() + '/rest/v1/votes', {
        method: 'POST',
        headers: Object.assign({ Prefer: 'resolution=merge-duplicates' }, headersSupabase(user.token)),
        body: JSON.stringify({ film_id: id, total: nouveauTotal })
      });
    } catch (erreur) {}
  }

  return { ok: true };
}

async function lireCritiques() {
  if (supabaseActif()) {
    try {
      const reponse = await fetch(getBaseSupabaseUrl() + '/rest/v1/critiques?select=*&order=id.desc', {
        headers: headersSupabase()
      });
      if (reponse.ok) {
        return await reponse.json();
      }
    } catch (erreur) {}
  }

  const texte = localStorage.getItem('kino_critiques');
  if (!texte) {
    localStorage.setItem('kino_critiques', JSON.stringify(CRITIQUES_PAR_DEFAUT));
    return CRITIQUES_PAR_DEFAUT;
  }
  return JSON.parse(texte);
}

async function ajouterCritique(nouvelleCritique) {
  const user = getUtilisateurConnecte();
  if (!user) {
    return { besoinConnexion: true };
  }

  const aujourdHui = new Date().toLocaleDateString('fr-FR');
  const objet = {
    id: Date.now(),
    user_id: user.id,
    film: nouvelleCritique.film,
    auteur: user.pseudo,
    note: Number(nouvelleCritique.note),
    date: aujourdHui,
    texte: nouvelleCritique.texte
  };

  if (supabaseActif()) {
    try {
      await fetch(getBaseSupabaseUrl() + '/rest/v1/critiques', {
        method: 'POST',
        headers: headersSupabase(user.token),
        body: JSON.stringify({
          user_id: objet.user_id,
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
  return { ok: true, critique: objet };
}
