# 🚗 CarMatch — le Tinder des voitures

Une application web (HTML/CSS/JS pur, sans dépendance ni build) qui reprend
les codes de Tinder pour swiper une petite annonce de voiture à la fois :
glissez à droite pour l'ajouter à votre garage, à gauche pour passer, vers
le haut pour un coup de cœur.

## ✨ Fonctionnalités

- Pile de cartes avec swipe tactile/souris (drag fluide, rotation, snap-back)
- Boutons ✕ / ★ / ❤ en complément du swipe, et raccourcis clavier (← → ↑)
- Bouton "annuler" pour revenir sur le dernier choix
- "Mon garage" : liste des voitures likées, avec compteur
- Écran de fin avec récapitulatif et bouton "Recommencer"
- 25 fausses annonces de voitures (marque, modèle, année, prix, kilométrage,
  carburant, boîte, ville, description)
- Interface responsive, pensée mobile-first

## 🚀 Lancer le projet

Aucune installation nécessaire, c'est du HTML/CSS/JS statique. Servez le
dossier avec n'importe quel serveur statique, par exemple :

```sh
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000` dans votre navigateur.

## 📁 Structure

```
index.html      # structure de la page
css/style.css   # styles et animations
js/cars.js      # jeu de données factices (voitures)
js/app.js       # logique de l'application (swipe, garage, undo...)
```

## 🖼️ Données

Toutes les voitures et leurs photos sont fictives, générées pour la démo
(les photos proviennent d'Unsplash à titre d'illustration).
