# GM (myChevrolet / OnStar)

Chevrolet Bolt, Equinox EV et autres véhicules GM : batterie, autonomie, recharge, portes et démarrage à distance, via le cloud GM.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **GM (myChevrolet / OnStar)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Jeton d'accès** : le jeton (bearer) de votre compte GM (myChevrolet / OnStar). L'intégration ne se connecte pas à GM à votre place, et le jeton expire : collez-en un nouveau quand le statut indique que la connexion est refusée.
- **Code PIN OnStar** : nécessaire pour verrouiller, déverrouiller et démarrer à distance. Laissez vide pour une lecture seule.
- **Intervalle de rafraîchissement** : fréquence de lecture de chaque véhicule (60 s minimum, 300 s par défaut).

Cliquez sur **Tester la connexion** : les véhicules de votre compte sont listés. Utilisez ensuite l'onglet **Découverte** pour les ajouter. L'intégration est uniquement cloud et fonctionne partout où GM OnStar est disponible.

## Utilisation

Chaque véhicule est un appareil : niveau de batterie, autonomie électrique, recharge, branchement, kilométrage, les quatre pressions de pneus, plus deux interrupteurs : **Portes verrouillées** et **Démarrage à distance (climatisation)**.

## Scènes et tableaux de bord

- **Déclencheurs** : _Recharge démarrée ou arrêtée_ (filtre par véhicule et changement) et _Batterie faible_ (émis une fois quand la batterie passe à 20 % ou moins).
- **Actions** : rafraîchir un véhicule, verrouiller, déverrouiller, démarrer à distance, annuler le démarrage, faire clignoter les feux. Chacune retourne `success` ; _rafraîchir_ retourne aussi `battery_level`.
- **Widget** _État du véhicule_ : batterie, autonomie et kilométrage, état de charge, de branchement et de verrouillage, avec les boutons Rafraîchir / Verrouiller / Déverrouiller. Choisissez le véhicule dans les réglages du widget (le premier par défaut).

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-gm-mychevrolet-onstar/issues).
