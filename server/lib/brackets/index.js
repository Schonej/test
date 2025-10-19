import { runSingleElimination } from './singleElim.js';
import { runDoubleElimination } from './doubleElim.js';
import { runRoundRobin } from './roundRobin.js';
import { runPoolPlay } from './poolElim.js'; // If you want Pool Play available

// Export the helpers for utility use elsewhere (optional but recommended)
export * from './utils/bracketHelpers.js';
export * from './utils/tournamentSeeding.js';

// Optionally export your engines individually for direct use
export { runSingleElimination, runDoubleElimination, runRoundRobin, runPoolPlay };

/**
 * Dispatches bracket generation based on type
 * @param {string} structure - Bracket type name
 * @param {object} options - Tournament-specific info
 * @returns {Array<Object>} Matches to insert into DB
 */
export function generateBracketByType(structure, options) {
  switch (structure) {
    case 'Single Elimination':
      return runSingleElimination(options);
    case 'Double Elimination':
      return runDoubleElimination(options);
    case 'Round Robin':
      return runRoundRobin(options);
    case 'Pool Play':
      return runPoolPlay(options);  // Add this if you want Pool Play as an option
    default:
      throw new Error(`Unsupported bracket structure: ${structure}`);
  }
}
