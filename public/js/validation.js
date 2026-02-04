/**
 * Client-side validation for Vel Tech CyberCatalyst 2026
 * Reusable validation functions and auth guards.
 */

import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { auth, db } from './firebase.js';

const LOGIN_URL = '/';
const DAY_SELECTION_URL = '/day-selection';
const DAY1_EVENTS_URL = '/day1-events';
const DAY2_EVENTS_URL = '/day2-events';
const REVIEW_URL = '/review';
const SUCCESS_URL = '/success';
const MEMBER_DETAILS_URL = '/member-details';

// -----------------------------------------------------------------------------
// Auth & Session
// -----------------------------------------------------------------------------

/**
 * Requires user to be logged in. Redirects to login if not authenticated.
 * Handles session expiry - onAuthStateChanged fires when session expires.
 * @param {Function} callback - (user) => void | Promise. Called when user is authenticated.
 * @returns {Function} Unsubscribe function to stop listening.
 */
export function requireAuth(callback) {
  const isAdmin = sessionStorage.getItem('adminSession') === 'true';
  if (isAdmin) {
    const dummyUser = { uid: 'admin-dummy', email: 'admin@veltech.edu.in' };
    // Use a microtask to ensure callback is called after the function returns, matching onAuthStateChanged behavior.
    Promise.resolve().then(() => callback(dummyUser));
    return () => { };
  }

  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      window.location.href = LOGIN_URL;
      return;
    }
    callback(user);
  });
}

/**
 * Gets current auth user. Returns null if not logged in.
 */
export function getAuthUser() {
  return auth.currentUser;
}

// -----------------------------------------------------------------------------
// Firestore Data
// -----------------------------------------------------------------------------

/**
 * Fetches user document from Firestore.
 * @param {string} uid - User ID
 * @returns {Promise<{ exists: boolean, data: object }>}
 */
export async function fetchUserData(uid) {
  if (uid === 'admin-dummy') {
    const adminDays = JSON.parse(sessionStorage.getItem('adminDays') || '{"day1":true,"day2":true}');
    const adminEvents = JSON.parse(sessionStorage.getItem('adminEvents') || '{}');
    return {
      exists: true,
      data: {
        email: 'admin@veltech.edu.in',
        day1: adminDays.day1,
        day2: adminDays.day2,
        ...adminEvents,
        // Ensure all required fields exist for validation guards if not present in adminEvents
        day1Morning: adminEvents.day1Morning || 'AI vs Cybersecurity',
        day1Afternoon: adminEvents.day1Afternoon || 'Idea Vista',
        day1Evening: adminEvents.day1Evening || 'Data Detectives',
      },
    };
  }

  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  return {
    exists: userSnap.exists(),
    data: userSnap.exists() ? userSnap.data() : {},
  };
}

// -----------------------------------------------------------------------------
// Flow Guards (prevent skipping pages)
// -----------------------------------------------------------------------------

/**
 * User can access day-selection if they have at least one registered day.
 */
export function canAccessDaySelection(data) {
  return Boolean(data.day1 || data.day2);
}

/**
 * User can access day1-events if registered for Day 1.
 */
export function canAccessDay1Events(data) {
  return Boolean(data.day1 && data.memberDetails);
}


/**
 * User can access day2-events if registered for Day 2 AND has completed Day 1 events.
 */
export function canAccessDay2Events(data) {
  const hasDay2 = Boolean(data.day2 && data.memberDetails);
  if (!hasDay2) return false;

  // If also registered for Day 1, must complete Day 1 events first.
  if (data.day1) {
    const hasDay1Events =
      Boolean(data.day1Morning) && Boolean(data.day1Afternoon) && Boolean(data.day1Evening);
    if (!hasDay1Events) return false;
  }

  return true;
}


/**
 * User can access review if Day 1 events are complete.
 * If registered for Day 2, Day 2 events must also be complete.
 */
export function canAccessReview(data) {
  const hasDay1 = Boolean(data.day1);
  const hasDay2 = Boolean(data.day2);

  if (hasDay1) {
    const hasDay1Events =
      Boolean(data.day1Morning) && Boolean(data.day1Afternoon) && Boolean(data.day1Evening);
    if (!hasDay1Events) return false;
  }

  if (hasDay2) {
    const hasDay2Event = Boolean(data.day2CTF) || (Boolean(data.day2Morning) && Boolean(data.day2Afternoon) && Boolean(data.day2Evening));
    if (!hasDay2Event) return false;
  }

  return hasDay1 || hasDay2;
}

/**
 * User can access member details if logged in (handled by requireAuth).
 */
export function canAccessMemberDetails(data) {
  return Boolean(data.day1 || data.day2);
}


/**
 * User can access success page if registration is submitted/locked.
 */
export function canAccessSuccess(data) {
  return Boolean(data.submitted);
}

// -----------------------------------------------------------------------------
// Event Selection Validation
// -----------------------------------------------------------------------------

/**
 * Validates Day 1 slots: exactly one selection per slot (afternoon, evening).
 * @param {HTMLInputElement|null} afternoon - Checked afternoon radio
 * @param {HTMLInputElement|null} evening - Checked evening radio
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateDay1Slots(afternoon, evening) {
  if (!afternoon || !evening) {
    return { valid: false, message: 'Please select one option for both afternoon and evening.' };
  }
  return { valid: true };
}

/**
 * Validates Day 2: either CTF OR selection in all required slots, not both, not neither.
 * @param {boolean} ctfSelected
 * @param {HTMLInputElement|null} morning - Checked morning radio
 * @param {HTMLInputElement|null} afternoon - Checked afternoon radio
 * @param {HTMLInputElement|null} evening - Checked evening radio
 * @returns {{ valid: boolean, message?: string }}
 */
export function validateDay2Slots(ctfSelected, morning, afternoon, evening) {
  if (ctfSelected) {
    if (morning || afternoon || evening) {
      return {
        valid: false,
        message: 'CTF and other events are mutually exclusive. Please select only one path.',
      };
    }
    return { valid: true };
  }

  if (!morning || !afternoon || !evening) {
    return {
      valid: false,
      message: 'Please select one option for each parallel slot (Morning, Afternoon, Evening).',
    };
  }
  return { valid: true };
}

// -----------------------------------------------------------------------------
// Redirect Helpers
// -----------------------------------------------------------------------------

export function redirectToLogin() {
  window.location.href = LOGIN_URL;
}

export function redirectToDaySelection() {
  window.location.href = DAY_SELECTION_URL;
}

export function redirectToDay1Events() {
  window.location.href = DAY1_EVENTS_URL;
}

export function redirectToDay2Events() {
  window.location.href = DAY2_EVENTS_URL;
}

export function redirectToReview() {
  window.location.href = REVIEW_URL;
}

export function redirectToSuccess() {
  window.location.href = SUCCESS_URL;
}

export function redirectToMemberDetails() {
  window.location.href = MEMBER_DETAILS_URL;
}


/**
 * Intelligent redirect based on user registration data.
 * Skips day-selection if we already know their track.
 */
export function handleAuthRedirect(data) {
  if (data.submitted) {
    redirectToSuccess();
    return;
  }

  // If member details are missing, always go there first
  if (!data.memberDetails) {
    redirectToMemberDetails();
    return;
  }

  if (data.day1) {
    redirectToDay1Events();
    return;
  }

  if (data.day2) {
    redirectToDay2Events();
    return;
  }

  // Fallback
  redirectToDaySelection();
}


