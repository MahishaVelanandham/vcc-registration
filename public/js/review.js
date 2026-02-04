import { doc, getDoc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { auth, db } from './firebase.js';
import {
  requireAuth,
  fetchUserData,
  canAccessReview,
  redirectToDay1Events,
  redirectToDay2Events,
  redirectToLogin,
  redirectToSuccess,
} from './validation.js';

const loadingState = document.getElementById('loadingState');
const contentState = document.getElementById('contentState');
const day1Morning = document.getElementById('day1Morning');
const day1Afternoon = document.getElementById('day1Afternoon');
const day1Evening = document.getElementById('day1Evening');

const day2Section = document.getElementById('day2Section');
const day2CTFContainer = document.getElementById('day2CTFContainer');
const day2SlotsContainer = document.getElementById('day2SlotsContainer');
const day2MorningDisplay = document.getElementById('day2Morning');
const day2AfternoonDisplay = document.getElementById('day2Afternoon');
const day2EveningDisplay = document.getElementById('day2Evening');

const errorMessage = document.getElementById('errorMessage');
const submitBtn = document.getElementById('submitBtn');

let isSubmitted = false;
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
  submitBtn.disabled = loading;
  submitBtn.textContent = loading ? 'Submitting...' : 'Confirm & Encrypt Registration';
}

function renderEvents(data) {
  day1Morning.textContent = data.day1Morning || '—';
  day1Afternoon.textContent = data.day1Afternoon || '—';
  day1Evening.textContent = data.day1Evening || '—';

  if (data.day2) {
    day2Section.classList.remove('hidden');
    if (data.day2CTF) {
      day2CTFContainer.classList.remove('hidden');
      day2SlotsContainer.classList.add('hidden');
    } else {
      day2CTFContainer.classList.add('hidden');
      day2SlotsContainer.classList.remove('hidden');
      day2MorningDisplay.textContent = data.day2Morning || '—';
      day2AfternoonDisplay.textContent = data.day2Afternoon || '—';
      day2EveningDisplay.textContent = data.day2Evening || '—';
    }
  } else {
    day2Section.classList.add('hidden');
  }
}

async function lockAndRedirect(uid) {
  if (uid === 'admin-dummy') {
    const events = JSON.parse(sessionStorage.getItem('adminEvents') || '{}');
    events.submitted = true;
    sessionStorage.setItem('adminEvents', JSON.stringify(events));
    return;
  }

  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      submitted: true,
      submittedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

function getRedirectForIncomplete(data) {
  if (data.day1) {
    const hasDay1Events =
      Boolean(data.day1Morning) && Boolean(data.day1Afternoon) && Boolean(data.day1Evening);
    if (!hasDay1Events) return redirectToDay1Events;
  }

  if (data.day2) {
    const hasDay2Event = Boolean(data.day2CTF) || (Boolean(data.day2Morning) && Boolean(data.day2Afternoon) && Boolean(data.day2Evening));
    if (!hasDay2Event) return redirectToDay2Events;
  }

  return null;
}

submitBtn.addEventListener('click', async () => {
  if (isSubmitted) return;

  hideError();

  const user = currentUser;
  if (!user) {
    redirectToLogin();
    return;
  }

  isSubmitted = true;
  setLoading(true);

  try {
    await lockAndRedirect(user.uid);
    redirectToSuccess();
  } catch (error) {
    isSubmitted = false;
    setLoading(false);
    showError('Failed to submit. Please try again.');
  }
});

requireAuth(async (user) => {
  currentUser = user;
  try {
    const { exists, data } = await fetchUserData(user.uid);

    if (!exists) {
      redirectToDay1Events();
      return;
    }

    if (data.submitted) {
      redirectToSuccess();
      return;
    }

    if (!canAccessReview(data)) {
      const redirect = getRedirectForIncomplete(data);
      if (redirect) {
        redirect();
        return;
      }
    }

    renderEvents(data);
    showContent();
  } catch (error) {
    console.error(error);
    showContent();
    showError('Failed to load your registration. Please try again.');
  }
});
