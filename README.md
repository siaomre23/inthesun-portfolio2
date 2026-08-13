# IN THE SUN — no-native-db edition

This Windows-friendly edition removes `better-sqlite3`, so you do not need Visual Studio C++ Build Tools just to run it locally.

## Run
1. Open Command Prompt in this folder.
2. Run `npm install`
3. Run `npm start`
4. Open http://localhost:3000
5. Admin: http://localhost:3000/admin

Default development login:
- Username: `admin`
- Password: `change-me`

Before any public deployment, set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `SESSION_SECRET` as environment variables. The local development data is stored in `data/site.json`. For production, use persistent database/file storage.
