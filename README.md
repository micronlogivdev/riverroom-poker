# Riverroom Poker

**Practice only · Simulated money (fake chips) · Three AI players**

Play no-limit Texas Hold’em in your browser against three AI opponents. All chips are free and have no cash value. There are no real-money bets, deposits, withdrawals or prizes.

No account, API key or installation is required.

## Play

Download the ZIP from **Code**, extract it, then open **public/index.html** in a browser. For consistent browser storage or development, run this from the project root and open http://localhost:8080.

    python3 -m http.server 8080 --bind 127.0.0.1 --directory public

To host online, deploy the contents of **public/** to a static web host. No build command is needed. Each visitor plays a separate session against bots. This version has no human multiplayer or shared bankroll.

## At the table

- You start with 1,000 chips. Blinds are 5/10. The dealer moves clockwise. Empty stacks refill to 1,000 on the next deal.
- The slider sets your total bet for this street. Half-pot, pot and all-in presets select a size. Press the gold button to commit it.
- Use **Show pot odds & equity** to compare the cost of a call to a 1,200-trial estimate against random hands. This is a learning aid. It ignores betting ranges and future action, and simplifies side-pot equity.
- Review up to 20 completed hands. Session data stays in local browser storage when available. New session clears it.
- Juno plays tighter, Miles calls wider, and Ivy plays a middle range. They use sampled outcomes, pot odds, stack pressure and occasional bluffs. They are practice opponents, not a poker solver.

## Development

Run tests with Node.js 22 or newer from the project root.

    node --test test.js

The engine in **public/engine.js** manages betting, hand rankings, pot settlement and bot decisions. **public/app.js** drives the table, practice tools and session storage. **public/style.css** controls layout and theme.

All game state, including hidden cards, lives in the browser. Randomness is for casual practice only. For future multiplayer, move the authoritative deck, action validation and payouts to a server, send each seat only its own private cards, and add reconnect handling. Keep chip balances virtual.
