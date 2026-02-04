import { onAuthStateChanged, signInWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { auth } from './firebase.js';
import { redirectToDaySelection, handleAuthRedirect, fetchUserData } from './validation.js';

const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const loginBtn = document.getElementById('loginBtn');
const errorMessage = document.getElementById('errorMessage');

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-credential': 'Invalid email or phone number. Please check your credentials.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect phone number. Please try again.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/user-disabled': 'This account has been disabled.',
};

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
}

function hideError() {
  errorMessage.textContent = '';
  errorMessage.classList.add('hidden');
}

function setLoading(loading) {
  loginBtn.disabled = loading;
  loginBtn.textContent = loading ? 'Signing in...' : 'Login';
}

onAuthStateChanged(auth, async (user) => {
  if (user) {
    const { data } = await fetchUserData(user.uid);
    handleAuthRedirect(data);
  }
});

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showError('Please enter both email and phone number.');
    return;
  }

  // --- Start Admin Dummy Credentials ---
  if (email === 'admin@veltech.edu.in' && password === 'admin123') {
    sessionStorage.setItem('adminSession', 'true');
    sessionStorage.removeItem('adminDays');
    sessionStorage.removeItem('adminEvents');
    redirectToDaySelection();
    return;
  }
  // --- End Admin Dummy Credentials ---

  setLoading(true);

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const { data } = await fetchUserData(userCredential.user.uid);
    handleAuthRedirect(data);
  } catch (error) {
    const message = AUTH_ERROR_MESSAGES[error.code] || error.message || 'Login failed. Please try again.';
    showError(message);
  } finally {
    setLoading(false);
  }
});

