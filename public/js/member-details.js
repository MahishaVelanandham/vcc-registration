import { doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { db } from './firebase.js';
import {
    requireAuth,
    fetchUserData,
    handleAuthRedirect,
    redirectToLogin
} from './validation.js';

// DOM Elements
const loadingState = document.getElementById('loadingState');
const memberForm = document.getElementById('memberForm');
const teamSizeRadios = document.getElementsByName('teamSize');
const member2Section = document.getElementById('member2Section');
const submitBtn = document.getElementById('submitBtn');
const errorMessage = document.getElementById('errorMessage');

// Member 1 fields
const m1_name = document.getElementById('m1_name');
const m1_email = document.getElementById('m1_email');
const m1_dept = document.getElementById('m1_dept');
const m1_college = document.getElementById('m1_college');
const m1_city = document.getElementById('m1_city');
const m1_state = document.getElementById('m1_state');
const m1_whatsapp = document.getElementById('m1_whatsapp');

// Member 2 fields
const m2_name = document.getElementById('m2_name');
const m2_email = document.getElementById('m2_email');
const m2_dept = document.getElementById('m2_dept');
const m2_college = document.getElementById('m2_college');
const m2_city = document.getElementById('m2_city');
const m2_state = document.getElementById('m2_state');
const m2_whatsapp = document.getElementById('m2_whatsapp');

let currentUser = null;
let currentDayData = null;

/**
 * Handle team size toggle
 */
function updateTeamSizeUI() {
    const size = document.querySelector('input[name="teamSize"]:checked').value;
    const isTeam = size === '2';

    if (isTeam) {
        member2Section.classList.remove('opacity-30', 'grayscale', 'pointer-events-none');
        // Add required attributes to Member 2 fields
        [m2_name, m2_email, m2_dept, m2_college, m2_city, m2_state, m2_whatsapp].forEach(el => el.required = true);
    } else {
        member2Section.classList.add('opacity-30', 'grayscale', 'pointer-events-none');
        // Remove required attributes from Member 2 fields
        [m2_name, m2_email, m2_dept, m2_college, m2_city, m2_state, m2_whatsapp].forEach(el => el.required = false);
    }
}

teamSizeRadios.forEach(radio => {
    radio.addEventListener('change', updateTeamSizeUI);
});

function showContent() {
    loadingState.classList.add('hidden');
    memberForm.classList.remove('hidden');
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
}

/**
 * Main form submission
 */
memberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    if (!currentUser) {
        redirectToLogin();
        return;
    }

    const teamSize = document.querySelector('input[name="teamSize"]:checked').value;

    const memberDetails = {
        teamSize: parseInt(teamSize),
        member1: {
            name: m1_name.value,
            email: m1_email.value,
            department: m1_dept.value,
            college: m1_college.value,
            city: m1_city.value,
            state: m1_state.value,
            whatsapp: m1_whatsapp.value
        }
    };

    if (teamSize === '2') {
        memberDetails.member2 = {
            name: m2_name.value,
            email: m2_email.value,
            department: m2_dept.value,
            college: m2_college.value,
            city: m2_city.value,
            state: m2_state.value,
            whatsapp: m2_whatsapp.value
        };
    }

    submitBtn.disabled = true;
    submitBtn.textContent = '[ ENCRYPTING DATA... ]';

    try {
        const userRef = doc(db, 'users', currentUser.uid);
        await setDoc(userRef, { memberDetails }, { merge: true });

        // Use intelligent redirect to go to next step
        const freshData = { ...currentDayData, memberDetails };
        handleAuthRedirect(freshData);
    } catch (err) {
        console.error('Save error:', err);
        showError('Data encryption failed. Please check your link connection.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Secure Unit Identity';
    }
});

// Initialize Auth
requireAuth(async (user) => {
    currentUser = user;
    try {
        const { exists, data } = await fetchUserData(user.uid);
        if (!exists) {
            redirectToLogin();
            return;
        }

        currentDayData = data;

        // If details already exist, pre-fill them (optional)
        if (data.memberDetails) {
            const md = data.memberDetails;
            document.querySelector(`input[name="teamSize"][value="${md.teamSize}"]`).checked = true;
            updateTeamSizeUI();

            m1_name.value = md.member1.name || '';
            m1_dept.value = md.member1.department || '';
            m1_college.value = md.member1.college || '';
            m1_city.value = md.member1.city || '';
            m1_state.value = md.member1.state || '';

            if (md.teamSize === 2 && md.member2) {
                m2_name.value = md.member2.name || '';
                m2_email.value = md.member2.email || '';
                m2_dept.value = md.member2.department || '';
                m2_college.value = md.member2.college || '';
                m2_city.value = md.member2.city || '';
                m2_state.value = md.member2.state || '';
                m2_whatsapp.value = md.member2.whatsapp || '';
            }
        }

        // Set defaults from auth/import record
        m1_email.value = user.email;
        m1_whatsapp.value = data.phone || ''; // Data imported via phone field

        showContent();
    } catch (err) {
        console.error('Initial load error:', err);
        showContent();
        showError('Identity module failed to sync. Manual override required.');
    }
});
