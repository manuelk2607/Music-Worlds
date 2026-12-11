# Music-Worlds — Fortschritt

## Worlds-Hub-Link in beiden Sprachen

Der Hub-Link öffnet die zur aktuellen Sprache passende Startseite. Er ist
am Desktop im Kopf und auf schmalen Bildschirmen im Fuß der Seite sichtbar.
Der Server rendert beide Zieladressen beim ersten Aufruf. Der Sprachschalter
aktualisiert sie ohne Neuladen. 65 Tests, Typprüfung, Lint, Audit und
Worker-Build bestanden. Chromium bei 1440 px und WebKit bei 320 px prüften
Sichtbarkeit, beide Sprachwechsel und die Darstellung ohne horizontalen
Überlauf mit simulierten API-Antworten.

`7ab87dc` läuft als Worker `6c14886c-23d5-4d2f-a2a5-0d5aafbb8d22`.
Der Produktionslauf bestand 474 isolierte Integrationsprüfungen, die
Worlds-Anmeldung mit Profilkontinuität sowie den Live-Smoke-Test. Ein
unabhängiger Abruf beider Startseiten bestätigte die passenden Hub-Ziele.
[GitHub Actions](https://github.com/manuelk2607/Music-Worlds/actions/runs/48753896511)

## Gesamtabnahme – alle acht Spiele produktiv

Abgeschlossen am 03.12.2026. Die acht Spielpakete wurden in der
vorgegebenen Reihenfolge geprüft, auf `main` veröffentlicht und einzeln
produktiv kontrolliert. Der letzte Worker enthält alle acht Modi. Neue
Titelquizräume und Quizbeiträge sind gesperrt. Der vorhandene historische
Bestand bleibt abrufbar, soweit die vorhandenen Berechtigungen es erlauben.

Gemeinsame Räume, Wiedereinstieg, Punkte, Profile und Bestenlisten sind
in den Paketen unten geprüft. Alle acht Spiele liefen im Browser in
isolierter QA. Der Live-Abgleich bestätigte die Modusdefinitionen,
die öffentlichen Seiten, den Worlds-Anmeldeweg und die zugehörigen
Browserdateien. Automatische Tests prüfen die Entfernung temporärer
Video-IDs bei Abschluss, Abbruch, Fristablauf und verwaisten Räumen.
Quelle, Zweck und Aufbewahrung der Daten stehen in `docs/RIGHTS.md`.
Alle vorgesehenen Arbeitspakete sind abgeschlossen.

## Sprachumschaltung – Abschlussprüfung

Stand 03.12.2026. Navigation, Anmeldung, Profil, Spieloberflächen,
Formulare, Meldungen und statische Seiten verwenden die zentralen
DE/EN-Kataloge. Beim ersten Besuch zählt die erste unterstützte
Browsersprache, sonst Deutsch. Die Auswahl liegt lokal und für
angemeldete Personen im Musikprofil. Die manuelle Auswahl hat Vorrang,
wenn die Profilantwort noch aussteht. Der Schalter speichert nur die
Sprache. Entwürfe, Spieleinstellungen und Katalogfilter bleiben beim
Wechsel erhalten. Eigene Text- und Musikdaten bleiben in ihrer Sprache.
Nur die beiden Sprachfassungen der Landingpage sind indexierbar.

Worlds-Anmeldung übernimmt den Sprachwunsch als OIDC-Hinweis
`ui_locales` mit `de` oder `en`. Zahlen, Datum und Uhrzeit verwenden
wie im Hub `de-DE` und `en-GB`. Die Sitzungscookies bleiben an den
jeweiligen Host gebunden. Die dauerhafte, projektübergreifende
Profilsynchronisierung kann an die geplante zentrale Präferenz
angeschlossen werden.

64 Unit-Tests, 474 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint, Audit,
Worker-Build und Worlds-Anmeldeintegration bestanden. Der Browsertest
bei 320 px mit Touch bestätigte Sprachpriorität und Fallback, Auswahl
vor der Profilantwort, lokale und profilspezifische Speicherung,
beide Formularfehlermeldungen,
unveränderte Beitragstexte sowie erhaltene Entwürfe, Filter und
Rundeinstellungen. Die Worlds-Prüfung bestätigte den Wechsel mit
derselben Sitzung und unveränderten übrigen Profildaten. Keine offenen
Übersetzungen in den geprüften Abläufen festgestellt.

Produktion: Sprachpaket `a33b494`, endgültiger Release `4f02ff9`, Worker
`4473bd70-2e52-41c9-9ad4-32fe2649534e`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/47006425299)
und unabhängiger Live-Smoke bestanden. Bestätigt sind der exakte
Release, DE/EN-Anmeldeweiterleitungen, Hostbindung der Sitzungscookies,
Sprachkennzeichnungen, Indexgrenzen, Katalog und Zugriffsschutz.

## Acht neue Musikspiele – Paket 8: Music Connections

Stand 02.12.2026. Solo oder mit bis zu zehn Personen. In der Variante
Gemeinsame Verbindung wählt jeder die belegte Gemeinsamkeit von vier
Einträgen. Die Gruppenvariante bietet 16 Begriffe für vier Vierergruppen.
Fünf Verbindungsrätsel und vier Gruppenbretter decken beide
Schwierigkeitsgrade ab. Kontrollfragen prüfen, ob eine vollständige
Gruppierung mehrdeutig oder unmöglich ist. Die Rätsel zeigen erst bei
der Auflösung ihre Erklärungen und Quellen.

Teilnehmende haben eigene Fehlversuche, Tipps und Zuordnungen. Neuladen
lädt eingereichte Versuche und bereits gelöste Gruppen erneut.
Die Auflösung startet, wenn alle fertig sind oder die Frist abläuft.
Die richtige Verbindung zählt vier Punkte, jede richtige Gruppe zwei
Punkte. Ein Fehlversuch oder Tipp kostet einen Punkt. Punkte werden
in Profil und Bestenliste übernommen. Migration 016 registriert den Modus.

63 Unit-Tests, 465 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint,
Audit und Worker-Build bestanden. Migration 016 lief in QA. Chromium
spielte mit Deutsch und Tastatur bei 1280 px sowie Englisch und Touch
bei 320 px beide Rätselvarianten vollständig durch, darunter das
Expertengruppenrätsel im Mehrspielerspiel. Geprüft sind Tipps, begrenzte
Fehlversuche, Quellen, Sprachwechsel mit erhaltener Auswahl, Reload,
Punkte und Profile.

Produktion: Release `00a0504`, Worker `bf672aea-2ba4-4e29-9eb2-885c7e35655f`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/47005154025)
mit 465 Datenbankprüfungen, Worlds-Anmeldung mit QA-Profil, Migration 016
und Live-Smoke bestanden. Der unabhängige Live-Smoke bestätigte den
ausgelieferten Commit und beide Sprachfassungen. Eine lesende Kontrolle
der produktiven Datenbank bestätigte alle acht Modusdefinitionen,
die historische Typdefinition und den erhaltenen Beitragsbestand.

## Acht neue Musikspiele – Paket 7: Music Jeopardy

