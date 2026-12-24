// Page d'atterrissage des liens envoyés par e-mail (Supabase Auth) : confirmation d'inscription et nouveau mot de passe.
// Clé publique (« publishable ») : faite pour être visible, comme dans l'appli. Les droits sont tenus par la base (RLS).
const SB_URL = 'https://cqzguicyvkqkrdkmelxg.supabase.co';
const SB_KEY = 'sb_publishable_miW7azvBGUKau8S4fRKxJg_TQ56O2i9';

const en = !(navigator.language || 'fr').toLowerCase().startsWith('fr');
const T = en ? {
  title: 'Your Treep account',
  confirmed: 'Your address is confirmed! Go back to Treep and sign in. Brindille is waiting.',
  recovery: 'Choose your new password: 8 characters or more, with at least one letter and one digit.',
  pw: 'New password', pw2: 'Confirm it', save: 'Save my password',
  short: 'At least 8 characters, with at least one letter and one digit.', diff: 'The two passwords differ.',
  done: 'Password changed! You are signed out everywhere: go back to Treep and sign in with it.',
  confirm: 'One last step: confirm your address.', confirmBtn: 'Confirm my address',
  retry: 'It didn\'t go through. Check your connection and try again.',
  expired: 'This link has expired or was already used. If you were confirming your address, it may already be done: try signing in to Treep. Otherwise, ask for a new link in the app.',
  none: 'Nothing to do here. Open Treep on your phone.',
} : {
  title: 'Ton compte Treep',
  confirmed: 'Ton adresse est confirmée ! Retourne dans Treep et connecte-toi. Brindille t\'attend.',
  recovery: 'Choisis ton nouveau mot de passe : 8 caractères ou plus, avec au moins une lettre et un chiffre.',
  pw: 'Nouveau mot de passe', pw2: 'Confirme-le', save: 'Enregistrer mon mot de passe',
  short: 'Au moins 8 caractères, avec au moins une lettre et un chiffre.', diff: 'Les deux mots de passe sont différents.',
  done: 'Mot de passe changé ! Tu es déconnecté partout : retourne dans Treep et connecte-toi avec.',
  confirm: 'Dernière étape : confirme ton adresse.', confirmBtn: 'Confirmer mon adresse',
  retry: 'Ça n\'a pas marché. Vérifie ta connexion et réessaie.',
  expired: 'Ce lien a expiré ou a déjà servi. Si tu confirmais ton adresse, c\'est peut-être déjà fait : essaie de te connecter dans Treep. Sinon, redemande un lien dans l\'appli.',
  none: 'Rien à faire ici. Ouvre Treep sur ton téléphone.',
};

const $ = id => document.getElementById(id);
const say = (text, error) => { $('msg').textContent = text; $('msg').className = error ? 'error' : ''; };
document.documentElement.lang = en ? 'en' : 'fr';
document.title = 'Treep · ' + T.title;
$('title').textContent = T.title;
$('l-pw').textContent = T.pw; $('l-pw2').textContent = T.pw2; $('save').textContent = T.save;
$('confirm').textContent = T.confirmBtn;

// Les jetons arrivent dans le fragment (#…) : lus une fois, puis retirés de l'adresse (historique, captures d'écran).
const h = new URLSearchParams(location.hash.slice(1));
const q = new URLSearchParams(location.search);
history.replaceState(null, '', location.pathname);
const sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

if (h.get('error') || q.get('error')) say(T.expired, true);
else if (h.get('token_hash') && h.get('type') === 'email') {
  // Le jeton n'est consommé qu'au clic : un lien préchargé ou ouvert deux fois ne le grille pas.
  say(T.confirm);
  $('confirm').hidden = false;
  $('confirm').addEventListener('click', async () => {
    $('confirm').disabled = true;
    const { error } = await sb.auth.verifyOtp({ token_hash: h.get('token_hash'), type: 'email' });
    if (error && error.status !== 403) { $('confirm').disabled = false; return say(T.retry, true); } // réseau, serveur, trop d'essais
    $('confirm').hidden = true;
    if (error) say(T.expired, true); else say(T.confirmed);
  });
} else if (h.get('type') === 'recovery' && h.get('access_token')) {
  sb.auth.setSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token') || '' }).then(({ error }) => {
    if (error) return say(T.expired, true);
    say(T.recovery);
    $('form').hidden = false;
    $('pw').focus();
  });
} else if (h.get('type') === 'signup' || h.get('type') === 'email') say(T.confirmed);
else say(T.none);

$('form').addEventListener('submit', async e => {
  e.preventDefault();
  const pw = $('pw').value;
  if (pw.length < 8 || !/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return say(T.short, true); // même règle que Supabase
  if (pw !== $('pw2').value) return say(T.diff, true);
  $('save').disabled = true;
  const { error } = await sb.auth.updateUser({ password: pw });
  if (error) { $('save').disabled = false; return say(error.message, true); }
  await sb.auth.signOut({ scope: 'global' }); // les autres sessions (ancien mot de passe) sont coupées
  $('form').hidden = true;
  say(T.done);
});
