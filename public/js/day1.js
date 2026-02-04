import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';
import {
  requireAuth,
  fetchUserData,
  canAccessDay1Events,
  validateDay1Slots,
  redirectToDaySelection,
  redirectToDay2Events,
  redirectToReview,
  redirectToLogin,
} from './validation.js';

// DOM Elements
const loadingState = document.getElementById('loadingState');
const eventsForm = document.getElementById('eventsForm');
const morningInput = document.getElementById('morningInput');
const afternoonRadios = document.querySelectorAll('input[name="afternoon"]');
const eveningRadios = document.querySelectorAll('input[name="evening"]');
const errorMessage = document.getElementById('errorMessage');
const nextBtn = document.getElementById('nextBtn');

let day2Registered = false;
let currentUser = null;

/**
 * Transition from loading to content state
 */
function showContent() {
  if (loadingState) loadingState.classList.add('hidden');
  if (eventsForm) eventsForm.classList.remove('hidden');
}

/**
 * Display error with visibility
 */
function showError(message) {
  if (errorMessage) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
  } else {
    alert(message);
  }
}

function hideError() {
  if (errorMessage) {
    errorMessage.textContent = '';
    errorMessage.classList.add('hidden');
  }
}

function setLoading(loading) {
  if (nextBtn) {
    nextBtn.disabled = loading;
    nextBtn.textContent = loading ? 'Saving...' : 'Sync Day 1 Data';
  }
}

/**
 * Prefill selections from Firestore data
 */
function prefillSelections(data) {
  if (!data) return;

  // Morning Slot is now Mandatory


  // Afternoon & Evening Slots (Radios)
  const afternoonValue = data.day1Afternoon;
  const eveningValue = data.day1Evening;

  if (afternoonRadios) {
    afternoonRadios.forEach((radio) => {
      if (radio.value === afternoonValue) radio.checked = true;
    });
  }

  if (eveningRadios) {
    eveningRadios.forEach((radio) => {
      if (radio.value === eveningValue) radio.checked = true;
    });
  }
}

async function saveEvents(uid, morning, afternoon, evening) {
  if (uid === 'admin-dummy') {
    const events = JSON.parse(sessionStorage.getItem('adminEvents') || '{}');
    events.day1Morning = morning;
    events.day1Afternoon = afternoon;
    events.day1Evening = evening;
    sessionStorage.setItem('adminEvents', JSON.stringify(events));
    return;
  }

  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      day1Morning: morning,
      day1Afternoon: afternoon,
      day1Evening: evening,
    },
    { merge: true }
  );
}

// Form Submission Handler
if (eventsForm) {
  eventsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const morningInput = document.getElementById('morningInput');
    const morning = morningInput ? morningInput.value : 'AI vs Cybersecurity (Panel Discussion)';
    const afternoon = document.querySelector('input[name="afternoon"]:checked');
    const evening = document.querySelector('input[name="evening"]:checked');

    const validation = validateDay1Slots(afternoon, evening);
    if (!validation.valid) {
      showError(validation.message);
      return;
    }

    if (!currentUser) {
      redirectToLogin();
      return;
    }

    setLoading(true);

    try {
      await saveEvents(currentUser.uid, morning, afternoon.value, evening.value);
      if (day2Registered) {
        redirectToDay2Events();
      } else {
        redirectToReview();
      }
    } catch (error) {
      console.error('Save Error:', error);
    } finally {
      setLoading(false);
    }
  });
}

// Initial Load & Auth Check
requireAuth(async (user) => {
  currentUser = user;
  try {
    const { exists, data } = await fetchUserData(user.uid);

    // Safeguard: Redirect if data sequence is not allowed for this user
    if (!exists || !canAccessDay1Events(data)) {
      console.warn('Day 1 Access Restricted. Checking redirect sequence.');
      handleAuthRedirect(data || {});
      return;
    }


    day2Registered = Boolean(data.day2);
    // prefillSelections(data); // Disabled as per user request
    showContent();
  } catch (error) {
    console.error('Initialization Error:', error);
    showContent(); // Try to show form anyway

  }
});
