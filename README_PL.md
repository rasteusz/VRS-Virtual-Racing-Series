# VRS — Virtual Racing Series

Starter projektu strony VRS. Frontend: React + Vite + GitHub Pages. Backend: Supabase Edge Functions + Postgres. Discord OAuth: Supabase Auth.

## Ważne ograniczenie
GitHub Pages hostuje wyłącznie statyczny frontend. Autoryzacja, sprawdzanie roli Discord, zapis obecności i publikowanie aktualności są realizowane po stronie Supabase Edge Functions. Nie umieszczaj bot tokena, Discord client secret ani Supabase service role key w repozytorium ani w zmiennych `VITE_*`.

## 1. GitHub
1. Utwórz repozytorium, np. `vrs-website`.
2. Wgraj wszystkie pliki z tego folderu do głównego katalogu repozytorium.
3. W GitHub: Settings → Pages → Build and deployment → Source: GitHub Actions.
4. W Settings → Secrets and variables → Actions dodaj:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Wypchnij zmiany na gałąź `main`. Workflow zbuduje i opublikuje stronę.

Jeśli używasz własnej domeny, w GitHub Pages ustaw Custom domain i skonfiguruj rekordy DNS według instrukcji GitHub. Po aktywacji HTTPS ustaw tę samą domenę w Supabase Auth URL Configuration.

## 2. Supabase
1. Utwórz projekt w https://supabase.com/.
2. Otwórz SQL Editor i uruchom zawartość `supabase/schema.sql`.
3. Otwórz Project Settings → API i skopiuj Project URL oraz anon/public key do GitHub Actions secrets.
4. Zainstaluj Supabase CLI i zaloguj się:
   ```bash
   npm install -g supabase
   supabase login
   supabase link --project-ref TWOJ_PROJECT_REF
   ```
5. Włącz Discord jako provider w Authentication → Sign In / Providers → Discord.
6. W Discord Developer Portal utwórz aplikację OAuth2. Wklej Client ID i Client Secret w konfiguracji Discord providera w Supabase.
7. Dodaj do listy Redirect URLs w Supabase dokładny callback:
   `https://TWOJ_PROJECT_REF.supabase.co/auth/v1/callback`
8. W Supabase Authentication → URL Configuration ustaw Site URL na adres strony i dodaj go do Redirect URLs, np. `https://twoja-domena.pl/`.

## 3. Discord Bot i sekrety backendu
1. W Discord Developer Portal utwórz aplikację i bota.
2. Dodaj bota na serwer VRS z uprawnieniem `View Server` / dostępem do członków serwera. Nie publikuj tokena.
3. Włącz Server Members Intent w ustawieniach bota, jeśli Discord wymaga go dla konfiguracji serwera.
4. Odczytaj:
   - Discord Server ID (Guild ID)
   - Discord ID roli kierowcy
   - Discord User ID dwóch administratorów
5. Ustaw sekrety Supabase (nigdy nie dodawaj ich do `.env` frontendu):
   ```bash
   supabase secrets set \
     VRS_ADMIN_DISCORD_IDS="ID_ADMINA_1,ID_ADMINA_2" \
     DISCORD_GUILD_ID="ID_SERWERA" \
     DISCORD_DRIVER_ROLE_ID="ID_ROLI_KIEROWCY" \
     DISCORD_BOT_TOKEN="TOKEN_BOTA" \
     SITE_ORIGIN="https://twoja-domena.pl"
   ```
6. W Supabase Functions → Secrets możesz też dodać:
   `DISCORD_NEWS_WEBHOOK_URL="https://discord.com/api/webhooks/..."`
   Jest opcjonalny; wysyła ogłoszenie po publikacji aktualności.

## 4. Wdróż Edge Functions
Z katalogu projektu:
```bash
supabase functions deploy vrs-access
supabase functions deploy vrs-attendance
supabase functions deploy vrs-admin
```
Wspólny plik `supabase/functions/_shared/discord.ts` zostanie dołączony przez CLI.

## 5. Lokalny podgląd
```bash
npm install
cp .env.example .env
# wpisz VITE_SUPABASE_URL i VITE_SUPABASE_ANON_KEY
npm run dev
```
Otwórz adres pokazany przez Vite, zwykle http://localhost:5173.

## 6. Pierwsze dane
Dodaj wyścigi w Supabase → Table Editor → `races`. Pola:
- `name`: nazwa rundy
- `circuit`: tor
- `race_date`: data i godzina w ISO / timestamptz
- `attendance_deadline`: termin zamknięcia zgłoszeń

Aktualności dodajesz po zalogowaniu w `/admin` (panel administracyjny jest widoczny dla dwóch wskazanych Discord User ID).

## 7. Własna domena
Kup domenę u wybranego rejestratora. Dodaj ją w Settings → Pages → Custom domain. Skonfiguruj rekordy DNS dokładnie według instrukcji GitHub dla domeny apex lub subdomeny `www`. Włącz Enforce HTTPS, gdy certyfikat będzie gotowy. Dodaj końcowy adres do Supabase Auth → URL Configuration oraz `SITE_ORIGIN` w Supabase secrets.

## Obecny zakres startera
- Ciemny interfejs z czerwonym akcentem i bocznym menu.
- PL/EN.
- Dashboard z najbliższym wyścigiem i aktualnościami.
- Lista kalendarza.
- Discord OAuth przez Supabase.
- Serwerowa weryfikacja dwóch administratorów.
- Serwerowa weryfikacja roli kierowcy.
- Zapis statusu obecności z terminem zgłoszeń.
- Publikowanie aktualności z panelu administratora.
- Opcjonalne powiadomienie Discord webhookiem.

Pozostałe widoki (rankingi, wyniki, regulaminy, profile, galerie) mają przygotowane sekcje na treść; trzeba dodać tabele, formularze i widoki administracyjne dla tych danych. To jest działający szkielet projektu, nie kompletna implementacja wszystkich przyszłych modułów.
