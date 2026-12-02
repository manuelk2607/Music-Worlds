# Worlds Hub

Produktion verwendet ausschließlich Worlds-Login. `LEGACY_GUEST_AUTH_ENABLED`
steht auf `false`. Alte Gastcookies und der frühere Sitzungsendpunkt bleiben
auch bei einem Ausfall des zentralen Anmeldediensts gesperrt. Der GitHub-Workflow
prüft beide Zustände bei der Veröffentlichung. Nur die lokale QA-Konfiguration
und die isolierten Test-Fixtures schalten den Gastmodus ausdrücklich ein.

## Historischer Ablauf für die Übernahme eines Gastprofils

Der zweistufige Ablauf zeigt das Worlds-Konto und das bisherige Music-Profil vor der ausdrücklichen Bestätigung. Die Vorschau prüft die vorhandene Gastsitzung und den signierten zentralen `auth_time`. Sie speichert einen einmaligen Nachweis mit beiden Session-Hashes. Die Gültigkeit endet spätestens fünf Minuten nach der zentralen Anmeldung und endet früher, wenn eine der Sitzungen vorher abläuft. Die Bestätigung verbraucht den Nachweis und legt die Zuordnung in derselben Datenbankanweisung an. Eine bereits belegte Zuordnung bleibt erhalten. Die bisherige Profil-UUID trägt weiterhin Punkte, Beiträge, Spielstände und die Spracheinstellung.

Die Gastsitzung bleibt für einen Rückfall auf den bisherigen Anmeldeweg nutzbar. Eine ausdrückliche Abmeldung von Music-Worlds widerruft die zentrale Sitzung und eine gleichzeitig vorgelegte Gastsitzung desselben Profils atomar. Eine Gastsitzung eines anderen Profils bleibt verfügbar.

Die Route benötigt zusätzlich `LEGACY_GUEST_AUTH_ENABLED=true`, `HUB_GUEST_LINK_ENABLED=true`, `HUB_REAUTH_VERIFIED=true` und das Worker-Secret `HUB_GUEST_LINK_TARGET` mit genau einem `subject` des konfigurierten Issuers und einer lokalen `profileId`. Die beiden Sitzungen müssen dieses Paar auch bei Vorschau und Bestätigung nachweisen. Für den Zielaccount bleibt die Neuanlage eines separaten Profils gesperrt, auch wenn der Gastcookie fehlt. Ein fehlendes oder ungültiges Secret schließt die Übernahme. Migration 006 ist bereits in Produktion installiert. Ihre Prüfsumme ist `7ef9af7e3a0c24786d7170df520ddfc09c11c823654be3591d2c8956ce8e3ad1`.

Der Test mit signiertem OIDC-Fixture und isoliertem Neon prüfte die Umschaltung, CSRF, abgelaufene Nachweise, den Wechsel des Gastkontos und zwei gleichzeitige Bestätigungen. Genau eine Bestätigung war erfolgreich. UUID, gespeicherte Punkte und Sprache blieben erhalten. Der Test prüfte außerdem den Rückfall bei deaktiviertem SSO und den gezielten Sitzungswiderruf. Der Bestätigungsdialog wurde auf Deutsch und Englisch mit lokalen Testantworten im Browser geprüft.

### Freigabe und Rücknahme für ein bestehendes Profil

Vor dem Upload die aktuelle Worker-Version sowie den Wiederherstellungspunkt
der bestehenden Music-Worlds-Datenbank festhalten. Die Zielkennung nach
Zustimmung intern prüfen und in einer nur für den Prozess lesbaren Datei
als einziges Secret für `wrangler deploy --secrets-file` übergeben.
Der Inhalt folgt dem Format
`{"HUB_GUEST_LINK_TARGET":"{\"subject\":\"<Worlds-ID>\",\"profileId\":\"<Musikprofil-UUID>\"}"}`.
Die Datei direkt nach dem Aufruf entfernen. Den produktiven Music-Issuer,
Client und Resource explizit aus dem vorhandenen Release übernehmen und
beide Übernahmeschalter setzen. Der Schritt benötigt keine DB-Migration.

