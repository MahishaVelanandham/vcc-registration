import { doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { auth, db } from './firebase.js';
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

const loadingState = document.getElementById('loadingState');
const eventsForm = document.getElementById('eventsForm');
const morningCheckbox = document.querySelector('input[name="morning"]');
const afternoonRadios = document.querySelectorAll('input[name="afternoon"]');
const eveningRadios = document.querySelectorAll('input[name="evening"]');
const errorMessage = document.getElementById('errorMessage');
const nextBtn = document.getElementById('nextBtn');
let day2Registered = false;
let currentUser = null;

function showContent() {
  loadingState.classList.add('hidden');
  eventsForm.classList.remove('hidden');
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
}

function hideError() {
  errorMessage.textContent = '';
  errorMessage.classList.add('hidden');
}

function setLoading(loading) {
  nextBtn.disabled = loading;
  nextBtn.textContent = loading ? 'Saving...' : 'Sync Day 1 Data';
}

function prefillSelections(data) {
  if (data.day1Morning) {
    morningCheckbox.checked = true;
  }

  const afternoon = data.day1Afternoon;
  const evening = data.day1Evening;

  afternoonRadios.forEach((radio) => {
    if (radio.value === afternoon) radio.checked = true;
  });
  eveningRadios.forEach((radio) => {
    if (radio.value === evening) radio.checked = true;
  });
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

eventsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();

  const morning = morningCheckbox.checked ? morningCheckbox.value : null;
  const afternoon = document.querySelector('input[name="afternoon"]:checked');
  const evening = document.querySelector('input[name="evening"]:checked');

  const validation = validateDay1Slots(afternoon, evening);
  if (!validation.valid) {
    showError(validation.message);
    return;
  }

  const user = currentUser;
  if (!user) {
    redirectToLogin();
    return;
  }

  setLoading(true);

  try {
    await saveEvents(user.uid, morning, afternoon.value, evening.value);
    if (day2Registered) {
      redirectToDay2Events();
    } else {
      redirectToReview();
    }
  } catch (error) {
    console.error(error);
    showError('Failed to save your selection. Please try again.');
  } finally {
    setLoading(false);
  }
});

requireAuth(async (user) => {
  currentUser = user;
  try {
    const { exists, data } = await fetchUserData(user.uid);

    if (!exists || !canAccessDay1Events(data)) {
      redirectToDaySelection();
      return;
    }

    day2Registered = Boolean(data.day2);
    prefillSelections(data);
    showContent();
  } catch (error) {
    showContent();
    showError('Failed to load your registration. Please try again.');
  }
});
