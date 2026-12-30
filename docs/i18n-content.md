# Contenus multilingues

Les quatre corpus JSON de la version française sont conservés sans modification. Les traductions pédagogiques (EN, MG, ES, PT) couvrent respectivement les 64 mots, 40 personnages, 69 versets et 98 questions du corpus fourni. Elles sont associées à la totalité de chaque fiche française, pas à l'identifiant de la base de données. Le serveur ne renvoie une traduction que si la fiche correspond à la source ; une modification par un administrateur reste en français jusqu'à traduction. Aucun reseed de la base n'est requis.

Les versets sont des traductions pédagogiques à partir du texte français du dépôt, pas une édition biblique officielle. Une relecture théologique et native, particulièrement en malgache, reste recommandée. Plusieurs questions ont été clarifiées dans les traductions pour rendre explicites les conventions (canon protestant, attribution traditionnelle) sans changer la réponse correcte.

Les endpoints de contenu acceptent `lang=fr|en|mg|es|pt`. Les valeurs internes Vrai/Faux restent inchangées pour les règles de score ; leur affichage est traduit par le client. Les utilisateurs français et les clients existants gardent la réponse API historique. Les clients localisés reçoivent `content_locale` pour identifier les fiches non traduites.

Test : `node api/tests/localized-content.test.cjs`.
