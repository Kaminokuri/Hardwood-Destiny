import { defineConfig } from 'vitest/config';

/** Simulation d'équilibre (pnpm balance) : à part des tests, car elle joue des milliers de carrières. */
export default defineConfig({
  test: {
    include: [process.env.BALANCE_FILE ?? 'packages/content/balance/milestones.sim.ts'],
    testTimeout: 3_600_000,
    reporters: ['verbose'],
  },
});
