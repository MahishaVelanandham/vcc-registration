import { requireAuth, fetchUserData, canAccessSuccess, redirectToReview, redirectToDaySelection } from './validation.js';

const loadingState = document.getElementById('loadingState');
const contentState = document.getElementById('contentState');

function showContent() {
  if (loadingState) loadingState.classList.add('hidden');
  if (contentState) contentState.classList.remove('hidden');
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

    // Since the user requested not to show event details, 
    // we just show the success message directly after auth/guard check.
    showContent();
  } catch (error) {
    showContent();
  }
});
