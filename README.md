# Imposter — Multiplayer Word Game (C BST Engine)

A mobile-first multiplayer social deduction PWA where players on different phones join a room, receive a secret word (except the Imposter), give clues, and vote to catch the Imposter.

## Architecture & Stack

- **C Word Engine (`c_engine/`)**: C11 Binary Search Tree (`BSTNode`) storing 120 easy-to-medium words across 12 categories (`data/words.txt`) with subtree sizes (`size`) for $O(h)$ order-statistic selection (`bst_select_kth`).
- **Backend (`server/`)**: Node.js, Express, and Socket.IO managing rooms, server-authoritative state transitions (`LOBBY → REVEAL → PLAY → VOTING → RESULT → LOBBY`), timers, and strict per-player state projections.
- **Frontend (`public/`)**: Mobile-first HTML/CSS/ES-module PWA with tap-and-hold 3D role reveal, server-synced countdowns, voting confirmation, staged result reveal, `prefers-reduced-motion` support, and an **Update available** prompt.

## Where the C BST Is Used

1. **Storage & Indexing (`c_engine/bst.c`, `c_engine/bst.h`)**: On invocation, `bst_engine` parses `data/words.txt` (`key|category|word`) and inserts each entry into a Binary Search Tree ordered by integer `key`, maintaining `size` on every node.
2. **Category Filtering (`bst_filter_category`)**: Filters the main BST into a category-specific BST when the host selects one of the 12 categories (`Food`, `Animals`, `Places`, `Objects`, `Sports`, `Movies & Tech`, `Nature`, `Professions`, `Clothing`, `Music`, `Vehicles`, `Holidays`).
3. **Order-Statistic Selection (`bst_select_kth`)**: The Node.js server (`server/bstClient.js`) queries `--count` from the C BST, picks `k = crypto.randomInt(0, count)` using Node's CSPRNG, and calls `bst_engine --select k` to retrieve the $k$-th in-order word in $O(h)$ time.
4. **No Duplicate JS Word Bank**: All word storage and selection lives exclusively in `data/words.txt` and `c_engine/`.

## Security & Secrecy Design

- **Server-Authoritative**: The server alone selects words, assigns roles with `crypto.randomInt`, validates phase transitions, prevents double/self votes, and tallies results.
- **Imposter Secrecy**: `GameManager.getPublicState()` and `GameManager.getPrivateState()` strip `secretWord`, `wordKey`, `wordCategory`, and `imposterId` from all public broadcasts and from the Imposter's private payload until `RESULT`.
- **Session Binding**: Each player receives a 256-bit `sessionToken` stored in `sessionStorage` (per-tab) and verified on HTTP and Socket.IO handshakes.

## Local Setup

### Prerequisites
- Node.js 20+ (tested on v24.14.1)
- `gcc` (MinGW on Windows, GCC/Clang on Linux/macOS)

```bash
npm install
npm run build:c
npm start
```
Open `http://localhost:3000` (or `http://<your-LAN-IP>:3000` on phones on the same Wi-Fi).

## Running Tests

- **C BST Unit Tests**:
  - Windows: `.\c_engine\test_bst.exe`
  - Linux/macOS: `./c_engine/test_bst`
- **Node Unit, Secrecy & 3-Client Integration Tests**:
  ```bash
  npm test
  ```

## Deployment (HTTPS)

Deploy on a host that runs Node.js + GCC + persistent WebSockets (e.g., **Render**, **Railway**, or **Fly.io**):

### Render (Free Tier, Docker)
1. Push your repo to GitHub.
2. On [render.com](https://render.com), click **New +** → **Web Service** and connect your GitHub repo.
3. Choose **Docker** runtime (uses the included `Dockerfile` to compile `bst_engine` and run `npm start`).
4. Select the **Free** plan and deploy. Render serves your app over HTTPS automatically.

### Docker (Any Host)
```bash
docker build -t imposter-bst .
docker run -p 3000:3000 imposter-bst
```

## Installing on Mobile (PWA)

- **Android (Chrome)**: Open the HTTPS URL → tap **⋮** → **Install app** (or **Add to Home screen**).
- **iPhone / iPad (Safari)**: Open the HTTPS URL in Safari → tap **Share** → **Add to Home Screen** → **Add**.

## How App Updates Work

- `public/sw.js` caches only the static app shell (`/`, `/index.html`, `/styles.css`, `/app.js`, `/manifest.json`, icons) and **never** caches `/api/*` or `/socket.io/*` (no role, word, or room data is cached).
- When you deploy a new version and bump `CACHE_NAME` in `public/sw.js`, installed phones detect the waiting service worker and display an **Update available** button at the bottom of the screen. Tapping it activates the new version and reloads cleanly.

## Manual Phone Test Checklist

1. **Install**: Open the deployed HTTPS URL on 3 phones (Android Chrome and/or iOS Safari) and install to Home Screen.
2. **Lobby & Copy Code**: Create a room on Phone 1, tap **Copy Code**, join from Phone 2 and Phone 3, test duplicate name error, and pick a category on Phone 1.
3. **Role Reveal**: Ready up on Phones 2 & 3, start the game. On each phone, press-and-hold the card to verify it flips to show role/word and hides immediately on release, and that Crewmate vs Imposter cards look identical from a distance.
4. **Play & Reconnect**: Submit clues in turn order; lock/refresh one phone mid-round and verify it reconnects to the exact current phase with only its own role/word.
5. **Voting & Result**: Attempt to vote after already voting (blocked), confirm live `X / Y` vote count without choices shown, complete voting, verify staged reveal and **Play Again**.
6. **PWA Update**: Bump `CACHE_NAME` in `public/sw.js`, redeploy, reopen the installed app, and verify the **Update available** button appears and reloads to the new version.