Stand 02.12.2026. Solo oder in zwei Teams mit insgesamt bis zu zehn
Personen. Die Spielfelder haben drei Punktestufen. Die Spielleitung wählt
zwei, vier oder sechs Kategorien sowie 30 oder 60 Sekunden pro Frage oder
ein Spiel ohne Zeitlimit. Im Teamspiel wechseln die Züge. Jedes Mitglied
des Teams am Zug kann ein Feld wählen und die gemeinsame Antwort abgeben.
Richtige Antworten zählen 100, 200 oder 300 Punkte. Bei einer falschen
Antwort, Passen oder Zeitablauf gibt es null Punkte. Alle sehen die
Auflösung und dieselbe Ergebnistafel.

18 DE/EN-Fragen mit Einzelauswahl oder Freitext, jeweils mit Erklärung und
Primärquelle. Fragen und Quellen sind in `docs/RIGHTS.md` dokumentiert.
Das Quiz nutzt die bestehenden Räume, Anmeldung, Profilstatistiken und
Bestenliste. Migration 015 registriert den Spielmodus.

57 Unit-Tests, 422 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint, Audit
und Worker-Build bestanden. Der Browsertest spielte ein Team- und ein
Solobrett vollständig durch, mit Deutsch und Tastatur bei 1280 px sowie
Englisch und Touch bei 320 px. Geprüft sind Timeouts und Passen, atomare
Teamantworten, Nachladen eines Raums, Sprachwechsel mit Textentwurf,
Punkte, Quellen und Profilergebnisse.

Produktion: Release `bd7f490`, Worker `bc7623b9-00ff-4a7d-8c24-990de677e671`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46954541465)
mit 422 DB-Prüfungen, Worlds-Anmeldung mit QA-Profil, Migration 015 und
Live-Smoke bestanden. Der separat wiederholte Live-Check bestätigte
beide Sprachen, die Dateien dieses Releases und die Worlds-Anmeldung.

Nächstes Paket ist Music Connections mit beiden Rätselvarianten,
begrenzten Fehlversuchen und überprüften Gruppenzuordnungen.

## Acht neue Musikspiele – Paket 6: Genre Detective

Stand 02.12.2026. Solo und im privaten Raum für bis zu zehn Personen spielbar.
Acht redaktionell belegte Karten unterscheiden Künstler und einzelne Songs,
darunter STARSET, Smash Into Pieces und Sleep Token. Drei, fünf oder acht
Karten pro Spiel. Standard gibt 90 Sekunden und einen Hinweis. Expert gibt
60 Sekunden und zeigt mehr Auswahlmöglichkeiten. Die Auflösung erklärt
die Einordnung und nennt ihre Quellen. Die Genres lassen sich anhand
ihrer typischen Merkmale vergleichen.

Die Mehrfachauswahl vergibt 3, 2 oder 1 Punkt für Hauptgenres, Subgenres
und Einflüsse. Plausible Grenzfälle zählen neutral. Unpassende Genres
verringern die Punktzahl. Wer alles auswählt, erhält null Punkte.
Etwaige Hörlinks führen direkt zu YouTube und verfallen mit der Runde.
Teilnehmer können Links entfernen lassen und nach der Auflösung
Einordnungen zur Moderation melden. Nur Punkte und die hierfür benötigten
Moderationsdaten bleiben dauerhaft erhalten. Migration 014 registriert
den Spielmodus und erweitert die Moderation.

53 Unit-Tests, 358 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint, Audit
und Worker-Build bestanden.
Chromium prüfte Deutsch mit Tastatur bei 1280 px und Englisch mit Touch
bei 320 px. Ein Mehrspieler-Spiel mit allen acht Karten und ein Solospiel
bestätigten Teilpunkte, Reload, Sprachwechsel, Meldungen, Hörlink-Bereinigung
und persistente Profilpunkte.

Produktion: Release `84c86bd`, Worker `8a2bdb30-c5d8-4434-8560-cb99a22a67e0`.
Der [Release-Lauf](https://github.com/manuelk2607/Music-Worlds/actions/runs/46950880735)
prüfte die Worlds-Anmeldung mit einem bestehenden QA-Profil, spielte
Migration 014 ein und prüfte den veröffentlichten Worker. Die erneute
Live-Kontrolle bestätigte beide Sprachen, die Dateien dieses Releases und
die verpflichtende Worlds-Anmeldung. Die eingeschränkte Datenbankrolle
kann Genremeldungen lesen, anlegen und ihren Status ändern.

Nächstes Paket ist Music Jeopardy mit Solo- und Teamspiel, einem Brett mit
Kategorien und Punktestufen sowie belegten Text- und Auswahlfragen.

## Abschluss der Worlds-Umstellung

Am 02.12. ergab der lesende Produktionsabgleich eine Worlds-Zuordnung
und weder unverknüpfte Gastprofile noch aktive Gastsitzungen oder offene
Übernahmenachweise. Die neue Worker-Konfiguration sperrt den Gastmodus in
Produktion. Im Browser führt auch ein fehlgeschlagener Statusabruf weiter
zur Worlds-Anmeldung. Deutsch und Englisch beschreiben die aktive
Anmeldung und die Music-Worlds-Sitzung. Der isolierte Gastmodus bleibt für
automatisierte Spiel- und Übernahmetests verfügbar.

48 Unit-Tests, Typprüfung, Lint und Worker-Dry-Run bestanden. Der
[Veröffentlichungslauf](https://github.com/manuelk2607/Music-Worlds/actions/runs/46888919480)
prüfte mit einer gültigen alten Test-Gastsitzung, dass ausschließlich die
Worlds-Sitzung das Musikprofil öffnen kann. Die Live-Nachkontrolle zeigte
Worlds aktiv, Gastmodus aus, HTTP 403 für den früheren Sitzungsendpunkt
und HTTP 401 für anonyme Profildaten. `6afa2ae` läuft als Worker-Version
`5e34ad1c-aa11-4d1c-991e-064358ac60de`. Keine neue Datenbankmigration.

## Acht neue Musikspiele – Paket 5: Higher or Lower

Stand 02.12.2026. Solo und im privaten Raum für bis zu zehn Personen spielbar.
Je Runde steht der Wert des ersten Albums fest. Die Spieler schätzen den Wert
des zweiten Albums. Drei Kategorien wechseln sich ab: Originaldaten,
Debütalben und die Titelzahl regulärer Original-Vinylausgaben. Gleiche Werte
werden nie verglichen. Die Auflösung zeigt beide Werte und verlinkt beide
Quellen. Der Startbestand umfasst 34 Erscheinungsdaten, vier Debütdaten und
acht Titelzahlen. Ausgabe und Markt sind verbindlich, siehe `docs/RIGHTS.md`.

Die Spielleitung wählt drei, fünf oder acht Runden. Standard gibt 60 Sekunden,
Expert 30 Sekunden und kleinere Abstände zwischen den Werten. Zwei Punkte pro
richtiger Antwort und ein Bonuspunkt bei jeder dritten richtigen Antwort in
Folge. Reload und Sprachwechsel erhalten die abgegebene Antwort. Die gewohnte
Rundensteuerung, Statistik und Bestenliste verwenden dieselben Räume und
Profile. Music Timeline und Higher or Lower teilen Fristen, Serienwertung
und Ergebnisabschluss. Migration 013 ergänzt die Spieldefinition.

48 Unit-Tests, 279 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint, Audit
und Worker-Build bestanden. Chromium prüfte Deutsch mit Tastatur bei 1280 px
und Englisch mit Touch bei 320 px. Ein Zweipersonenspiel und ein Solospiel
bestätigten alle drei Fragearten, verdeckte Antworten, Reload, Sprache,
Datumsformat, zitierte Auflösungen und persistente Punkte.
Bestehendes Music Timeline nach der Umstellung erneut als Mehrspieler- und
Solospiel im Browser bestätigt.

Produktion: Release `0458c93`, Worker `f9f0e67c-9696-443c-b61b-d41293019df0`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46841279997)
mit 279 DB-Assertions, Worlds-Anmeldung und bestehendem Profil in QA,
Produktionsmigration 013 und Live-Smoke bestanden. Der unabhängig
wiederholte Produktionscheck bestätigte beide Sprachen, die exakten
Build-Dateien, die Worlds-Anmelderoute und den Zugriffsschutz.

Nächstes Paket ist Genre Detective mit belegten musikalischen Einordnungen,
Mehrfachauswahl und Teilpunkten.

## Acht neue Musikspiele – Paket 4: Music Timeline

Stand 02.12.2026. Solo und im privaten Raum für bis zu zehn Personen spielbar.
Alle erhalten dieselben zufällig gezogenen Alben und beginnen mit demselben
Startalbum. Jede Person baut eine eigene Zeitachse. Richtige Platzierungen
erweitern sie und zählen zwei Punkte. Jede dritte richtige Antwort in Folge
bringt einen Bonuspunkt. Falsche oder verpasste Antworten beenden die Serie.
Bei gleichem Erscheinungstag zählt jede chronologisch gültige Position.

Die Spielleitung wählt den Zeitraum, drei oder fünf Runden und 60 oder 30
Sekunden pro Album. Die Auflösung zeigt die Originalausgabe im genannten
Markt und ihre Quelle. 34 geprüfte Alben aus offiziellen Diskografien und
Veröffentlichungsarchiven sind verfügbar. Die Quellenprüfung und das
Ergänzen weiterer Alben sind in `docs/RIGHTS.md` dokumentiert. Die
Ablage verwendet dieselben Profile, Räume, Ergebnisse und Bestenlisten.
Migration 012 ergänzt die Spieldefinition.

44 Unit-Tests, 224 isolierte PostgreSQL-Prüfungen, Typprüfung, Lint, Audit
und Worker-Build bestanden. Chromium prüfte Deutsch mit Tastatur bei
1280 px und Englisch mit Touch bei 320 px. Ein Zweipersonenspiel und ein
Solospiel bestätigten Zeitachsen, Reload, Sprachwechsel mit gespeichertem
Spielzustand, lokale Datumsdarstellung, Quellen, Serienbonus und Profilpunkte.
Die Spielräume wurden in QA getestet.

Produktion: Release `2a9abe3`, Worker `917ecd09-7318-49a2-887d-db77a960dbcb`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46839215348)
mit 224 DB-Assertions, Worlds-Anmeldung und bestehendem Profil in QA,
Produktionsmigration 012 und Live-Smoke bestanden. Der unabhängig
wiederholte Produktionscheck bestätigte beide Sprachen, die exakten
Build-Dateien, die Worlds-Anmelderoute und den Zugriffsschutz.

