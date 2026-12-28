# Fabrique une vraie page par sujet à partir de source/site.txt.
# Usage, depuis le dossier du site : perl source/decouper.pl   (ne pas modifier les pages à la main)
use strict; use warnings; use utf8; local $/;
my $site = 'https://korposolutions.com/';
open my $f, '<:raw:utf8', 'source/site.txt' or die $!; my $h = <$f>; close $f;
my %p = (
  accueil => ['', 'Korpo Solutions | Représentants des ventes en construction', 'Représentants des ventes, formation et CRM pour les entrepreneurs en construction au Québec. Plus de 25 M$ de ventes en 5 ans. Appel sans frais.', 'olivier.jpg'],
  representants => ['representants.html', 'Représentant des ventes en construction · Korpo Solutions', 'Un représentant appelle vos demandes, visite vos clients, prépare les soumissions et fait les relances, au nom de votre entreprise de construction.', 'olivier.jpg'],
  formation => ['formation.html', 'Formation en vente pour la construction · Korpo Solutions', 'Visite, prix, objections et relances : la formation en vente pour la construction. Calculez vos ventes perdues et débloquez une trousse gratuite.', 'trousse-visite.jpg'],
  'en-ligne' => ['formation-en-ligne.html', 'Formation en vente en ligne · Korpo Solutions', 'La formation en vente pour la construction, en segments vidéo : la visite, le prix, les objections et les relances. 495 $ plus taxes.', 'olivier.jpg'],
  crm => ['crm.html', 'CRM pour entrepreneurs en construction · Korpo Solutions', 'Clients, soumissions, équipes, heures, chantiers et factures au même endroit. Un CRM en français fait pour la construction, avec 14 jours d’essai gratuits.', 'crm-tableau.jpg'],
  prix => ['prix.html', 'Prix : représentant, formation et CRM · Korpo Solutions', 'Choisissez le service dont vous voulez voir le prix : représentant sur la route, formation en vente ou CRM pour la construction.', 'olivier.jpg'],
  'p-representant' => ['prix-representant.html', 'Prix d’un représentant des ventes · Korpo Solutions', 'À partir de 10 % des ventes et 595 $ de frais de gestion une seule fois, sans salaire à payer. Voyez ce qui est compris et la garantie de départ en 14 jours.', 'olivier.jpg'],
  'p-formation' => ['prix-formation.html', 'Prix de la formation en vente · Korpo Solutions', 'Formation en vente pour la construction : 995 $ un à un, 495 $ en ligne, 1 995 $ avec votre équipe, ou un programme sur mesure pour l’entreprise.', 'trousse-visite.jpg'],
  'p-crm' => ['prix-crm.html', 'Prix du CRM pour entrepreneurs en construction · Korpo Solutions', 'Le CRM Korpo coûte de 149 $ à 599 $ par mois selon le nombre d’utilisateurs, employés de chantier gratuits. Mensuel ou annuel. 14 jours gratuits, sans carte.', 'crm-tableau.jpg'],
  resultats => ['resultats.html', 'Résultats de vente et témoignages · Korpo Solutions', 'Plus de 25 M$ de ventes conclues en 5 ans, dont 6,2 M$ en 2026, et les témoignages de nos clients.', 'olivier.jpg'],
  apropos => ['a-propos.html', 'À propos de Korpo Solutions et de son fondateur', 'Korpo Solutions s’occupe de la vente pour des entreprises de construction et de rénovation. Voyez qui est derrière l’équipe.', 'olivier.jpg'],
  contact => ['contact.html', 'Réserver un appel de 20 minutes · Korpo Solutions', 'Trouvez où vous perdez des ventes, en 20 minutes au téléphone. Sans frais et sans engagement.', 'olivier.jpg'],
  'g-relances' => ['relancer-une-soumission.html', 'Relancer une soumission : quand et quoi écrire · Korpo Solutions', 'Un calendrier de relances sur 30 jours et trois messages à copier pour vos soumissions en construction.', 'trousse-suivi.jpg'],
  'g-cher' => ['client-trop-cher.html', '« C’est trop cher » : quoi répondre au client · Korpo Solutions', 'Quoi répondre à un client qui trouve votre soumission trop chère, et aux quatre autres objections fréquentes en construction.', 'trousse-visite.jpg'],
  'g-vendeur' => ['embaucher-un-vendeur.html', 'Embaucher un vendeur ou un représentant ? · Korpo Solutions', 'Coût, formation, encadrement et contrôle : comment choisir entre un vendeur employé et un représentant externe en construction.', 'olivier.jpg'],
);
my %sujet = (map({ $_ => $_ } qw(representants formation crm)), 'p-representant' => 'representants', 'p-formation' => 'formation', 'p-crm' => 'crm', 'en-ligne' => 'formation');
my ($avant, $milieu, $apres) = $h =~ m{^(.*?<main>\n)(.*?)(</main>.*)$}s or die 'main';
for my $n (sort keys %p) {
  my ($fichier, $titre, $desc, $image) = @{ $p{$n} };
  my ($corps) = $milieu =~ m{(<div class="page" id="$n">.*?\n</div>\n)}s or die $n;
  $corps =~ s/class="page"/class="page ouverte"/;
  my ($tete, $fin) = ($avant, $apres);
  $tete =~ s{<title>.*?</title>}{<title>$titre</title>};
  $tete =~ s{(<meta name="description" content=")[^"]*}{$1$desc};
  $tete =~ s{(og:title" content=")[^"]*}{$1$titre}; $tete =~ s{(og:description" content=")[^"]*}{$1$desc};
  $tete =~ s{(rel="canonical" href=")[^"]*}{$1$site$fichier}; $tete =~ s{(og:url" content=")[^"]*}{$1$site$fichier};
  $tete =~ s{(og:image" content=")[^"]*}{$1${site}img/partage.png};
  my $menu = $n =~ /^p-/ ? 'prix' : $n eq 'en-ligne' ? 'formation' : $n;
  $tete =~ s{<a href="#$menu">}{<a href="#$menu" class="actif"${\($menu eq $n ? ' aria-current="page"' : '')}>};
  # Ce que Google lit : l'entreprise, le service ou le guide, le fil d'Ariane et les questions déjà affichées sur la page
  my $j = sub { my $x = shift; $x =~ s/<[^>]+>//g; $x =~ s/&nbsp;/ /g; $x =~ s/&amp;/&/g; $x =~ s/([\\"])/\\$1/g; $x =~ s/\s+/ /g; $x };
  my $korpo = qq({"\@type":"ProfessionalService","\@id":"${site}#korpo","name":"Korpo Solutions","legalName":"Korpo Solutions inc.","url":"$site","sameAs":["https://www.facebook.com/profile.php?id=61597794105581","https://www.linkedin.com/company/korposolutions/"],"logo":"${site}img/logo.png","image":"${site}img/olivier.jpg","founder":{"\@type":"Person","name":"Olivier Kropodra"},"areaServed":{"\@type":"AdministrativeArea","name":"Québec"}) . ($n eq 'contact' ? ',"email":"info@korposolutions.com"' : '') . '}';
  my @g = ($korpo); push @g, qq({"\@type":"WebSite","name":"Korpo Solutions","alternateName":"Korpo","url":"$site"}) if $n eq 'accueil'; my $adresse = "$site$fichier"; (my $court = $titre) =~ s/ · Korpo Solutions$//;
  if ($n ne 'accueil') { my $parent = $n =~ /^([gp])-/ ? qq({"\@type":"ListItem","position":2,"name":") . ($1 eq 'g' ? qq(Formation","item":"${site}formation.html"},) : qq(Prix","item":"${site}prix.html"},)) : ''; push @g, qq({"\@type":"BreadcrumbList","itemListElement":[{"\@type":"ListItem","position":1,"name":"Accueil","item":"$site"},${parent}{"\@type":"ListItem","position":) . ($parent ? 3 : 2) . ',"name":"' . $j->($court) . qq(","item":"$adresse"}]}); }
  push @g, qq({"\@type":"Service","name":") . $j->($court) . '","description":"' . $j->($desc) . qq(","url":"$adresse","areaServed":"Québec","provider":{"\@id":"${site}#korpo"}}) if $n eq 'representants' || $n eq 'formation';
  push @g, qq({"\@type":"SoftwareApplication","name":"Korpo CRM","applicationCategory":"BusinessApplication","operatingSystem":"Web","description":") . $j->($desc) . qq(","url":"$adresse","offers":{"\@type":"AggregateOffer","priceCurrency":"CAD","lowPrice":"149","highPrice":"599","offerCount":"4"}}) if $n eq 'crm' || $n eq 'p-crm';
  push @g, qq({"\@type":"Article","headline":") . $j->($court) . '","description":"' . $j->($desc) . qq(","inLanguage":"fr-CA","datePublished":"2026-12-26","image":"${site}img/$image","mainEntityOfPage":"$adresse","isAccessibleForFree":false,"hasPart":{"\@type":"WebPageElement","isAccessibleForFree":false,"cssSelector":".suite"},"author":{"\@id":"${site}#korpo"},"publisher":{"\@id":"${site}#korpo"}}) if $n =~ /^g-/;
  if ($n eq 'representants' || $n eq 'crm') { my @q; while ($corps =~ m{<details><summary>(.*?)</summary>(.*?)</details>}gs) { push @q, '{"@type":"Question","name":"' . $j->($1) . '","acceptedAnswer":{"@type":"Answer","text":"' . $j->($2) . '"}}'; } push @g, '{"@type":"FAQPage","mainEntity":[' . join(',', @q) . ']}' if @q; }
  my $graphe = join ',', @g; $tete =~ s{</head>}{<script type="application/ld+json">{"\@context":"https://schema.org","\@graph":[$graphe]}</script>\n</head>};
  # La fenêtre des trousses et le bandeau d'appel seulement où ils servent
  $fin =~ s{<dialog.*?</dialog>\n}{}s unless $corps =~ /data-(?:trousse|suite)=/;
  # La formation en ligne se vend seule : pas de bandeau d’appel dans la page, seulement le bouton du menu
  if ($n eq 'contact' || $n eq 'en-ligne') { $fin =~ s{<aside class="appel".*?</aside>\n}{}s; $fin =~ s{<div class="barre-appel".*?</div>\n}{}s; }
  else {
    my $voulu = $sujet{$n} || $n; my $cle = $fin =~ /<aside.*?data-pour="$voulu".*?<\/aside>/s ? $voulu : 'general';
    $fin =~ s{(<aside.*?</aside>)}{ my $a = $1; $a =~ s{<span data-pour="$cle"(?: hidden)?>(.*?)</span>}{$1}; $a =~ s{<span data-pour=.*?</span>}{}g; $a }se;
  }
  # Demandé par la direction : aucun numéro de téléphone sur le site
  die "numéro sur $n" if "$tete$corps$fin" =~ /href="tel:/;
  $tete =~ s{(<link rel="stylesheet")}{<script src="intro.js?v=63"></script>\n$1} if $n eq 'accueil';
  my $page = $tete . $corps . $fin;
  my $lien = sub { my ($avantH, $cible, $reste) = @_;
    my $s = $reste =~ s/ data-sujet="([^"]*)"// ? $1 : ($sujet{$n} || ''); my $ancre = $reste =~ s/ data-ancre="([^"]*)"// ? "#$1" : '';
    my $u = $cible eq 'accueil' ? './' : $p{$cible}[0]; $u .= "?sujet=$s" if $cible eq 'contact' && $s;
    "<a${avantH} href=\"$u$ancre\"$reste>" };
  my $noms = join '|', map { quotemeta } keys %p;
  $page =~ s{<a((?: class="[^"]*")?) href="#($noms)"([^>]*)>}{$lien->($1, $2, $3)}ge;
  die "lien oublié dans $n" if $page =~ /href="#(?:$noms)"/;
  open my $o, '>:raw:utf8', $fichier || 'index.html' or die $!; print $o $page; close $o;
}
# Le même bas de page sur les deux pages écrites à la main
my ($pied) = $apres =~ m{(<footer>.*?</footer>)}s or die 'pied';
for my $f (['confidentialite.html', ''], ['404.html', '/']) {
  my ($nom, $racine) = @$f; (my $x = $pied) =~ s{href="#([\w-]+)"(?: data-ancre="(\w+)")?}{ 'href="' . ($1 eq 'accueil' ? ($racine || './') : $racine . $p{$1}[0]) . ($2 ? "#$2" : '') . '"' }ge;
  $x =~ s{(src|href)="(img/|confidentialite)}{$1="$racine$2}g;
  open my $i, '<:raw:utf8', $nom or die $nom; my $page = do { local $/; <$i> }; close $i;
  $page =~ s{<footer>.*?</footer>}{$x}s or die $nom;
  open my $s, '>:raw:utf8', $nom or die $nom; print $s $page; close $s;
}
open my $o, '>:raw:utf8', 'sitemap.xml'; print $o qq{<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">} . join('', map { "<url><loc>$site$_</loc><lastmod>2026-12-26</lastmod></url>" } '', (sort grep { $_ } map { $_->[0] } values %p), 'confidentialite.html') . "</urlset>\n"; close $o;
