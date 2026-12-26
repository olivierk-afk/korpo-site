# Fabrique une vraie page par sujet à partir de source/site.txt.
# Usage, depuis le dossier du site : perl source/decouper.pl   (ne pas modifier les pages à la main)
use strict; use warnings; use utf8; local $/;
my $site = 'https://korposolutions.com/';
open my $f, '<:raw:utf8', 'source/site.txt' or die $!; my $h = <$f>; close $f;
my %p = (
  accueil => ['', 'Korpo Solutions : représentants, formation et CRM pour la construction', 'Des représentants sur la route qui rencontrent vos clients et concluent les ventes, une formation en vente et un CRM faits pour la construction et la rénovation.', 'olivier.jpg'],
  representants => ['representants.html', 'Représentant des ventes en construction, sans l’embaucher · Korpo Solutions', 'Un représentant appelle vos demandes, visite vos clients, prépare les soumissions et fait les relances, au nom de votre entreprise de construction ou de rénovation.', 'olivier.jpg'],
  formation => ['formation.html', 'Formation en vente pour entrepreneurs en construction · Korpo Solutions', 'Visite, prix, objections et relances : une formation en vente pour la construction. Calculez ce que vos soumissions perdues vous coûtent et débloquez une trousse gratuite.', 'trousse-visite.jpg'],
  crm => ['crm.html', 'CRM pour entrepreneurs en construction · Korpo Solutions', 'Clients, soumissions, équipes, heures, chantiers et factures au même endroit. Un CRM en français fait pour la construction, avec 14 jours d’essai gratuits.', 'crm-tableau.jpg'],
  resultats => ['resultats.html', 'Résultats de vente en construction et témoignages · Korpo Solutions', 'Plus de 25 M$ de ventes conclues en 5 ans, les ventes de 2026 mois par mois et les témoignages de nos clients.', 'olivier.jpg'],
  apropos => ['a-propos.html', 'À propos de Korpo Solutions et de son fondateur', 'Korpo Solutions s’occupe de la vente pour des entreprises de construction et de rénovation. Voyez qui est derrière l’équipe.', 'olivier.jpg'],
  contact => ['contact.html', 'Réserver un appel de 20 minutes · Korpo Solutions', 'Trouvez où vous perdez des ventes, en 20 minutes au téléphone. Sans frais et sans engagement.', 'olivier.jpg'],
);
my %sujet = map { $_ => 1 } qw(representants formation crm);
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
  $tete =~ s{(og:image" content=")[^"]*}{$1${site}img/$image};
  $tete =~ s{<a href="#$n">}{<a href="#$n" class="actif" aria-current="page">};
  $tete =~ s{</head>}{<script type="application/ld+json">{"\@context":"https://schema.org","\@type":"ProfessionalService","name":"Korpo Solutions","url":"$site","logo":"${site}img/logo.png","image":"${site}img/olivier.jpg","telephone":"+1-514-718-6809","founder":{"\@type":"Person","name":"Olivier Kropodra"},"areaServed":{"\@type":"AdministrativeArea","name":"Québec"},"description":"$p{accueil}[2]"}</script>\n</head>} if $n eq 'accueil';
  # La fenêtre des trousses et le bandeau d'appel seulement où ils servent
  $fin =~ s{<dialog.*?</dialog>\n}{}s unless $corps =~ /data-trousse=/;
  if ($n eq 'contact') { $fin =~ s{<aside class="appel".*?</aside>\n}{}s; $fin =~ s{<div class="barre-appel".*?</div>\n}{}s; }
  else {
    my $cle = $fin =~ /<aside.*?data-pour="$n".*?<\/aside>/s ? $n : 'general';
    $fin =~ s{(<aside.*?</aside>)}{ my $a = $1; $a =~ s{<span data-pour="$cle"(?: hidden)?>(.*?)</span>}{$1}; $a =~ s{<span data-pour=.*?</span>}{}g; $a }se;
  }
  my $page = $tete . $corps . $fin;
  my $lien = sub { my ($avantH, $cible, $reste) = @_;
    my $s = $reste =~ s/ data-sujet="([^"]*)"// ? $1 : ($sujet{$n} ? $n : ''); my $ancre = $reste =~ s/ data-ancre="([^"]*)"// ? "#$1" : '';
    my $u = $cible eq 'accueil' ? './' : $p{$cible}[0]; $u .= "?sujet=$s" if $cible eq 'contact' && $s;
    "<a${avantH} href=\"$u$ancre\"$reste>" };
  my $noms = join '|', keys %p;
  $page =~ s{<a((?: class="[^"]*")?) href="#($noms)"([^>]*)>}{$lien->($1, $2, $3)}ge;
  die "lien oublié dans $n" if $page =~ /href="#(?:$noms)"/;
  open my $o, '>:raw:utf8', $fichier || 'index.html' or die $!; print $o $page; close $o;
}
open my $o, '>:raw:utf8', 'sitemap.xml'; print $o qq{<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">} . join('', map { "<url><loc>$site$_</loc></url>" } '', (sort grep { $_ } map { $_->[0] } values %p), 'confidentialite.html') . "</urlset>\n"; close $o;