Nächstes Paket ist Higher or Lower mit belegten, vergleichbaren Fakten.

## Acht neue Musikspiele – Paket 3: Playlist Challenge

Stand 02.12.2026. Spielbar in privaten Räumen für zwei bis zehn Personen.
Die Spielleitung wählt eines von fünf Themen oder gibt ein eigenes Thema an.
Pro Person ist ein bestätigter offizieller YouTube-Link möglich. Die Vorschläge
erscheinen erst in der Abstimmung in zufälliger Reihenfolge und tragen bis
zur Auflösung keine Einreichernamen.

Favoritenstimmen zählen einen Punkt. Ein Ranking bewertet bis zu drei fremde
Songs mit 3, 2 und 1 Punkt. Der Server sperrt Eigenstimmen, Mehrfachstimmen
und doppelte Picks. Eine Enthaltung ist möglich. Bei positivem Gleichstand
gewinnen alle Erstplatzierten. Reload erhält Stimmzettel und Mitgliedschaft.
Bei explizitem Austritt während der Abstimmung bleibt die Kandidatenliste
stabil und der Stimmzettel der austretenden Person wird entfernt.
Die gemeinsame Auflösung zeigt Songtitel, Einreicher und Punkte. Das Profil
und die Bestenliste verwenden die bestehenden Ergebnisdaten. Migration 011
ergänzt die Spieldefinition.

Links öffnen direkt bei YouTube. Meldungen blenden den betroffenen Link für
Meldende aus und informieren die Spielleitung. Abschluss, Abbruch, Frist
und Bereinigung verwaister Räume entfernen URLs und Video-IDs. Maßgebliche
Quellen und Aufbewahrung sind in `docs/RIGHTS.md` dokumentiert.

39 Unit-Tests, 166 isolierte Datenbankprüfungen, Typprüfung, Lint, Audit
und Worker-Build bestanden. Chromium prüfte Deutsch auf Desktop und Englisch
bei 320 px mit Touch und drei unabhängigen Sitzungen. Beide Abstimmungs-
varianten, Thema und Einreichung, Eingabefehler, privater Stimmzettel nach
Reload, Sprachwechsel mit offenem Formular, Linkmeldung, Gleichstand und
Profilanzeige bestanden. [Erster Produktionslauf](https://github.com/manuelk2607/Music-Worlds/actions/runs/46725611314)
mit Datenbankprüfung, Worlds-Anmeldung und Migration 011 bestanden.
Die automatische Rückkehr auf `2ffbe22` griff, weil beim Smoke einzelne
lokalisierte Seiten noch vom vorherigen Release kamen. Der erneute
Smoke wartet pro Seite auf den erwarteten Worker und überprüft die
bereitgestellten JavaScript- und CSS-Dateien gegen den Build. Eine Simulation
mit alten Antworten auf allen zehn öffentlichen Pfaden bestätigte die
Wiederholungslogik. Drei neue Integrationsprüfungen bestätigen die
Release-Kennung an HTML, Sitemap und robots.txt (169 Assertions insgesamt).
Die Development-Abhängigkeiten `minimatch` und `ws` erhielten ihre
Sicherheitsupdates. Das anschließende Audit meldete keine Befunde.
Produktion: Anwendung `5a87905`, Release `bf5658e`, Worker
`2c13e984-2b66-48b7-a21f-aebb64f6b97b`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46774543665)
mit Worlds-Anmeldung in QA sowie extern wiederholtem Produktions-Smoke
bestanden. Beide Sprachen, Release-Kennungen, Browserdateien, Anmeldung,
Katalog und Zugriffsschutz live bestätigt. Ganze Spiele liefen in QA.

Nächstes Paket ist Music Timeline. Zuerst veröffentlichungsgenaue, belegte
Albumdaten und eine Platzierungsregel für gleiche Tage festlegen.

## Acht neue Musikspiele – Paket 2: Blind Ranking

Stand 01.12.2026. Solo und im Mehrspielerraum spielbar mit drei bis acht
Songs, standardmäßig fünf. Der Server liefert jeweils einen neuen Song,
sperrt einmal belegte Plätze und hält die Entscheidungen anderer Spieler
bis zum Ergebnis privat. Die Auflösung zeigt pro Spieler eine Rangliste
und pro Song die Unterschiede. Worlds-Profile speichern abgeschlossene
Ranking-Spiele, ohne subjektive Platzierungen als Wettkampfpunkte zu zählen.

