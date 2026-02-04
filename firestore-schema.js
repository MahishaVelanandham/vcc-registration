/**
 * Firestore Schema for Vel Tech CyberCatalyst 2026 Event Registration
 *
 * Collection: users
 * Document ID: Firebase Auth UID
 *
 * One document per user. All registration data is stored in the same document
 * for efficient single-read access and simpler queries.
 */

// =============================================================================
// COLLECTION: users
// =============================================================================
// Path: users/{uid}
// Purpose: Stores user profile and complete registration data for each attendee.
// =============================================================================

const usersDocument = {
  // --- Profile & Contact ---
  // User's email (from Firebase Auth or registration form)
  email: 'user@example.com',

  // User's phone number (used as password in this system)
  phone: '+919876543210',

  // --- Registration Days ---
  // Array or object indicating which event days the user is registered for.
  // e.g. [true, true] for Day 1 & Day 2, or { day1: true, day2: true }
  registeredDays: {
    day1: true,
    day2: true,
  },

  // --- Selected Events ---
  // Nested object for Day 1 and Day 2 event selections.
  // Day 1: morning (auto), afternoon (one choice), evening (one choice)
  // Day 2: either CTF or one parallel event (mutually exclusive)
  selectedEvents: {
    day1: {
      morning: 'AI vs Cybersecurity (Panel Discussion)',
      afternoon: 'Idea Vista', // or 'Workshop'
      evening: 'Data Detectives', // or 'Logic Links'
    },
    day2: {
      ctf: true, // FlagHunt 7.0 - when true, otherEvent is null
      otherEvent: null, // e.g. 'Vibathon', 'Workshop', 'Cyber Sentinels', etc.
    },
  },

  // --- Submission Lock ---
  // When true, registration is final. Prevents edits and resubmission.
  // Set on successful submit from review page.
  submissionLocked: true,

  // Optional: timestamp when registration was submitted
  submittedAt: 'Timestamp',
};

/**
 * Schema Summary:
 *
 * users/{uid}
 * ├── email: string
 * ├── phone: string
 * ├── registeredDays: { day1: boolean, day2: boolean }
 * ├── selectedEvents: {
 * │     day1: { morning: string, afternoon: string, evening: string },
 * │     day2: { ctf: boolean, otherEvent: string | null }
 * │   }
 * ├── submissionLocked: boolean
 * └── submittedAt: Timestamp (optional)
 */
