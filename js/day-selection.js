import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';
import { requireAuth, fetchUserData, redirectToDay1Events, redirectToDay2Events } from './validation.js';

const loadingState = document.getElementById('loadingState');
const contentState = document.getElementById('contentState');
const daySelectionForm = document.getElementById('daySelectionForm');
const continueBtn = document.getElementById('continueBtn');
const errorMessage = document.getElementById('errorMessage');

let currentUser = null;

function showContent() {
  loadingState.classList.add('hidden');
  contentState.classList.remove('hidden');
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
  continueBtn.disabled = loading;
  continueBtn.textContent = loading ? 'Saving...' : 'Continue';
}

function prefillSelections(data) {
  if (data.day1 && data.day2) {
    document.querySelector('input[value="both"]').checked = true;
  } else if (data.day1) {
    document.querySelector('input[value="day1"]').checked = true;
  } else if (data.day2) {
    document.querySelector('input[value="day2"]').checked = true;
  }
}

async function saveSelection(uid, attendance) {
  const day1 = attendance === 'both' || attendance === 'day1';
  const day2 = attendance === 'both' || attendance === 'day2';

  if (uid === 'admin-dummy') {
    sessionStorage.setItem('adminDays', JSON.stringify({ day1, day2 }));
    return;
  }

  const userRef = doc(db, 'users', uid);
  await setDoc(userRef, { day1, day2 }, { merge: true });
}

const handleSelection = async (value) => {
  // Fallback to dummy admin if auth hasn't finished yet but session exists
  const uid = currentUser ? currentUser.uid :
    (sessionStorage.getItem('adminSession') === 'true' ? 'admin-dummy' : null);

  if (!uid) {
    showError('Session initializing... please wait a second.');
    return;
  }

  setLoading(true);
  try {
    await saveSelection(uid, value);

    // Explicit connection mapping:
    if (value === 'both' || value === 'day1') {
      redirectToDay1Events();
    } else if (value === 'day2') {
      redirectToDay2Events();
    }
  } catch (error) {
    showError('Failed to save selection. Please try again.');
    setLoading(false);
  }
};

daySelectionForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const selection = document.querySelector('input[name="attendance"]:checked');
  if (selection) {
    handleSelection(selection.value);
  } else {
    showError('Please select an option to continue.');
  }
});

// Immediately jump to next page when a choice is clicked
document.querySelectorAll('input[name="attendance"]').forEach(radio => {
  radio.addEventListener('change', () => {
    if (radio.checked) {
      handleSelection(radio.value);
    }
  });
});

requireAuth(async (user) => {
  currentUser = user;
  try {
    const { exists, data } = await fetchUserData(user.uid);
    if (exists) {
      prefillSelections(data);
    }
    showContent();
  } catch (error) {
    showContent();
  }
});

