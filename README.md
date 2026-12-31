# Imposter — Multiplayer Word Game (C BST Engine)

A mobile-first multiplayer social deduction game where players on different phones join a room, receive a secret word (except the Imposter), give clues, and vote to catch the Imposter.

## Architecture & Stack

- **C Word Engine (`c_engine/`)**: C11 Binary Search Tree (`BSTNode`) storing the word bank (`data/words.txt`) with subtree sizes (`size`) for $O(h)$ order-statistic selection (`bst_select_kth`).
- **Backend (`server/`)**: Node.js, Express, and Socket.IO managing rooms, server-authoritative state transitions (`LOBBY → REVEAL → PLAY → VOTING → RESULT → LOBBY`), timers, and strict per-player state projections.
- **Frontend (`public/`)**: Mobile-first HTML/CSS/ES-module UI with tap-and-hold 3D role reveal, server-synced countdowns, voting confirmation, staged result reveal, and `prefers-reduced-motion` support.

## Where the C BST Is Used

1. **Storage & Indexing (`c_engine/bst.c`, `c_engine/bst.h`)**: On invocation, `bst_engine` parses `data/words.txt` (`key|category|word`) and inserts each entry into a Binary Search Tree ordered by integer `key`, maintaining `size` on every node.
2. **Category Filtering (`bst_filter_category`)**: Filters the main BST into a category-specific BST when the host selects a category.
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

### Steps
```bash
npm install
npm run build:c
npm start
```
Then open `http://localhost:3000` (or your machine's LAN IP on phones on the same Wi-Fi).

## Running Tests

- **C BST Unit Tests**:
  - Windows: `.\c_engine\test_bst.exe`
  - Linux/macOS: `./c_engine/test_bst`
- **Node Unit, Secrecy & 3-Client Integration Tests**:
  ```bash
  npm test
  ```

## Deployment

Deploy anywhere that supports Node.js + GCC (Render, Railway, Fly.io, or Docker):

```bash
docker build -t imposter-bst .
docker run -p 3000:3000 imposter-bst
```

If deploying without Docker on a PaaS (e.g., Render/Railway), set:
- **Build Command**: `npm install && npm run build:c`
- **Start Command**: `npm start`
