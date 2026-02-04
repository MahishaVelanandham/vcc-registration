import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js';

const firebaseConfig = {
  apiKey: "AIzaSyDbDZNOxXIpGPEEKfYyrhZOSOzMlq7MYNo",
  authDomain: "vcc-event-registration.firebaseapp.com",
  projectId: "vcc-event-registration",
  storageBucket: "vcc-event-registration.firebasestorage.app",
  messagingSenderId: "1088577536033",
  appId: "1:1088577536033:web:7bc1b19698adca6e11e360",
  measurementId: "G-7MX8D5DX29"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const analytics = getAnalytics(app);

