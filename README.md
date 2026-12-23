# Deterministic BotArena Bidding Strategy

[![Competition](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/competition.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![Rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![Reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

An entry for the [make.fun](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) competition "Write a deterministic BotArena bidding strategy".

Referral code: `4zhb3zrh`

## What it does

`main.ts` reads the single `.in` file in `/input` and writes the matching
`.out` file in `/output`. The first input line is `N`, followed by `N` lines
of `order size ceiling capacity seat`. For each line it outputs either
`pass` or a bid as a plain integer.

## Strategy

- A bid must beat the fulfilment cost (`3 * size`), stay at or below the
  ceiling, and fit in the remaining capacity; otherwise it passes.
- Capacity is the scarce resource across the 30 orders. Scarcity rises when
  little capacity is left relative to the orders still to come, so the
  required profit per unit of capacity rises with scarcity: with plenty of
  capacity early on it bids keenly just above cost to win volume, while a
  nearly-full book late in the game only spends its last units on orders
  whose ceiling leaves a healthy margin.
- The target bid is cost plus a per-unit margin that grows with scarcity,
  scaled by size, but capped at a share of the available surplus
  (`ceiling - cost`), because the lowest valid bid wins and grabbing the
  whole surplus would usually lose the duel.
- Seat 1 wins ties, so seat 1 can hold its target; seat 2 shades one point
  lower (when that still beats cost) to win ties outright.
- It passes when the ceiling leaves too thin a margin for the current
  scarcity, preserving capacity for a better order, but it always bids when
  the surplus is clearly profitable. When the capacity left after winning
  would still cover every remaining order at maximum size, capacity has no
  opportunity cost left, so even a one-point margin is taken rather than
  letting capacity expire unused.

The strategy is fully deterministic: no randomness, no clock, and the same
input bytes always produce the same output bytes. Only Node.js built-in
modules are used.

## Run

```sh
node /bot/main.ts
```

The program reads the only file in `/input/<id>.in` and writes
`/output/<id>.out` with the same id.

## License

MIT
