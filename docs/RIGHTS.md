# Rechte und externe Quellen

Prüfstand 04.11.2026. Technische Schutzmaßnahmen sind keine pauschale rechtliche Erlaubnis. Betreiberstaat, Nutzerstaaten und konkrete Lizenzen sind vor einer breiteren Freigabe zu bestimmen. Es existiert keine allgemeine 60-Sekunden-Freigrenze. Das Zitierrecht ist zweckgebunden und wird nicht als Standardfreigabe für Musikrätsel verwendet.

## Offizielle Grundlagen

- [UrhG §19a](https://www.gesetze-im-internet.de/urhg/__19a.html): öffentliches Zugänglichmachen; [§51](https://www.gesetze-im-internet.de/urhg/__51.html): Zitatvoraussetzungen; [Gesetz mit §§64–66](https://www.gesetze-im-internet.de/urhg/BJNR012730965.html): Schutzfristen. Die gewöhnliche Werkfrist erfasst keine neuen Aufnahmen, Bearbeitungen oder modernen Übersetzungen pauschal mit.
- [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies), [Playerparameter](https://developers.google.com/youtube/player_parameters), [IFrame API](https://developers.google.com/youtube/iframe_api_reference). Sichtbarer offizieller Player, vollständige Steuerelemente, Start/Ende als unterstützte Sekundenparameter. Keine Downloads, Extraktion, Titelüberdeckung, Audiotrennung, Werbe- oder Zugriffsumgehung. Mindestens 200×200 Pixel; Player hier mindestens 210 Pixel hoch. Fehler 2/5/100/101/150/153 und externe Fallbacklinks sind vorgesehen. Regionale Verfügbarkeit bleibt Anbieterentscheidung.
- [MusicBrainz Datenlizenzen](https://musicbrainz.org/doc/About/Data_License): Kerndaten CC0, ergänzende Daten CC BY-NC-SA 3.0. Kein pauschaler CC0-Import von Ergänzungsdaten, Rezensionen, Coverbildern oder Texten. [API-Regeln](https://musicbrainz.org/doc/MusicBrainz_API): aussagekräftiger User-Agent und höchstens eine Anfrage/Sekunde; für einen späteren Import globales Queueing/Cache und konkreten Nutzungsumfang prüfen. Aktuell kein API-Aufruf nötig: manuelle Metadaten und Links funktionieren vollständig.
- [Wikidata-Lizenzierung](https://www.wikidata.org/wiki/Wikidata:Licensing): strukturierte Daten CC0; andere Namensräume getrennt. Als zweite Metadatenquelle geeignet, derzeit keine zusätzliche API/Abhängigkeit. Moderne Cover/Streams nicht daraus ableiten.

## Technische Freigabe

Jeder Beitrag besitzt eine Rechtebasis (`external_embed`, `external_link`, `original_content`, `licensed_content`, `public_domain`, `rights_unverified`), Rechteinhaber, Rechtequelle, Lizenz, erlaubte Nutzungen, optionales Ablaufdatum und privaten Nachweistext. Eine Version wird erst nach serverseitig protokollierter Moderationsentscheidung öffentlich. Moderatoridentität, Begründung, Nachweisprüfung und Zeitpunkt sind Pflicht. Abgelaufene oder ungeklärte Rechte sperren die Veröffentlichung. Jede Bearbeitung setzt die Freigabe zurück. Externe Videos brauchen eine zusätzliche Medienprüfung. Medienberechtigung und Recht am eigenen Hinweis sind getrennte Entscheidungen.

Die Selbstbestätigung eines Beitragenden allein reicht niemals. Auch `original_content` verlangt Prüfung der plausiblen Urheberschaft/Entstehung; Lizenztexte sind im Nachweis nachvollziehbar zu benennen. Originalhinweise dürfen keine verdeckten Kopien sein. Lizenzierte Textausschnitte sind im Datenmodell/API unterstützt; Rechteumfang und Gültigkeit werden serverseitig geprüft. Öffentliche Audiofreigabe bleibt ausdrücklich ausgeschaltet.

Private Speicheradapter: Audio bis 2 MiB WAV, Nachweise bis 1 MiB PDF, Bilder bis 1 MiB PNG, Dateisignatur-/Größenkontrolle, Eigentümer-/Admingate, ausschließlich Download mit no-store und nosniff. R2 ist nicht gebunden; produktive Uploadaufrufe liefern 503. Kein öffentliches Bucket oder offenes Abspiel-Endpoint. Vor Aktivierung: Rechtebelege an konkrete Asset-Hashes und Beitragsrevisionen binden, vollständige WAV-/Dauerprüfung, Malwareprüfung für Nachweise, Speicherlebenszyklus und autorisierte Wiedergabe samt Browserabnahme ergänzen. Die Schnittstelle allein gilt nicht als Produktionsfreigabe für Audio.

Meldungen, Sperren und Zurückziehen sind serverseitig geschützt. Entzogene Freigaben entfernen Beiträge aus Katalog und Pool; betroffene gespeicherte Runden werden vor dem nächsten Zugriff in die Lobby zurückgesetzt. Bei Profil-Löschung werden eigene Belege und Texte gelöscht und betroffene Raumkopien entfernt. Geprüfte Backups/Archive sind separat zugriffsbeschränkt und müssen bei einer Löschanfrage ebenfalls berücksichtigt werden.

## Historische Übernahme

Vier englische Fragen übernommen, jeweils ausschließlich historische Originalworte:

- Amazing Grace: [Morgan-Ausstellung](https://www.themorgan.org/exhibitions/online/TheDiary/John-Newton) belegt Newton 1725–1807 und Olney Hymns 1779. [Library of Congress](https://www.loc.gov/collections/amazing-grace/articles-and-essays/creation-of-amazing-grace/) und [Wikisource-Edition 1840](https://en.wikisource.org/wiki/Amazing_Grace) bestätigen Ursprung/Wortlaut. Keine moderne Aufnahme oder Bearbeitung übernommen.
- The Star / Twinkle, Twinkle, Little Star: [Morgan-Katalog 85839](https://www.themorgan.org/music-manuscripts-and-printed-music/85839) belegt Erstdruck 1806 und Jane Taylor 1783–1824; Ann Taylor 1782–1866. [Historischer Wortlaut](https://en.wikisource.org/wiki/Rhymes_for_the_Nursery/The_Star) verglichen. Gewöhnliche Werkfristen längst abgelaufen; keine moderne Übersetzung/Vertonung übernommen.

Vier französische Fragen privat erhalten: [Frère Jacques](https://fr.wikisource.org/wiki/Fr%C3%A8re_Jacques_(texte)), [Au clair de la lune](https://fr.wikisource.org/wiki/Chansons_populaires_enfantines/Au_clair_de_la_lune). Commons kennzeichnet die zugrunde liegenden Scans als gemeinfrei, nennt aber kein Erscheinungsdatum. Die Kennzeichnung wird nicht als alleiniger Nachweis behandelt; `rights_unverified`, keine öffentliche Auslieferung. Für Freigabe datierte historische Edition und belastbare Schutzfristbegründung dokumentieren.
# Song Battle – externe Wiedergabe und Aufbewahrung

Die Spielrunde nimmt HTTPS-Videolinks von YouTube an und reduziert sie auf die
kanonische Video-ID. Spieler bestätigen den Upload durch Künstler, Label oder
Rechteinhaber. Diese Bestätigung und die Formatprüfung können Urheberschaft,
Rechte oder Verfügbarkeit eines konkreten Videos nicht unabhängig verifizieren.
Die Runde öffnet die reguläre Videoseite in einem eigenen Tab. Music-Worlds ruft
das Video nicht serverseitig ab und spielt es nicht ein. Keine Preisgelder,
Engagement-Vorgaben, YouTube-API oder kostenpflichtigen Musikrechte.

Spieler können einen Link in der Runde ausblenden und an die Spielleitung melden.
Diese kann den Raumlauf abbrechen und damit alle Links aus dem Spiel entfernen.
YouTube stellt zusätzlich einen eigenen Meldeweg bereit. Sobald bekannt ist,
dass ein konkreter Link auf einen unerlaubten Upload führt, gehört er aus dem
Spiel entfernt. Die Einzelfallprüfung richtet sich nach dem Link und dem
Kenntnisstand. Zeitliche Begrenzung ersetzt keine Erlaubnis.

Video-IDs und Meldungen liegen vorübergehend im synchronisierten Raumzustand.
Abschluss und Abbruch entfernen sie transaktional. Nach spätestens 45 Minuten
werden sie bei Zugriff nicht mehr ausgeliefert. Der bestehende tägliche
Bereinigungslauf entfernt sie auch bei verwaisten Läufen. Die Datenbank kann
vorherige Zustände innerhalb ihres Wiederherstellungsfensters vorhalten.
Dauerhafte Ergebnisse und Bestenlisten enthalten Punkte, Rundenanzahl,
Siegstatus und Spielmodus. Die Ergebnisanzeige im Raum verwendet Songnummern
und Stimmzahlen. Anwendungscode protokolliert keine eingereichten Links.

Quellen, geprüft am 29.11.2026:
[YouTube-Nutzungsbedingungen](https://www.youtube.com/t/terms),
[YouTube-Meldeweg](https://support.google.com/youtube/answer/2802027?hl=en-gb),
[EuGH, GS Media, C-160/15](https://infocuria.curia.europa.eu/tabs/redirect/juris/liste.jsf?language=en&num=C-160%2F15).

Die vorangehenden Abschnitte dokumentieren die Rechte- und Medienprüfung des
historischen Titelquiz-Bestands.


## Playlist Challenge – Themenrunde

Die Regeln zur externen Wiedergabe und Bereinigung von Song Battle gelten auch
für Playlist Challenge. Die Teilnehmer können je einen bestätigten offiziellen
Video-Link während der Runde einreichen. Bei der Abstimmung erscheinen nur der
eingereichte Titel und die direkte, kanonische YouTube-Adresse. Profilnamen
erscheinen erst bei der Auflösung. Der Bericht blendet den Link für Meldende aus
und informiert die Spielleitung, die den Lauf mitsamt Links abbrechen kann.
Kenntnis von einem unzulässigen Upload erfordert eine Reaktion unabhängig von
der automatischen Löschfrist.
Die offiziellen [YouTube-Bedingungen](https://www.youtube.com/t/terms) und der
[YouTube-Meldeweg](https://support.google.com/youtube/answer/2802027?hl=en-gb)
wurden für diese externe Wiedergabe erneut geprüft.

Video-IDs, einzelne Stimmzettel und Meldungen werden bei Abschluss oder Abbruch
aus dem aktiven Zustand gelöscht. Der Zugriff erzwingt die 45-Minuten-Frist,
der tägliche Bereinigungslauf entfernt verwaiste Referenzen. Themen, Songtitel,
Einreicher und aggregierte Ergebnisse bleiben bis zur normalen Raumlöschung
(24 Stunden) sichtbar. Dauerhafte Ergebnisse speichern den Modus, die
Punktzahl, die Rundenanzahl und den Siegstatus. Ein Wiederherstellungsstand
der Datenbank kann eine frühere Momentaufnahme enthalten.

## Music Timeline – Erscheinungsdaten

Der Anfangsbestand enthält 34 handverlesene Albumtitel, Künstlerangaben und
tagesgenaue Originalveröffentlichungen für Großbritannien oder Schweden.
Die Auflösung verlinkt den Nachweis für die jeweilige Ausgabe. So zählt bei
„Meddle“ der 5. November 1971 für Großbritannien. Der US-Termin vom
30. Oktober beschreibt eine andere Veröffentlichung. Bei „Voyage“ belegt
das offizielle britische Vinyl-Angebot den 5. November 2021.
[The Beatles](https://www.thebeatles.com/albums) ·
[Pink Floyd, Chronik 1971](https://archive.pinkfloyd.com/history/timeline_1971) ·
[ABBA, Diskografie](https://abbasite.com/discography/) ·
[ABBA, britische Originalausgabe](https://shop.abbasite.com/products/voyage-vinyl-lp) ·
[Depeche Mode, Archiv](https://archives.depechemode.com/discography/albums/).

MusicBrainz unterscheidet ein Albumkonzept als Release Group von konkreten
Ausgaben mit eigenem Datum und Markt. Kernmetadaten stehen unter CC0.
Für ergänzende Daten gelten die veröffentlichten Lizenzbedingungen.
Die kostenfreie öffentliche API ist für nichtkommerzielle Nutzung vorgesehen,
setzt einen aussagekräftigen User-Agent voraus und begrenzt öffentliche
Anfragen auf eine pro Sekunde. Music Timeline verwendet redaktionell
geprüfte Einzeldaten aus offiziellen Diskografien und ruft im Betrieb
keine externe Metadaten-API auf.
[Ausgaben](https://musicbrainz.org/doc/Release) ·
[Release Groups](https://musicbrainz.org/doc/Release_Group) ·
[Datenlizenzen](https://musicbrainz.org/doc/About/Data_License) ·
[API-Nutzung](https://musicbrainz.org/doc/MusicBrainz_API/FAQ) ·
[API-Limits](https://musicbrainz.org/doc/MusicBrainz_API/Rate_Limiting).

Für neue Alben in `src/core/timeline-releases.ts` die Originalausgabe
für einen konkreten Markt anhand einer überprüfbaren Quelle belegen.
Remaster, Wiederveröffentlichungen und Veröffentlichungen mit unklarem Tag
bleiben außerhalb des aktuellen Kartenbestands. Das Spiel speichert Titel,
Namen und Erscheinungsdaten im Raum und verwendet keine Musikdateien,
Cover oder Liedtexte. Abgeschlossene Ergebnisse nutzen die bestehende
dauerhafte Punktestatistik.

## Higher or Lower – Vergleichswerte

Die zeitlichen Fragen vergleichen belegte Originalausgaben im angezeigten
Markt. Die Debütfragen verwenden das erste Studioalbum von The Beatles,
Pink Floyd, ABBA und Depeche Mode. Bei ABBA zählt das unter dem damaligen
Bandnamen erschienene Album „Ring Ring“. Titelfragen zählen die Stücke
der regulären Original-Vinylausgabe im genannten Markt. Sondereditionen,
Bonustitel und uneindeutig getrennte Interludes bleiben außerhalb des
Startbestands. Gleiche Werte werden nie als Vergleich angeboten.
[The Beatles, Debüt](https://www.thebeatles.com/please-please-me) ·
[Pink Floyd, britische Diskografie](https://archive.pinkfloyd.com/history/timeline_1967) ·
[ABBA, Studioalben](https://abbasite.com/articles/abbas-studio-albums-for-the-first-time-on-coloured-vinyl/) ·
[Depeche Mode, britische Ausgaben](https://archives.depechemode.com/discography/albums/01_speakandspell.html) ·
[Rhino, Depeche Modes Debüt](https://www.rhino.com/product/speak-spell).

Die Veröffentlichung von „The Wall“ zählt 26 Titel auf vier Seiten.
Die Bandseite führt „The Trial“ als eigenen Titel mit uneinheitlicher
Seitennummerierung. Die offizielle Vinylauflage listet ihn separat.
„Let It Be“ zählt zwölf Titel des ursprünglichen Albums.
[Pink Floyd, Diskografie](https://www.pinkfloyd.com/albums/the-wall/) ·
[Pink Floyd, Vinyl-Titelliste](https://shop.pinkfloyd.com/products/pink-floyd-the-wall-lp-180-gram) ·
[The Beatles, Originalalbum und Neuauflagen](https://www.thebeatles.com/beatles-get-back-to-let-it-be-special-edition-releases).

`src/core/comparison-facts.ts` enthält die zusätzlichen Debüt- und Titelzahlen
sowie die Quellen. Bei neuen Datensätzen den Markt und die genaue Ausgabe
belegen. Pro Frage werden nur gleiche Maßeinheiten verglichen. Das Spiel
speichert Namen, Daten und Zahlen. Quellenlinks erscheinen bei der Auflösung.

## Genre Detective – Einordnungen, Hörlinks und Meldungen

Die acht Karten in `src/core/genre-cards.ts` unterscheiden Künstler und
einzelne Songs. Presseinformationen, Interviews mit den Musikern und
Künstlerarchive belegen die Einordnungen. Die kurzen zweisprachigen
Hörmerkmale und Begründungen sind redaktionell formuliert. Die Auflösung
nennt Hauptgenres, Subgenres, Einflüsse und plausible Grenzfälle.
Community-Tags werden nicht automatisch als Lösung übernommen.
[STARSET bei Fearless Records](https://fearlessrecords.com/artists/starset/) ·
[STARSET bei Concord](https://concord.com/artist/starset/) ·
[Smash Into Pieces, Pressekit](https://www.smashintopieces.com/epk) ·
[Per Bergquist zu „NeoFuture“](https://rocksound.tv/features/interview-smash-into-pieces-on-new-album-armaheaven) ·
[Sleep Token II im Interview](https://www.drumeo.com/beat/?p=50124) ·
[Nina Simone, Veröffentlichungen](https://www.ninasimone.com/notable-releases/) ·
[Nirvana in der Rock & Roll Hall of Fame](https://rockhall.com/inductees/nirvana/).

Für neue Karten die konkrete Aufnahme oder den Künstler benennen,
Hauptgenres und hörbare Einflüsse begründen und naheliegende strittige
Bezeichnungen als neutral einordnen. Belege in der Auflösung verlinken.
Je Runde gilt der vorab sichtbare Abzug für unpassende Optionen.
Er ist so bemessen, dass die Auswahl aller Optionen null Punkte ergibt.
Eine fachliche Meldung legt einen Moderationseintrag zum Kartenschlüssel
an. Der Eintrag speichert den Text und einen Profilbezug bis zur
Profilentfernung. Er verändert veröffentlichte Karten und Ergebnisse
nicht automatisch.

Bei Songkarten kann ein Raum einen offiziellen YouTube-Link teilen.
Der Server akzeptiert ausschließlich unterstützte YouTube-Video-URLs,
entfernt Zusatzparameter und speichert die Video-ID nur im laufenden
Raum. Der Bestätigungsdialog verlangt eine Veröffentlichung durch
einen Rechteinhaber und das richtige Stück. Die Plattform spielt keine
Musik ab und führt keine automatische Rechteprüfung durch. Meldungen
entfernen den Link für den ganzen Raum. Auflösung, Abbruch, Ausscheiden
des Einreichers oder Fristablauf löschen die Video-ID. Der
Bereinigungslauf entfernt abgelaufene IDs aus verwaisten Räumen.
[YouTube-Nutzungsbedingungen](https://www.youtube.com/t/terms) ·
[Offizieller YouTube-Meldeweg](https://support.google.com/youtube/answer/2802027?hl=en-gb).

## Music Jeopardy – Redaktioneller Fragenpool

Der Startpool bietet je drei Stufen für sechs Kategorien. Die Fragen,
Antwortoptionen und Erklärungen wurden für Music-Worlds formuliert.
Künstlernamen und Werktitel dienen der Identifikation. Die App übernimmt
keine Songtexte, Musikclips, Cover oder Videos. Sie verlinkt auf die
Quellen erst nach der Auflösung.

- Musikgeschichte: [Library of Congress zu Edisons Phonograph](https://www.loc.gov/collections/edison-company-motion-pictures-and-sound-recordings/articles-and-essays/history-of-edison-sound-recordings/),
  [Archiv zu Berliners Grammophon](https://www.loc.gov/collections/emile-berliner/articles-and-essays/gramophone/) und
  [Sony zum CDP-101](https://www.sony.com/en/SonyInfo/CorporateInfo/History/SonyHistory/2-07.html).
- Künstler und Bands: [Queen zu Freddie Mercury](https://www.queenonline.com/freddie_mercury),
  [Ringo Starrs offizieller Werdegang](https://www.ringostarr.com/about/) und
  [Nevermind-Credits im Rock-Hall-Archiv](https://catalog.rockhall.com/rrhof-ais/Details/fullCatalogue/200004948).
- Alben und Veröffentlichungen: Künstlerdiskografien zu
  [Nevermind](https://www.nirvana.com/releases-archive/nevermind/),
  [Discovery](https://daftpunk.com/discovery/) und
  [Kind of Blue](https://www.milesdavis.com/albums/kind-of-blue/).
- Genres: [Rock & Roll Hall of Fame zu den Ramones](https://rockhall.com/inductees/ramones/),
  [Chicago zu The Warehouse](https://www.choosechicago.com/blog/music/chicago-house-music-itinerary/) und
  [Jamaica Information Service zu Dub](https://jis.gov.jm/jamaica/dub/).
- Film und Gaming: [Lucasfilm über John Williams](https://www.starwars.com/news/star-wars-best-of-2022),
  [Nintendo-Interview zur Musik von The Legend of Zelda](https://www.nintendo.com/en-gb/News/2016/November/Nintendo-Classic-Mini-NES-special-interview-Volume-4-The-Legend-of-Zelda-1160048.html) und
  [Filmakademie zur Oscarverleihung 2002](https://www.oscars.org/oscars/ceremonies/2002).
- Technik und Instrumente: [Yamaha zu Saxofon-Rohrblättern](https://www.yamaha.com/en/musical_instrument_guide/saxophone/mechanism/mechanism002.html)
  und [Klavierpedalen](https://hub.yamaha.com/pianos/p-acoustic/how-does-a-piano-work/) sowie die
  [MIDI Association zur ersten Spezifikation](https://midi.org/midi-1-0).

Neue Karten brauchen einen stabilen Schlüssel, Kategorie, Punktestufe,
Antwortformat und einen eindeutigen Beleg in
`src/core/jeopardy-questions.ts`. Deutsche und englische Texte liegen in
`src/i18n/jeopardy-questions.*.ts`. Die Frage muss in beiden Sprachen
dieselbe Lösung haben. Bei Auswahlfragen gehören die drei Alternativen
in beiden Sprachen in dieselbe Reihenfolge. Freitextvarianten werden
redaktionell ergänzt. Mehrere Karten pro Kategorie und Punktestufe
werden beim Start zufällig gezogen. Bestehende Kartenschlüssel für
laufende Räume beibehalten.

## Music Connections – Daten und eindeutige Lösungen

`src/core/connection-puzzles.ts` speichert Künstler- und Werkbezeichnungen
sowie die Quellen. Aussagen und Erklärungen wurden für das Spiel
formuliert und liegen in den getrennten DE/EN-Katalogen. Das Spiel
verwendet Werktitel und überprüfbare Fakten. Die Oberfläche spielt
keine Aufnahmen ab und zeigt keine Songtexte, Filmbilder oder Cover.

Die Rätsel zur gemeinsamen Verbindung nutzen Künstlerdokumentationen,
Veröffentlichungskataloge und Archive. Die 1979-Karte bezieht sich bei
`The Wall` und `London Calling` auf Großbritannien, bei `Voulez-Vous`
auf Schweden und bei `Off the Wall` auf die USA.
[ABBA](https://abbasite.com/story/) ·
[Roxette](https://roxette.se/index.php) ·
[Europe](https://www.europetheband.com/about) ·
[The Hives](https://thehives.com/bio/) ·
[Miles Davis](https://www.milesdavis.com/news/miles-smiles-inducted-into-2016-grammy-hall-of-fame/) ·
[Prince](https://discography.prince.com/albums/originals) ·
[Pink Floyd](https://archive.pinkfloyd.com/history/timeline_1979) ·
[The Clash](https://www.theclash.com/music/london-calling/) ·
[Michael Jackson](https://www.michaeljackson.com/albums/off-the-wall/).

Die Gruppenregeln legen die Prüfgrundlage offen. Albumkünstler und
Veröffentlichungsjahrzehnte stammen aus den belegten Originalausgaben
von Music Timeline sowie Nirvanas Albumarchiv. Instrumente verwenden
die übliche Orchesterfamilie. Bei Filmen zählt der belegte Komponist
der Filmmusik der genannten Fassung.
[Philharmonia zu Instrumentenfamilien](https://philharmonia.co.uk/resources/instruments/) ·
[Nirvana](https://www.nirvana.com/releases-archive/nevermind/) ·
[Los Angeles Philharmonic zu John Williams](https://www.hollywoodbowl.com/posts/la-phil-dedicates-the-hollywood-bowls-iconic-stage-to-john-williams) ·
[Howard Shore](https://howardshore.com/the-essential-howard-shore/) ·
[Hans Zimmer](https://www.hanszimmerlive.com/hans-zimmer-live-the-next-level/) ·
[Alan Silvestri](https://www.alansilvestri.com/filmography-back-to-the-future-80.htm).

Neue Gruppenbretter brauchen sechzehn eindeutige Einträge, vier
belegte Gruppen und eine klare gemeinsame Fragestellung. Der Test zählt
vollständige Viereraufteilungen anhand der erfassten Beziehungen und
verlangt genau eine. Beim redaktionellen Prüfen Alternativdeutungen
innerhalb der Fragestellung berücksichtigen und bei Bedarf Begriffe
ersetzen oder die Fragestellung präzisieren.
