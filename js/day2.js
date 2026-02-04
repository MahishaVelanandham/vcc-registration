import { doc, getDoc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { auth, db } from './firebase.js';
import {
  requireAuth,
  fetchUserData,
  canAccessDay2Events,
  validateDay2Slots,
  redirectToDay1Events,
  redirectToReview,
  redirectToLogin,
} from './validation.js';

const loadingState = document.getElementById('loadingState');
const eventsForm = document.getElementById('eventsForm');
const ctfCheckbox = document.getElementById('ctfCheckbox');
const ctfLabel = document.getElementById('ctfLabel');
const otherEventRadios = document.querySelectorAll('.other-event-radio');
const otherEventsGroup = document.getElementById('otherEventsGroup');
const errorMessage = document.getElementById('errorMessage');
const nextBtn = document.getElementById('nextBtn');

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
  nextBtn.textContent = loading ? 'Saving...' : 'Sync Day 2 Data';
}

function applyConflictRules() {
  const ctfChecked = ctfCheckbox.checked;
  const morningSelected = document.querySelector('input[name="morning"]:checked');
  const afternoonSelected = document.querySelector('input[name="afternoon"]:checked');
  const eveningSelected = document.querySelector('input[name="evening"]:checked');

  if (ctfChecked) {
    otherEventRadios.forEach((radio) => {
      radio.checked = false;
      radio.disabled = true;
    });
    otherEventsGroup.classList.add('opacity-50', 'pointer-events-none');
  } else {
    otherEventRadios.forEach((radio) => {
      radio.disabled = false;
    });
    otherEventsGroup.classList.remove('opacity-50', 'pointer-events-none');
  }

  if (morningSelected || afternoonSelected || eveningSelected) {
    ctfCheckbox.checked = false;
    ctfCheckbox.disabled = true;
    ctfLabel.classList.add('opacity-50', 'pointer-events-none');
  } else {
    ctfCheckbox.disabled = false;
    ctfLabel.classList.remove('opacity-50', 'pointer-events-none');
  }
}

function prefillSelections(data) {
  if (data.day2CTF) {
    ctfCheckbox.checked = true;
  } else {
    if (data.day2Morning) {
      const radio = document.querySelector(`input[name="morning"][value="${data.day2Morning}"]`);
      if (radio) radio.checked = true;
    }
    if (data.day2Afternoon) {
      const radio = document.querySelector(`input[name="afternoon"][value="${data.day2Afternoon}"]`);
      if (radio) radio.checked = true;
    }
    if (data.day2Evening) {
      const radio = document.querySelector(`input[name="evening"][value="${data.day2Evening}"]`);
      if (radio) radio.checked = true;
    }
  }
  applyConflictRules();
}

async function saveEvents(uid, ctfSelected, morning, afternoon, evening) {
  if (uid === 'admin-dummy') {
    const events = JSON.parse(sessionStorage.getItem('adminEvents') || '{}');
    events.day2CTF = ctfSelected;
    events.day2Morning = ctfSelected ? null : morning;
    events.day2Afternoon = ctfSelected ? null : afternoon;
    events.day2Evening = ctfSelected ? null : evening;
    sessionStorage.setItem('adminEvents', JSON.stringify(events));
    return;
  }

  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      day2CTF: ctfSelected,
      day2Morning: ctfSelected ? null : morning,
      day2Afternoon: ctfSelected ? null : afternoon,
      day2Evening: ctfSelected ? null : evening,
    },
    { merge: true }
  );
}

ctfCheckbox.addEventListener('change', applyConflictRules);

otherEventRadios.forEach((radio) => {
  radio.addEventListener('change', applyConflictRules);
});

eventsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();

  const ctfChecked = ctfCheckbox.checked;
  const morningSelected = document.querySelector('input[name="morning"]:checked');
  const afternoonSelected = document.querySelector('input[name="afternoon"]:checked');
  const eveningSelected = document.querySelector('input[name="evening"]:checked');

  const validation = validateDay2Slots(ctfChecked, morningSelected, afternoonSelected, eveningSelected);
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
    await saveEvents(
      user.uid,
      ctfChecked,
      morningSelected ? morningSelected.value : null,
      afternoonSelected ? afternoonSelected.value : null,
      eveningSelected ? eveningSelected.value : null
    );
    redirectToReview();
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

    if (!exists || !canAccessDay2Events(data)) {
      redirectToDay1Events();
      return;
    }

    prefillSelections(data);
    applyConflictRules();
    showContent();
  } catch (error) {
    showContent();
    showError('Failed to load your registration. Please try again.');
  }
});
