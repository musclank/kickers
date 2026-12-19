# KICKERS

A free-first browser prototype for a cartoon arena brawler. Move around the arena, customize a fighter, approach rivals, and kick them out.

## Character Creator

The live 3D character creator lets players customize:
- Skin, outfit, shoe, and hair colors
- Hair styles and accessories
- Body width, body height, head size, and leg length
- Save a character design locally in the current browser

Character designs are currently stored on the player's device, not in an online account.

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy frontend to Vercel

1. Import `musclank/kickers` into Vercel and select the repository root as the project root.
2. Use the Vite framework preset, install command `npm install`, build command `npm run build`, and output directory `dist`.
3. Deploy the production branch after confirming the required Privy environment/configuration and allowed origins.
4. Keep the multiplayer Cloudflare Worker deployed separately; its URL is configured in the game client by players.

The repository includes `vercel.json` with the Vite build/output settings. Vercel project linking, domain assignment, and deployment still need to be completed in the connected Vercel account.

## Stack

- Three.js for the 3D scene
- TypeScript
- Vite
- Vercel for frontend hosting and production deployments

## Controls

- Desktop: WASD / arrow keys to move, Space to kick
- Mobile: left virtual joystick to move, KICK button to kick

## Roadmap

1. Arena and mobile movement prototype
2. Character creator and local character saving
3. Kick hit detection, knockback, and elimination
4. Match flow, winner screen, and restart
5. Local bots and improved character animation
6. Online multiplayer
7. Optional Robinhood Chain wallet/cosmetic experiments

Blockchain integration is optional and does not require a token. Online services may have usage limits or costs as the game scales.

KICKERS targets Robinhood Chain Mainnet (chain ID `4663`, native gas token `ETH`). The in-game Live Feed discovers Robinhood Chain tokens from DexScreener's latest token profiles, latest/top boosts, and search results, then ranks up to 10 indexed tokens by 24-hour volume (liquidity is the tie-breaker). The feed refreshes every 60 seconds; the selected token market refreshes every 30 seconds. Token price, 24-hour change, market cap/FDV, liquidity, and volume come from DexScreener. Missing values are not fabricated. DexScreener's network slug for this chain is `robinhood`. This is the top 10 among tokens discovered and indexed by DexScreener, not a guaranteed exhaustive chain-wide ranking.

Robinhood Chain network configuration: RPC `https://rpc.mainnet.chain.robinhood.com`, chain ID `4663`, currency `ETH`, explorer `https://robinhoodchain.blockscout.com`. Robinhood documents its public RPC as rate-limited; use a dedicated provider for production traffic.



## Online multiplayer (first implementation)

The browser client supports room creation/joining and real-time player position/rotation updates for up to four players. The separate Cloudflare Worker in `worker/index.js` uses a Durable Object per room.

### Deploy the multiplayer Worker

1. In Cloudflare, open **Workers & Pages** and choose **Create application**.
2. Choose the GitHub import option and connect `musclank/kickers`.
3. The Worker name must be `kickers-multiplayer`, matching `wrangler.toml`.
4. Use the repository root as the root directory. Leave the build command empty and use `npx wrangler deploy` as the deploy command.
5. Deploy, then copy the resulting `https://kickers-multiplayer.<account>.workers.dev` URL.
6. Open KICKERS, choose **PLAY ONLINE**, paste the Worker URL, then create or join a six-character room code.

Alternatively, deploy from a computer with `npx wrangler login` followed by `npx wrangler deploy` from the repository root.

Vercel hosts the game frontend. The Cloudflare Worker remains a separate service for multiplayer rooms; moving the frontend to Vercel does not migrate or remove that Worker. The first multiplayer phase synchronizes player presence, movement, direction, and kick animation; authoritative hit detection, matchmaking, and persistence are subsequent phases.

## Privy authentication and Robinhood Chain EVM wallets

KICKERS uses Privy for player sign-in and EVM wallet onboarding.

- Privy App ID is configured in `src/auth.tsx` (public client identifier only).
- X/Twitter is the social login method.
- Privy creates an embedded Ethereum wallet automatically for users who log in without an existing wallet.
- Players can also connect an external EVM wallet, such as MetaMask.
- Robinhood Chain Mainnet (chain ID `4663`) is the target network. RPC: `https://rpc.mainnet.chain.robinhood.com`. Explorer: `https://robinhoodchain.blockscout.com`.
- The player's X username (when available) or wallet-shortened identity is shown above their fighter and shared with other clients in the room.

In the Privy Dashboard, ensure X/Twitter login is enabled and add the Vercel production domain and any preview domains used for authentication to the allowed origins after the Vercel project is connected.

Never put a Privy App Secret, wallet private key, or recovery phrase in frontend code or GitHub. The current room name broadcast is a display feature; server-side verification of Privy access tokens must be added before using names or wallet addresses for rewards, rankings, or other security-sensitive actions.
