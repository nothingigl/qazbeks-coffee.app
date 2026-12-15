# QAZBEK'S COFFEE — Приложение лояльности «5+1»

*«Искусство в каждой чашке»*

Единое мобильное и PWA-приложение для четырёх ролей (**Гость**, **Бариста**, **Владелец**, **Разработчик**) на **React Native (Expo Router + TypeScript)**, **NativeWind**, **Reanimated** и **Supabase**.

---

## 1. Настройка Supabase

1. Создайте проект в [Supabase](https://supabase.com).
2. Откройте **SQL Editor** и выполните полностью файл `supabase/schema.sql`.
   - Создаются таблицы `users`, `app_settings`, `cards`, `drinks`, `barista_profiles`, `transactions`.
   - Включаются строгие **RLS-политики приватности** (телефон и email гостя никогда не передаются бариста или другим гостям; полный доступ к управлению открыт только для роли `developer`).
   - Создаются атомарные RPC-функции `award_stamp`, `redeem_free_cup`, `undo_last_transaction`, `lookup_guest_by_card`, `set_user_role_by_email`, а также RPC для панели разработчика (`dev_get_overview_stats`, `dev_list_users`, `dev_update_user_role`, `dev_update_guest_card`, `dev_get_guest_card`, `dev_get_guest_transactions`, `dev_reset_loyalty_data`).
   - Загружается актуальное меню **QAZBEK'S COFFEE** (12 тёплых кофе с `+1 штамп`, из них 7 классических с `🎁 6-я`, и исключённые напитки).
   - **Если база уже развёрнута ранее:** выполните идемпотентную миграцию `supabase/migrations/20261215_add_developer_role.sql` в **SQL Editor**, чтобы обновить существующую БД без потери данных (либо `supabase/migrations/20261215_add_dev_reset_rpc.sql`, если основная миграция уже выполнена).
3. В **Authentication → Providers → Google** включите Google OAuth.
   - В **Authentication → URL Configuration → Redirect URLs** добавьте:
     - `qazbekscoffee://auth/callback` (для Android/iOS)
     - `https://ВАШ-ДОМЕН.vercel.app` (для iPhone PWA)
     - `http://localhost:8081` (для локальной разработки)
4. После первого входа владельца или разработчика через Google назначьте нужную роль в SQL Editor:
   ```sql
   -- Назначить владельца
   update public.users
   set role = 'owner', onboarding_completed = true
   where email = 'owner@example.com';

   -- Назначить разработчика
   update public.users
   set role = 'developer', onboarding_completed = true
   where email = 'dev@example.com';
   ```
   Далее владелец может назначать и снимать роли бариста прямо из вкладки **«Команда»**, а разработчик — управлять всеми ролями, картами 5+1, меню и живыми настройками из панели **Разработчика**.

---

## 2. Переменные окружения

Скопируйте `.env.example` в `.env` и заполните ключи Supabase:

```bash
cp .env.example .env
```

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
EXPO_PUBLIC_WEB_URL=https://your-app.vercel.app
```

---

## 3. Локальный запуск

```bash
npm install
npx expo start
```

Проверка типов:
```bash
npm run typecheck
```

---

## 4. Сборка Android `.apk` через Expo EAS Build

1. Установите EAS CLI и войдите в аккаунт Expo:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Привяжите проект (создаст `projectId` в `app.json`):
   ```bash
   eas init
   ```
3. Добавьте переменные окружения в EAS (или передайте через `eas env:create`):
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
4. Соберите `.apk` (профиль `preview` уже настроен в `eas.json`):
   ```bash
   eas build --platform android --profile preview
   ```
   После завершения EAS выдаст прямую ссылку на скачивание `.apk` для установки на Android-телефоны и планшет кассы.

---

## 5. Деплой веб-версии PWA на Vercel (для iPhone Safari «На экран Домой»)

Локальная проверка веб-сборки:
```bash
npx expo export --platform web
```

Деплой на Vercel:
1. Импортируйте GitHub-репозиторий `nothingigl/qazbeks-coffee.app` в [Vercel](https://vercel.com).
2. Файл `vercel.json` уже настроен (`buildCommand: npx expo export --platform web`, `outputDirectory: dist`, SPA rewrite).
3. В **Settings → Environment Variables** на Vercel добавьте:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
   - `EXPO_PUBLIC_WEB_URL` (URL вашего проекта на Vercel)
4. Нажмите **Deploy**. На iPhone откройте сайт в Safari → **Поделиться** → **«На экран Домой»**.
