# Admin regression checks

Build/start admin at http://localhost:3001 with
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000. Browser checks use Playwright
and Chromium. Set PLAYWRIGHT_MODULE to an installed Playwright package path
and CHROMIUM_PATH to a Chromium executable if they are not on the defaults.

Run each .cjs file with Node. All admin-*.cjs checks mock API writes and do
not modify saved content. public-presence.cjs uses the real local API,
public preview at http://localhost:3002, and local admin login
admin / 123456789; these credentials are for local development only.
Start the backend with PUBLIC_SITE_URL=http://localhost:3002 docker compose up -d
for that test. It expects no other visible public preview sessions.

From the repository root:

    for test in admin-next/tests/*.cjs; do node "$test" || exit 1; done
    docker compose exec -T backend node --test tests/media-order.test.js tests/presence.test.js

Coverage: dialogs/passwords, list loading/layout/archive, editor history,
settings saves/failures, image picker/upload/removal, event previews,
local publish dates, mobile menus, and public visitor presence.