Zur Wahl stehen der geprüfte Musikkatalog mit optionaler YouTube-Suche
oder eigene bestätigte YouTube-Links mit direkter Wiedergabe auf YouTube.
Meldungen und Bereinigung verwenden dieselben Regeln wie Song Battle.
Migration 010 ergänzt die Spieldefinition.

35 Unit-Tests, Typprüfung, Lint, Worker-Build und 125 isolierte Datenbankprüfungen
bestanden. Das Chromium-Spiel mit zwei unabhängigen Sitzungen (DE Desktop
und EN Touch bei 320 px) verifizierte verdeckte und nach Reload gesperrte
Ränge sowie die gemeinsame Auflösung. Der mobile EN-Solotest prüfte zusätzlich
drei eigene Links, Melden und Bereinigung. Der erste Produktionslauf stoppte
beim Audit vor dem Upload. Die indirekte ESLint-Abhängigkeit `cross-spawn`
wurde gezielt auf 7.1.2 aktualisiert, danach meldete das Audit keine Befunde.

Produktion: Anwendung `7561a5c`, Release `2ffbe22`, Worker
`ee1a8fb6-6911-4fc3-936d-8598069e30bd`.
[Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46603977047)
mit Migration 010, Worlds-Anmeldung in QA und produktivem Smoke bestanden.
Der produktive Gesundheitscheck bestätigt den Release und aktives Worlds-SSO.

Nächstes Paket ist Playlist Challenge mit Themenwahl, verdeckten Einreichungen,
Favoritenwahl und Ranking.

## Acht neue Musikspiele – Paket 1: Song Battle

Stand 29.11.2026. Ausgangspunkt `9074095` mit produktivem Worlds-Login.
Song Battle ersetzt das Titelquiz in der öffentlichen Auswahl und erfasst
neue Katalogbeiträge als belegte Musikmetadaten. Alte Beiträge bleiben
einsehbar und rückziehbar, gestartete Alträume können abgeschlossen werden.
Migration 009 ergänzt den Ergebnis-Modus additiv. Historische Punkte,
Profile und Bestenlisten bleiben erhalten.

- Spielbar als Duell oder Turnier mit drei bis acht Songs. Einreichungsfenster,
  anonyme Einzelstimmen, serverseitiger Spielplan, Stimmzählung, Los bei
  Gleichstand vor dem Finale, geteilter Finalsieg und persönliche Punkte.
- Bestehende private Räume, Einladungen, Versionskontrolle und Worlds-Anmeldung
  wiederverwendet. Erneute Verbindung erhält Mitgliedschaft und Stimme.
- Ausschließlich externe YouTube-Links mit Upload-Bestätigung. Meldungen
  blenden Links für Meldende aus und informieren die Spielleitung.
  Abschluss, Abbruch und Ablauf entfernen die Links. Ergebnisse enthalten
  Songnummern, Stimmzahlen und Punkte. Details in `docs/RIGHTS.md`.
- Lokal und in CI bestanden: 32 Unit-Tests, 102 Assertions auf isoliertem PostgreSQL,
  Typprüfung, Lint und Worker-Build. Chromium mit zwei unabhängigen Sitzungen
  (DE Desktop, EN Touch bei 320 px) spielte ein vollständiges Turnier
  einschließlich Reload, verdeckter Stimmen, externer Links, Linkbereinigung
  und Wechsel auf DE nach Abschluss.
  Zwei Solo-Durchläufe bestanden zusätzlich, einer davon mit einem über
  signierte OIDC-Testnachweise angemeldeten Worlds-Profil. Die bisherige
  Gastübernahme und die vorhandenen Gastpunkte bestanden ihre Regressionstests.
- Produktion: Anwendung `c1f8438`, kombinierter Release `744ecdc`, Worker
  `9ed3a364-f3e5-4765-ab5b-67232725c9ed`. [Release-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/46309456594)
  und erneuter produktiver Smoke bestanden. Live bestätigt sind beide
  Sprachvarianten, aktiver Worlds-Login, der Rückweg bei unterbrochener
  Anmeldung und der Katalog. Der erste Upload `c1f8438` war kurz aktiv,
  bevor der kombinierte Release die bereits zuvor veröffentlichte
  Anmeldehilfe `71bf289` wieder mit ausgeliefert hat. Vollständige Spiele
  liefen gegen die isolierte QA-Datenbank.
- Nächstes Paket: Blind Ranking. Im Serverzustand zuerst die verdeckte
  Songfolge und gesperrte, pro Spieler eindeutige Rangpositionen abbilden.
  Danach Solo- und Mehrspieler-Einstieg, Wiederverbindung und den Vergleich
  der persönlichen Ranglisten prüfen.

## Wiederanlauf nach unterbrochener Worlds-Anmeldung

Anmeldedienst-Anfragen nutzen die geprüfte Zeitbegrenzung des Hub-Clients.
Bei vorübergehender Nichterreichbarkeit oder fehlender Anmeldetransaktion
führt der Browserhinweis in DE/EN zum Music-Worlds-Profil. Die Fehlerseite
ist privat und enthält keine Rücksprungparameter. 27 Tests, Typprüfung,
Lint und Build bestanden. Chromium bei 1440 px und WebKit bei 320 px
prüften den simulierten Ausfall, das Layout und den Rückweg per Tastatur.
Die Veröffentlichung nutzt den bestehenden Music-Worlds-Workflow.

## Zentrale Anmeldung als Produktionsstandard – 25.11.2026

Die Produktionskonfiguration enthält die bereits verwendeten Worlds-OIDC-
Angaben. Wrangler behält die vorhandenen, separat verwalteten Einstellungen.
Jeder GitHub-Produktionslauf prüft die Zuordnung auf der vorhandenen QA-
Datenbank und anschließend die zentrale Anmeldung und Abmeldung live.
`npm run dev` verwendet die vorhandene lokale QA-Konfiguration.
26 Tests, Typprüfung, Lint und Worker-Trockenlauf mit aktivem Worlds-Login
bestanden. Der produktive Gesundheitscheck bestätigt `ea6461c` mit aktiver
Worlds-Anmeldung.
[GitHub-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/45525444571)
bestätigt Anmeldung und Profilzuordnung auf der vorhandenen QA-Datenbank.
`main` enthält den bereits produktiven Anwendungscode und die geprüfte
Release-Konfiguration. Der Prüfungslauf hat den Worker nicht neu hochgeladen.

## Worlds-Anmeldung setzt den Einstieg fort – 24.11.2026

Nach bestätigter Worlds-Anmeldung kehrt Music-Worlds in demselben Tab zum
Spielbereich, zum Beitragsformular, zum eingeladenen Raum oder zur
Moderationsanmeldung zurück. Falls erst ein Profil erstellt oder übernommen
werden muss, folgt der Rücksprung danach. Der Tab verwirft das Ziel nach
einmaliger Nutzung oder nach 15 Minuten. Ein Raumcode bleibt im Tab.
Der registrierte Rücksprung zum Profil und die Berechtigungsprüfungen für
Räume, Beiträge und Moderation greifen wie bisher.

