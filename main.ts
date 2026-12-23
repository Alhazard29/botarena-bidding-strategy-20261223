// BotArena bidding strategy
//
// How it chooses a bid:
// - A bid must beat the fulfilment cost (3 * size), stay at or below the
//   ceiling, and fit in the remaining capacity; otherwise it passes.
// - Capacity is the scarce resource across the 30 orders. Scarcity rises
//   when little capacity is left relative to the orders still to come, so
//   the required profit per unit of capacity rises with scarcity: with
//   plenty of capacity early on it bids keenly just above cost to win
//   volume, while a nearly-full book late in the game only spends its last
//   units on orders whose ceiling leaves a healthy margin.
// - The target bid is cost plus a per-unit margin that grows with
//   scarcity, but never more than a share of the available surplus
//   (ceiling - cost), because the lowest valid bid wins and grabbing the
//   whole surplus would usually lose the duel.
// - Seat 1 wins ties, so seat 1 can hold its target; seat 2 shades one
//   point lower (when that still beats cost) to win ties outright.
// - It passes when the ceiling leaves too thin a margin for the current
//   scarcity, preserving capacity for a better order, but it always bids
//   when the surplus is clearly profitable. And when the capacity left
//   after winning would still cover every remaining order at maximum
//   size, capacity has no opportunity cost left, so even a one-point
//   margin is taken rather than letting capacity expire unused.
// The strategy is fully deterministic: no randomness, no clock, integer
// arithmetic on the input line only.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

type Moment = {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
};

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

function decide(m: Moment): string {
  const cost: number = 3 * m.size;
  const surplus: number = m.ceiling - cost;

  // No valid bid exists, or the line is unusable: passing is mandatory.
  if (
    !Number.isInteger(m.order) ||
    !Number.isInteger(m.size) ||
    !Number.isInteger(m.ceiling) ||
    !Number.isInteger(m.capacity) ||
    m.size < 1 ||
    m.capacity < m.size ||
    surplus < 1
  ) {
    return "pass";
  }

  // Scarcity in [0, 1]: expected remaining demand (about 3 units per
  // remaining order, this one included) against the capacity left.
  // Lots of capacity for few remaining orders -> near 0 (bid keenly).
  // Little capacity for many remaining orders -> near 1 (be picky).
  const remainingOrders: number = clamp(31 - m.order, 1, 30);
  const expectedDemand: number = remainingOrders * 3;
  const scarcity: number = expectedDemand / (expectedDemand + m.capacity);

  const surplusPerUnit: number = surplus / m.size;

  // If winning still leaves enough capacity for every remaining order at
  // maximum size (5), capacity has no opportunity cost: never pass up a
  // positive margin, however thin.
  const capacityAfterWin: number = m.capacity - m.size;
  const maxFutureDemand: number = (remainingOrders - 1) * 5;
  const capacityIsFree: boolean = capacityAfterWin >= maxFutureDemand;

  // Minimum acceptable margin per unit of capacity. It rises with
  // scarcity, so thin orders are skipped while capacity is precious,
  // but a clearly profitable ceiling is always worth taking.
  const requiredPerUnit: number = capacityIsFree ? 0 : 0.4 + 1.1 * scarcity;
  if (surplusPerUnit < requiredPerUnit && surplusPerUnit < 2) {
    return "pass";
  }

  // Target margin: per-unit margin grows with scarcity, scaled by size,
  // capped at half the surplus so the bid stays competitive (lowest
  // valid bid wins) instead of hugging the ceiling.
  const marginPerUnit: number = 0.7 + 1.4 * scarcity;
  let margin: number = Math.round(m.size * marginPerUnit);
  margin = clamp(margin, 1, Math.max(1, Math.ceil(surplus * 0.5)));

  let bid: number = cost + margin;

  // Seat adjustment: seat 1 wins ties and can hold the target. Seat 2
  // shades one point lower to beat a tying seat-1 bid, provided the
  // shaded bid still beats cost.
  if (m.seat === 2 && bid - 1 > cost) {
    bid -= 1;
  }

  // Final clamp into the valid window (cost, ceiling].
  bid = clamp(bid, cost + 1, m.ceiling);
  return String(bid);
}

function parseMoment(line: string): Moment {
  const parts: number[] = line
    .trim()
    .split(/\s+/)
    .map((token: string) => Number.parseInt(token, 10));
  return {
    order: parts[0],
    size: parts[1],
    ceiling: parts[2],
    capacity: parts[3],
    seat: parts[4],
  };
}

function main(): void {
  const inputDir: string = "/input";
  const outputDir: string = "/output";

  const candidates: string[] = readdirSync(inputDir)
    .filter((name: string) => name.endsWith(".in"))
    .sort();
  if (candidates.length === 0) {
    return;
  }
  const inputName: string = candidates[0];
  const id: string = inputName.slice(0, -".in".length);

  const text: string = readFileSync(`${inputDir}/${inputName}`, "utf8");
  const lines: string[] = text.split(/\r?\n/);
  const declared: number = Number.parseInt((lines[0] ?? "").trim(), 10);
  const count: number = Number.isInteger(declared) && declared > 0 ? declared : 0;

  const answers: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const line: string = lines[i + 1] ?? "";
    answers.push(line.trim() === "" ? "pass" : decide(parseMoment(line)));
  }

  mkdirSync(outputDir, { recursive: true });
  // Pin the umask so the output file really lands as mode 644 even under
  // a restrictive grader umask; the output directory itself is untouched.
  process.umask(0o022);
  const body: string = count === 0 ? "" : answers.join("\n") + "\n";
  writeFileSync(`${outputDir}/${id}.out`, body, {
    encoding: "utf8",
    mode: 0o644,
  });
}

main();