Im Browser erneut bei Worlds bestätigen, beide angezeigten Konten prüfen
und die Verknüpfung bewusst bestätigen. Danach mit derselben Profil-UUID
Zugriff, Beiträge, Spielergebnisse und Sprache prüfen. Bei Bedarf die
vorherige Worker-Version als Rollback aktivieren. Sie schließt die
Übernahme, kann eine bestätigte Zuordnung aber weiterhin lesen. Das
Rücksetzen des Workers ändert keine Zuordnungen in PostgreSQL.
[Cloudflare Worker Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

## Anmeldung und neues Musikprofil vom 05.11.2026

Der erste Integrationsstand verwendete die gemeinsame OIDC-Implementierung aus Worlds Hub `049279b` mit deaktivierter Anmeldung. Die produktive Anmeldung verwendet den zentralen Neon-Issuer, den registrierten Music-Client, `https://music-worlds.maki26.workers.dev/auth/callback` und die Music-API-Resource. Die öffentliche Hub-URL ist der Navigationslink.

Der Callback erzeugt eine Music-eigene Sitzung. Nach ausdrücklicher Profilerstellung wird die geprüfte Kombination aus Issuer und Subject einer lokalen UUID zugeordnet. Ein Gastprofil behält seinen eigenen Cookie und seine UUID. Wenn eine Worlds-Sitzung vorliegt, prüft der Worker diese zuerst. Eine abgelaufene oder unverknüpfte Worlds-Sitzung erhält keinen Zugriff auf ein Gastprofil. Das lokale Logout widerruft die Worlds-Sitzung in Music und kehrt zur Profilansicht zurück.

Migration 005 wurde auf dem bestehenden Neon-Zweig `qa-initial` angewendet. SHA-256 `3e7d382708a70ad6aeca7433484404a8b32208293f4f3fc626de919023022041`. Der Integrationstest nutzt dort eine signierte OIDC-Testantwort und echte Postgres-Transaktionen. Er prüft den deaktivierten Einstieg, PKCE, CSRF, genau ein Profil bei paralleler Erstellung, Erhalt der Gast-UUID und Widerruf beim Logout. Zusätzlich liefen 73 bestehende Integrationsprüfungen, 22 Unit-Tests, Typprüfung, Lint und der Worker-Trockenlauf erfolgreich. Die DE/EN-Profilansicht und der Dialog wurden mit einer lokalen Testantwort im Browser geprüft.

Die reale Anmeldung mit dem Managed-Provider und die Produktionsaktivierung folgen nach Abnahme des isolierten IT-Piloten. Der Hub-Token bleibt auf Worlds Hub beschränkt.

## Ausgangslage vom 04.11.2026

GitHub-PROGRESS von manuelk2607/Worlds-Hub und vorhandenes Auth-Paket am 04.11.2026 geprüft. Die gewünschte Hub-Origin liefert für `/.well-known/openid-configuration` 404. Der zentrale Neon-Pilot ist angelegt, aber OIDC-Clientregistrierung, echte Cross-App-Abnahme und frische Reauth für sicheres Linking sind noch offen. Daher kein produktives SSO integriert und keine neue zentrale Benutzerverwaltung aufgebaut.

Music-Worlds hat nur lokale Gastprofile und Spiel-/Beitragsdaten. `src/identity.ts` beschreibt die Adaptergrenze, `profiles.hub_subject` ist eine reservierte eindeutige Zuordnung, `HUB_AUTH_ENABLED=false` bleibt wirksam. Ein Flag allein schaltet keine ungetestete Anmeldung frei. Keine geteilten Cookies, URL-Tokens, Mail-/Namenszusammenführung oder Synchronisierung fremder Rollen.

Nach Freigabe dasselbe versionierte Hub-Auth-Paket verwenden: Authorization Code + PKCE, exakte Redirect-URI, einmalige serverseitige State/Nonce, JWS/Issuer/Audience/Userinfo-Prüfung und widerrufbare lokale Sessions. Lokale Profile behalten ihre UUID; zentrale Identität ist eine zusätzliche Issuer/Subject-Zuordnung. Ein vorhandenes Gastprofil nur mit aktiver Gastsession, frischem zentralem Nachweis und expliziter Zustimmung atomar verknüpfen. Keine historischen Eigentümerzuordnungen aus Anzeigenamen ableiten.

Vor Aktivierung echte Tests für zwei Konten, unterschiedliche Issuer bei gleichem Subject, CSRF, Tokenreplay, Linkingkonflikt, Sitzungsfixierung, Sessionwiderruf und Hubausfall. Lokales Logout muss die lokale Sitzung widerrufen. Globales Logout nur mit nachgewiesenem Anbieterprotokoll; aktive lokale Sitzungen dürfen bei einem vorübergehenden Hubausfall im geprüften Gültigkeitsfenster weiter funktionieren. Kein Silent-Fallback von fehlgeschlagenem SSO auf eine andere Person.