26 Tests, Typprüfung, Lint und Worker-Build bestanden. Chromium DE am Desktop
prüfte die Rückkehr zum Beitragsformular nach einer Profilerstellung. WebKit
EN bei 320 px prüfte einen privaten Raumeinladungslink mit bestehendem Profil.
Beide nutzten simulierte Auth-Antworten und prüften die einmalige Rückkehr.

Der erste Upload `4d0cc566` wurde auf `7c0341bc` zurückgenommen. Die
[Produktionsprüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/45443607435)
sah unmittelbar nach dem Upload noch den vorherigen Commit. Die Live-Prüfung
wartet jetzt begrenzt auf den exakten neuen Commit, bevor sie Katalog,
Anmeldung, geschützte Endpunkte und Abmeldung prüft.

`ea6461c` ist als Worker `8f0a8b01-e149-4e14-9a9c-502341d0e8a6` live.
[GitHub](https://github.com/manuelk2607/Music-Worlds/actions/runs/45444361302)
bestand mit der vorhandenen QA-Datenbank und den Produktionsprüfungen.
Der direkte Live-Abruf bestätigte den neuen Commit und das Browser-Skript.
Rücknahmeversion `7c0341bc`. Eine persönliche Produktionsanmeldung für
diesen Rücksprung wurde nicht ausgeführt.

## Verbleibendes Gastprofil geprüft – 24.11.2026

Der Produktionsabgleich zählt zwei Profile. Eines ist über Worlds verknüpft.
Zum zweiten gehören acht Beiträge und keine Spielergebnisse. Für dieses
Profil gibt es keine gespeicherte Gastsitzung, keine frühere zentrale
Zuordnung, keine archivierte Quellautor-Referenz und keinen gültigen
Übernahmenachweis. Die vorhandene Selbstübernahme wäre selbst bei
allgemeiner Freischaltung für dieses Profil nicht nutzbar. Profil und
Beiträge wurden unverändert belassen. Für eine Übernahme ist ein
unabhängiger, überprüfbarer Eigentumsnachweis erforderlich.

## Automatischer Migrationsversand korrigiert – 24.11.2026

Das gemeinsame Auth-Paket 0.1.7 verwendet Cloudflares unterstützten
Weiterleitungsmodus und weist 3xx-Antworten ab. Die Warteschlange behält
ihren Eintrag bei einem Fehler. 24 Tests, Typprüfung, Lint und Worker-Build
bestanden. Die Veröffentlichung verwendet den vorhandenen Worker-Schlüssel
und denselben Zeitplan.
`f798f88` läuft als Worker `7c0341bc-0e38-4570-94ef-73b3cfad5039`.
[GitHub und Produktionsprüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/45389185697)
bestanden mit Worlds-Anmeldung, Logout, Katalog und 03:17-UTC-Zeitplan.
Die Schema-Prüfung musste keine Migration anwenden. Rücknahmeversion
`8e97e0e5`. Ein automatischer Lauf mit neuem Nachweis steht aus.

## Zentraler Migrationsnachweis produktiv – 23.11.2026

Der produktive Nur-Lese-Abgleich bestätigt genau eine bestehende
Zuordnung. Migration 008 kennzeichnet eine Gastprofilübernahme direkt
bei der bestätigten Zuordnung und erfasst ihren Widerruf. Für die
bereits bestätigte Übernahme kann nur das exakt freigegebene Paar aus
dem bestehenden Worker-Secret nachgetragen werden. Ein im selben
Schritt neu angelegtes Worlds-Profil fällt auch dann aus dem Nachtrag,
wenn es als Ziel angegeben wird. Ein wiederholter Nachtrag erzeugt
keinen weiteren Nachweis.

Der signierte Sender greift über die eingeschränkte Music-Worlds-Rolle
und eng begrenzte Datenbankfunktionen auf offene Nachweise zu. Nur der
exakte Produktions-Worker mit eigener Signatur darf zum fest
konfigurierten Hub-Endpunkt senden. Der Versand nutzt den bisherigen
täglichen Cron. Das neue Worker-Secret aktiviert ihn. Die Hub-Datenbank
benötigt keine weitere Migration.

24 Unit-Tests, Typprüfung, Lint, Sicherheitscheck und Worker-Build
bestanden. Lokale PostgreSQL-Prüfung mit der eingeschränkten Rolle:
eindeutiger Nachtrag, Ausschluss von Neuprofilen, Quittierung und
Widerruf nach Löschung. [GitHub QA](https://github.com/manuelk2607/Music-Worlds/actions/runs/45267464276)
bestand einschließlich des bestätigten Gastprofil-Ablaufs.
Produktives Paar stimmt mit der bereits bestätigten Slop-Identität überein.
Neon-Sicherung `br-mute-dust-b9q9wt0a`, LSN `0/212BF68`, ohne Compute
und bereit. Migration 008 ist produktiv. Prüfsumme und eingeschränkte
Funktionen bestätigt. Der direkte Lesezugriff auf das Audit und das
Ändern von Zuordnungen bleiben für die Laufzeitrolle gesperrt.

`8069540` ist als Worker `8e97e0e5-e8ec-413a-b28f-9df8e8852bc4` live.
[GitHub-Release](https://github.com/manuelk2607/Music-Worlds/actions/runs/45268081000)
bestand mit QA und produktivem Smoke-Test für Anmeldung, Abmeldung und
Zugriffsschutz. Vorherige Worker-Version `5af39fb2`. Der signierte
Einzellauf bestätigte Revision 1 ohne Konflikt. Die Prüfsummen von zwei
Profilen, 16 Beiträgen, null Spielresultaten und der einen Zuordnung
stimmen überein. Der automatische Versand ist eingerichtet. Eine
automatische Zustellung und die persönliche Kontoansicht sind für
Music-Worlds noch nicht beobachtet.

## Neuanlage nur über Worlds produktiv – 17.11.2026

Im Worlds-Modus konnte ein direkter Aufruf der alten Gast-API weiterhin
ein zweites Profil anlegen. Die API verlangt bei einer Neuanlage jetzt
die Worlds-Anmeldung. Eine bereits gültige Gastsitzung gibt weiterhin
ihre bestehende Profil-ID zurück. Der Rückfallmodus kann wie bisher
Gastprofile anlegen. Es ist keine Datenbankmigration nötig.
23 Tests, Typprüfung, Lint und Worker-Build bestanden. Die zusätzliche
Integration prüft die Ablehnung ohne Cookie und mit ungültigem Cookie,
die Wiederverwendung eines vorhandenen Profils und die bestätigte
Übernahme.

Der neue Auditbefund für `picomatch` kam aus der TypeScript-Lint-Kette.
ESLint nutzt jetzt Babel ausschließlich zum Parsen von TypeScript. Dieselben
Regeln und Dateien bleiben aktiv; der Worker hat keine neue Abhängigkeit.
23 Tests, Typprüfung, Lint, sechs gezielte Syntax-/Regelproben, Audit
(0 Befunde) und Worker-Trockenlauf bestanden. Die Freigabeprüfung läuft
erfolgreich gegen dieselbe vorhandene Testdatenbank: 87 Integrationsprüfungen
und der separate Test für Worlds-Anmeldung und Profilübernahme.
[GitHub-Prüfung](https://github.com/manuelk2607/Music-Worlds/actions/runs/44170143756)
Der Release erhält die bestehenden Worker-Einstellungen. Der Live-Test
prüft auch die Sperre für neue Gastprofile und den Empfänger für globale
Abmeldung. Bei einem fehlgeschlagenen Live-Test stellt der Workflow nur
dann den vorherigen Worker wieder her, wenn sein Upload weiterhin aktiv ist.

`76eb5da` läuft als Worker-Version `5af39fb2-c8fb-4465-b22e-ea98a7520892`.
Rücknahmeversion: `33431568-a564-4cb5-8dce-5329bc30693c`.
Der [Produktionslauf](https://github.com/manuelk2607/Music-Worlds/actions/runs/44170781249)
bestand 23 Tests, 87 Datenbankprüfungen, den separaten Worlds-Test und den
Live-Smoke. Ohne Anmeldung legt die alte API kein Profil und kein Cookie
an; PKCE-Anmeldung und Abmelde-Empfänger bleiben erreichbar. Der Vergleich
vor und nach dem Release bestätigt unveränderte Prüfsummen für zwei
Profile, 16 Beiträge, null Ergebnisse und eine bestehende Zuordnung.
Ein zweites Altprofil bleibt für einen nachgewiesenen Eigentümer offen.

## Übernahme eines bestehenden Gastprofils – 16.11.2026

Nur das ausdrücklich ausgewählte Kontopaar ist produktiv freigeschaltet.
Commit `c7936bb`, Worker `759b3fdd-da23-4369-9667-302ae5bc8bc1`, Deployment
`f4f07b8e-910a-44c3-9e84-6941513b2883`, 100 % Traffic. Rücknahmeversion
`637db59b-e68e-4085-971a-c1f9dc951068`.
Der Neon-Sicherungszweig `br-frosty-bar-b90srija` ist bereit, ohne
Compute, mit LSN `0/1FEFC68` direkt von Main.

[GitHub CI](https://github.com/manuelk2607/Music-Worlds/actions/runs/43768076585)
bestand für den veröffentlichten Commit. Live-Smoke bestätigte öffentliche
Seiten, PKCE, SEO, Datenschutz und die Ablehnung anonymer Übernahme.
Nach der persönlichen Bestätigung meldete die Seite eine aktive
Worlds-Anmeldung. Die Produktionsdatenbank bestätigt genau eine Zuordnung
zur ursprünglichen Gastprofil-UUID, eine aktive Worlds-Sitzung mit
verifiziertem Anmeldezeitpunkt und dieselbe zentrale Identität wie in
Slop Urself. Beide Musikprofile, alle 16 Beiträge und die leere
Ergebnistabelle behalten ihre Prüfsummen. Der Einmalnachweis wurde verbraucht.
Das zweite Musikprofil ist weiterhin nicht verknüpft.

Der geprüfte Übergang ist auf genau eine zentrale Identität und genau
eine vorhandene Musikprofil-UUID begrenzbar. Beide Sitzungen sind für
die erneute Anmeldung, Vorschau und ausdrückliche Bestätigung erforderlich.
Fehlende oder ungültige Freigabe schließt die Übernahme. Das vorab
ausgewählte Worlds-Konto kann auch ohne Gastcookie kein zweites Profil anlegen.
Die Profilansicht verweist dann auf den Browser mit der bisherigen Sitzung.
Chromium am DE-Desktop (1440 px) und WebKit mobil auf EN (320 px) haben
beide Ansichten geprüft.

23 Unit-Tests, Typprüfung, Lint und Worker-Trockenlauf bestanden.
Der isolierte PostgreSQL-Test bestätigte den Erhalt von Profil-UUID,
Punkten und Sprache sowie die Ablehnung anderer Kontopaare, abgelaufener
Nachweise und doppelter Bestätigung. Die bestehende Migration 006 genügt.

## Produktive Worlds-Anmeldung – 12.11.2026

**Live seit 11:26 UTC.** Commit `48af04e` läuft als Cloudflare-Version
`637db59b-e68e-4085-971a-c1f9dc951068`. GitHub **43209000635** bestand
23 Unit-Tests, 87 Prüfungen mit dem vorhandenen QA-PostgreSQL, die
OIDC- und Gastprofilprüfung, Migrationen 005–007 und den Live-Smoke.
Der öffentliche Worker meldet `hubAuth: true`. Der Startlink antwortet
mit der registrierten Callback-Adresse, PKCE S256 und hostgebundenem
Cookie. Am 15.11. bestätigte der Kontoinhaber den echten Rücksprung zu
„Dein bisheriges Musikprofil“. Die Produktionsdatenbank meldete eine
aktive Worlds-Sitzung, zwei Musikprofile und null Zuordnungen. Die
Oberfläche erkennt die bisherige Gastsitzung und bietet kein Duplikat an.
Nach dem Release weiterhin zwei Profile, eine aktive Gastsitzung,
16 Beiträge und null Ergebnisse. Die drei Prüfsummen stimmen überein.
Es wurden noch keine bestehenden Music-Profile verknüpft.

Der erste Lauf **43208753639** stoppte vor der Produktionsmigration,
weil der QA-Zugang die Pooler-Adresse desselben Endpunkts verwendete.
Der Test normalisiert diese Adresse und prüft anschließend exakt
Endpunkt und Datenbankname.

Der vorhandene Release-Workflow kann den registrierten produktiven OAuth-
Client freischalten. Vor dem Deployment prüft er den Anmeldeablauf und die
Gastübernahme mit der bestehenden QA-Datenbank. Ein gültiges Gastprofil
im selben Browser sperrt die Neuanlage eines zweiten Musikprofils. Die
bisherige Gastsitzung bleibt nutzbar. Die produktive Verknüpfung wird nach
der echten Callback-Abnahme separat aktiviert.

Cloudflare-Ausgangsversion `b8ec5cbf` hatte 100 Prozent Traffic.
Neon-Ausgangspunkt am 12.11.2026 um 11:22:54 UTC, WAL-Position `0/1EB5F68`,
innerhalb des sechs Stunden langen Wiederherstellungsfensters. Vor dem
Release zwei Profile, eine aktive Gastsitzung, 16 Beiträge, null Ergebnisse
und keine Mapping-Tabelle. Prüfsummen für Profile, Beiträge und Ergebnisse
wurden für den Nachvergleich erfasst. Bei einem Rücknahmebedarf die
Cloudflare-Ausgangsversion aktivieren. Die additiven Tabellen enthalten
keine Änderungen an den bisherigen Profilen oder Beiträgen.

## Zentrale Abmeldung – 12.11.2026

Der Worlds-Client 0.1.5 akzeptiert signierte Sitzungswiderrufe vom Hub. Migration
007 beendet die bisherigen Worlds- und Gast-Sitzungen des verknüpften Profils.
Auch eine erst nach dem Widerruf gespeicherte Zuordnung beendet das alte
Gast-Token. Beiträge und Profil-IDs bleiben erhalten. Eine neuere zentrale
Anmeldung und Sitzungen anderer Profile funktionieren weiterhin.

23 lokale Tests, Typprüfung, Lint und Worker-Trockenlauf bestanden. Migration
007 wurde in lokalem Postgres zweimal mit dem bestehenden Migrationsformat
angewendet und mit der eingeschränkten Worker-Rolle geprüft. Der Test gegen
den separaten QA-Datenbankzweig läuft über den GitHub-Prüfworkflow.
Für eine Abnahme sind Migration 007 und der öffentliche
`WORLDS_HUB_SESSION_EVENT_JWK` erforderlich. Produktionsaktivierung steht aus.

## Zentrale Anmeldelinks – 08.11.2026

Im aktivierten Worlds-Modus führen Profil-/Anmeldeaktionen direkt über
`/auth/start` zur zentralen Anmeldung. Es gibt dabei kein neues lokales
Namens-/Passwortformular; gültige bestehende Gastprofile bleiben verwendbar.
Die Profiltexte unterscheiden Worlds-Anmeldung und lokale Gastverwaltung in
DE/EN. Links verwenden die bestehenden Schaltflächenstile. Gemeinsamer Client
0.1.3 ist mit Subtree-Provenienz und Dateiprüfsummen vendort. PKCE, Serverlimits,
Redirect-Allowlist, Sprache und hostgebundene Transaktion bleiben erhalten.

23 Tests, Typprüfung, Lint, Build und Worker-Trockenlauf bestanden. Chromium und
WebKit prüften beide Sprachen bei 320/1280 px mit lokalen Testantworten: direkte
Links, lokalisierte Profiltexte, Touch-Größe, Sprachwechsel und kein zusätzliches
lokales Anmeldeformular. Reale Providerabnahme bleibt offen. GitHub-Lauf `42514848840` für `01e95bd` vollständig erfolgreich, einschließlich
bestehender isolierter Datenbankintegration und Produktionsaudit. Produktionsflag
`HUB_AUTH_ENABLED=false` unverändert; kein Deployment/Account-Cutover ausgelöst.

Produktion read-only: 2 Profile, eines mit aktiver Sitzung, 16 Beiträge und null
Ergebnisse. Reserviertes `hub_subject` ist bei keinem Profil gesetzt; produktive
Mapping-Tabellen fehlen. Keine lokale ID, Sitzung, Rolle oder Inhaltsbeziehung
geändert. Offene Aufgaben: sichere bestehende Gast-/Worlds-Zuordnung ohne
Namens-/E-Mail-Automerge, echte Migration/Rücknahme, vollständige Dokumentansicht
bei Providerfehlern und projektübergreifender Logout.

Stand: 04.11.2026, Europe/Stockholm. Ziel: eigenständige Musikspielplattform unter https://music-worlds.maki26.workers.dev/ und https://github.com/manuelk2607/Music-Worlds.

## Erledigt

Nachprüfung 07.11.2026. Der bestehende SSO-Featurebranch verwendet den
gemeinsamen OIDC-Client 0.1.1 mit `max_age=300` und prüft den signierten
Anmeldezeitpunkt. Der Hub-QA-Anbieter bestätigte den Codeflow für aktuelle
und ältere Sitzungen mit positivem Zeitfenster. 22 Tests, Typprüfung,
Lint und Build samt Worker-Trockenlauf bestanden. Die echte Music-Abnahme
mit Gastverknüpfung und Rücknahme ist vor der Aktivierung erforderlich.

- Sprachumschaltung DE/EN vollständig ergänzt: zentrale getrennte Kataloge, Browsererkennung mit DE-Fallback, dauerhafte lokale und profilgebundene Auswahl, mobiler barrierefreier Schalter sowie Zustands-/Raumerhalt. Navigation, Auth/Profile, Beiträge, Spiel/Lobby, Dialoge, Meldungen und Serverfehler sind lokalisiert; Datum, Zeit, Zahlen und Prozente verwenden `Intl`. Nutzergenerierte Inhalte bleiben unverändert und erhalten, soweit bekannt, ein eigenes `lang`-Attribut.
- Lokalisierte öffentliche Pfade und SEO umgesetzt: DE `/`, `/spiele`, `/ueber`; EN `/en`, `/en/games`, `/en/about`; Canonical, `hreflang`, `lang`, Open Graph und JSON-LD konsistent. Nur `/` und `/en` als äquivalente Landingpage-Varianten indexierbar, alle weiteren Seiten noindex. Explizites `language`-Profilfeld und Hub-Vertrag für spätere zentrale Präferenz vorbereitet; keine Cookie-Freigabe zwischen Anwendungen.
- Sprachrelease lokal geprüft: 22 Unit-Tests, 73 isolierte PostgreSQL-Assertions, Typprüfung, ESLint, Build und npm-Audit (0 Schwachstellen) erfolgreich. Browserprüfung in DE/EN einschließlich Navigation, Profil, Beitragsformular, unverändertem Nutzerinhalt und 390×844-Mobilansicht bestanden.
- P0: Privates Repository nach Existenzprüfung erstellt; eigener Worker und getrenntes Neon-Free-Projekt green-sound-19865298 (Frankfurt), Produktion br-proud-recipe-b9c8f33h, QA br-odd-snow-b9pi19w4. Vier idempotente, checksummengeprüfte Migrationen definiert; die Sprachmigration ist in QA angewandt und wird beim Produktionsdeployment ausgeführt. Keine bezahlten Dienste aktiviert.
- P1: Vier Bereiche, eigene responsive Musikgestaltung, Katalog/Suche/Genre/Sammlungen, Metadaten, eigene Beiträge mit Bearbeitung/Rückzug, serverseitige Rechte-/Versionsprüfung, Dubletten, Moderation und Meldungen. YouTube-URL-Normalisierung, offizieller sichtbarer Player nach Zustimmung/Auflösung, Zeitparameter und Fehlerfallback. Private Upload-/Speicherverträge vorbereitet; keine öffentliche Audiofreigabe.
- P2: Portabler vorbereiteter Sprachwelten-Quizkern adaptiert. Errate das Lied für 1–10 Personen: Lobby, Einladungen, serverseitige Runden/Fristen, opake Multiple-Choice-IDs, Freitext, +1 Punkte, atomare Versionskontrolle, getrennte Anwesenheit, Wiederverbindung, Hostwechsel, aktuelle gestufte Hilfen, Ergebnisse und Rematch-Verlauf.
- P3: Sichere lokale Gastidentitäten, Einstellungen/Themes, Statistik, Erfolge, Bestenliste und Datenlöschung. Eingeschränkte DB-Laufzeitrolle music_worlds_app eingerichtet; Migrationsverwaltung für sie nachweislich gesperrt. Hub-OIDC-Stand geprüft: produktive Discovery weiterhin 404, Linking-Pilot nicht freigegeben. Adaptergrenze vorbereitet, kein konkurrierender zentraler Login.
- P4: 20 Unit-Tests und 66 echte isolierte PostgreSQL-Assertions bestanden, Typprüfung, ESLint, Build und vollständiger npm-Audit (0 bekannte Schwachstellen). Browser: zwei unabhängige Clients, Reload während Abstimmung, verdeckte Lösung, Punkte/Ergebnis, Katalogsuche, 390px-Profil, Theme sowie Beitragserstellung/-bearbeitung/-rückzug geprüft. Echter produktiver Solo-Durchlauf samt Statistik und anschließender Löschung seiner Testdaten erfolgreich.

## Datenübernahme / Sprachwelten
- Quelle HEAD 933c84110d4e4f98ce19fc8540ffb2f4ff1f4a34 geprüft. Lokaler älterer Transferkern übernommen; der aktuelle Remote enthielt ihn noch nicht.
- Alle 8 Songfragen samt Revisionen, Quellen und Übersetzungen read-only archiviert. Keine Audios, abhängigen Datensätze oder aktiven Songräume vorhanden. SHA-256 und isolierte Wiederherstellung geprüft; erneuter Vergleich bestätigt alle 8 Quellrows unverändert.
- Alle 8 Ursprungs-IDs und Legacy-Mappings im Ziel erhalten. 4 historische englische Fragen individuell als gemeinfrei geprüft/freigegeben. 4 französische Fragen bleiben wegen fehlender datierter Editionsnachweise privat (rights_unverified). Zusätzlich 8 neu formulierte Hinweise: aktuell 12 öffentliche Fragen, 10 Songs.
- Sprachwelten-Cutover umgesetzt: neue Auswahl/Beiträge/Live-Pools und öffentliche Sammlung auf Personenzitate beschränken, Music-Worlds verlinken; Altbearbeitung und gespeicherte Engine kompatibel halten. Kein Source-SQL-Delete. Nach abschließender Diffprüfung eine unbeabsichtigte Zungenbrecher-UI-Änderung korrigiert; vollständige erneute Prüfung: 196 Tests, Typen, Lint, Übersetzungen und Build erfolgreich. Minimatch-Update beseitigt vorhandene Auditmeldung. Cutover a31f1177b19e98fef3763feff062bc2979c19edd ist gepusht und produktiv (Cloudflare-Version 9e742f1a-b875-455e-9852-de77f1a0320a). Live-Sperren, Personenrunde und Zungenbrecher erfolgreich geprüft; alle 8 Quellrows nach Veröffentlichung exakt unverändert.

## Veröffentlichung / Abschluss
- DE/EN-Anwendungscode committed/gepusht: `1c9ac77aea383b5106e625a2a2dabcf6a3d85821`. Vollständiger GitHub-Actions-Test-/Deploylauf [41896974341](https://github.com/manuelk2607/Music-Worlds/actions/runs/41896974341) erfolgreich: 22 Unit-Tests, 73 echte isolierte DB-Assertions, Typen, Lint, Audit (0), Build, Produktionsmigration `004_profile_language`, Deployment und bilingualer Live-Smoke.
- Sprachrelease produktiv veröffentlicht am 04.11.2026 um 19:27:35 UTC, Cloudflare-Version `b8ec5cbf-ec12-4b95-b624-6440487021e7`. Nach dem Workflow erneut alle sechs öffentlichen DE-/EN-Pfade, Sitemap/Robots, Assets, Health, Datenschutz-/CSRF-Grenzen und erwartete Commit-ID live geprüft. Zusätzlicher echter englischer Solo-Durchlauf mit Lobby, Einstellungen, verdeckter Lösung, serverseitiger Antwort, Punkten, Abschluss und persistierter Statistik bestanden; ausschließlich seine automatisch erzeugten Testdaten gelöscht.
- Finale Anwendung committed/gepusht: `f75ee9b6c29a91c1079bd5414a9c7294cbf519d1`. Vollständiger GitHub-Actions-Test-/Deploylauf [41804115829](https://github.com/manuelk2607/Music-Worlds/actions/runs/41804115829) erfolgreich: 20 Unit-Tests, 66 echte isolierte DB-Assertions, Typen, Lint, Audit (0), Build, Produktionsmigrationen und Live-Smoke.
- Produktiv veröffentlicht am 04.11.2026 um 09:02:57 UTC: Cloudflare-Deployment `74e57308-8536-42ce-bca3-9c27e9deb2f2`, Version `ccc44cfd-cd08-4860-85e8-8fb673499987`. Health meldet exakt den Anwendungscodecommit; Datenbank gesund, Hub/Uploads wie vorgesehen deaktiviert.
- Nach Veröffentlichung erneut live geprüft: Seiten/Assets 200, Landingpage index, weitere Seiten noindex, Sitemap genau eine URL, Katalog 12 Fragen/10 Songs, private Route 401/no-store und CSRF 403. Echter Solo-Durchlauf mit Lobby, verdeckter Lösung, Antwort, Punkten, Ergebnis und persistenter Statistik bestanden; nur seine eigenen Testdaten danach gelöscht. Authentifizierter kompletter Frage-/Lösungspool 404.
- Browser neu geladen, funktionsfähige Landingpage bestätigt und Screenshot unter outputs/music-worlds-live.jpg aktualisiert. Zuvor echte Zwei-Client-/Mobile-/Beitrags- und offizielle YouTube-Fehlerfallprüfung bestanden. QA-Fixtures entfernt.
- Abschlussverbesserungen: Anbieteradapter (YouTube/externer Link), künftiger autorisierter Privatwiedergabevertrag, direkte Meldung der aufgelösten Frage, geschlossener Sammelzugriff auf Lösungen, strengere Commit-/SEO-Prüfung.
- Sprachwelten-Anwendungscode `a31f1177b19e98fef3763feff062bc2979c19edd` live geprüft; dokumentarischer Folgecommit `edee8a0f138f70d79b3f27cf81622f2d0b5f77cb` gepusht. 196 Source-Tests, keine Quelldatenänderung. Keine weiteren Source-Laufzeitänderungen erforderlich.
- Alle vier Repository-Secrets eingerichtet und praktisch geprüft. Nutzer bestätigte separaten Token und 0-$-Actions-Ausgabenlimit. Keine bezahlte Ressource beauftragt.
- P0–P4 für den freigegebenen Umfang abgeschlossen. Die letzte Aktualisierung nach dem obigen Anwendungscode betrifft ausschließlich Dokumentation; keine Laufzeitabweichung. Abnahmematrix und nächste optionale Freigabeschritte: docs/ACCEPTANCE.md. Keine verbleibende Implementierungsblockade.

## Bewusst gesperrt / externe Voraussetzungen
- Audio-/Nachweisuploads: private Adapter vorhanden, R2 nicht gebunden. Vor Aktivierung konkrete Speicher-/Medienprüfung und dokumentierte Rechte erforderlich; kein kostenpflichtiges Angebot aktiviert.
- Vier französische Originaltextfragen: datierte Edition/Schutzfristnachweise fehlen, bleiben erhalten und privat.
- Zentrales SSO: produktiver getesteter Hub-IdP/Client und sichere Linking-/Logout-Abnahme fehlen. Lokale Gastfunktion bleibt unabhängig.
- Nur die Sprachvarianten derselben Landingpage (`/` und `/en`) dürfen indexiert werden; alle weiteren Informations-, Spiel- und Kontoseiten bleiben noindex. Keine Search-Console-Property oder fremde Verifizierung übernommen; neue Property-Schritte dokumentiert.
- Verantwortlichen-/Kontakt- und langfristige Aufbewahrungsangaben vor größerer öffentlicher Nutzung vervollständigen. Der Nutzer hat deren SEO-Freigabe nicht gewünscht.

Private Secrets und Archivdaten liegen physisch in work/music-worlds-private (0700/0600), ausschließlich ignorierte lokale Verweise im Checkout. Nicht in Git oder in auszuliefernde Archive aufnehmen. Details: docs/OPERATIONS.md, RIGHTS.md, MIGRATION.md, SSO.md und VERIFICATION.md.
