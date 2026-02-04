import { requireAuth, fetchUserData, canAccessSuccess, redirectToReview, redirectToDaySelection } from './validation.js';

const loadingState = document.getElementById('loadingState');
const contentState = document.getElementById('contentState');
const day1Morning = document.getElementById('day1Morning');
const day1Afternoon = document.getElementById('day1Afternoon');
const day1Evening = document.getElementById('day1Evening');

const day2Section = document.getElementById('day2Section');
const day2Date = document.getElementById('day2Date');
const day2CTFContainer = document.getElementById('day2CTFContainer');
const day2SlotsContainer = document.getElementById('day2SlotsContainer');
const day2MorningDisplay = document.getElementById('day2Morning');
const day2AfternoonDisplay = document.getElementById('day2Afternoon');
const day2EveningDisplay = document.getElementById('day2Evening');

function showContent() {
  loadingState.classList.add('hidden');
  contentState.classList.remove('hidden');
}

function renderEvents(data) {
  day1Morning.textContent = data.day1Morning || '—';
  day1Afternoon.textContent = data.day1Afternoon || '—';
  day1Evening.textContent = data.day1Evening || '—';

  if (data.day2) {
    day2Section.classList.remove('hidden');
    day2Date.classList.remove('hidden');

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
    day2Date.classList.add('hidden');
  }
}

requireAuth(async (user) => {
  try {
    const { exists, data } = await fetchUserData(user.uid);

    if (!exists) {
      redirectToDaySelection();
      return;
    }

    if (!canAccessSuccess(data)) {
      redirectToReview();
      return;
    }

    renderEvents(data);
    showContent();
  } catch (error) {
    showContent();
  }
});
