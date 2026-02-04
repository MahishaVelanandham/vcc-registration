
const admin = require('firebase-admin');
const fs = require('fs');
const { Parser } = require('json2csv');

// 1. Ensure you have your serviceAccountKey.json in this folder
const serviceAccount = require("./serviceAccountKey.json");

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function exportRegistrations() {
    try {
        console.log('--- Starting Export Protocol ---');
        console.log('Fetching registration data from Firestore...');

        const usersSnapshot = await db.collection('users').get();

        if (usersSnapshot.empty) {
            console.log('No registered users found.');
            return;
        }

        const registrationData = [];

        usersSnapshot.forEach(doc => {
            const data = doc.data();

            const md = data.memberDetails || {};
            const m1 = md.member1 || {};
            const m2 = md.member2 || {};

            // Format the data for the spreadsheet
            registrationData.push({
                Admin_Email: data.email || 'N/A',
                Team_Size: md.teamSize || '1',

                // Member 1
                M1_Name: m1.name || data.name || 'N/A',
                M1_Email: m1.email || data.email || 'N/A',
                M1_Dept: m1.department || '—',
                M1_College: m1.college || '—',
                M1_City: m1.city || '—',
                M1_State: m1.state || '—',
                M1_WhatsApp: m1.whatsapp || data.phone || '—',

                // Member 2
                M2_Name: m2.name || '—',
                M2_Email: m2.email || '—',
                M2_Dept: m2.department || '—',
                M2_College: m2.college || '—',
                M2_City: m2.city || '—',
                M2_State: m2.state || '—',
                M2_WhatsApp: m2.whatsapp || '—',

                Day1_Morning: data.day1Morning || '—',
                Day1_Afternoon: data.day1Afternoon || '—',
                Day1_Evening: data.day1Evening || '—',
                Day2_Path: data.day2CTF ? 'FlagHunt 7.0 (CTF)' : 'Parallel Streams',
                Day2_Morning: data.day2Morning || '—',
                Day2_Afternoon: data.day2Afternoon || '—',
                Day2_Evening: data.day2Evening || '—',
                Submitted: data.submitted ? 'YES' : 'NO',
                Registered_On: data.submittedAt ? data.submittedAt.toDate().toLocaleString() : 'N/A'
            });

        });

        // Convert to CSV
        const fields = [
            'Admin_Email', 'Team_Size',
            'M1_Name', 'M1_Email', 'M1_Dept', 'M1_College', 'M1_City', 'M1_State', 'M1_WhatsApp',
            'M2_Name', 'M2_Email', 'M2_Dept', 'M2_College', 'M2_City', 'M2_State', 'M2_WhatsApp',
            'Day1_Morning', 'Day1_Afternoon', 'Day1_Evening',
            'Day2_Path', 'Day2_Morning', 'Day2_Afternoon', 'Day2_Evening',
            'Submitted', 'Registered_On'
        ];

        const json2csvParser = new Parser({ fields });
        const csv = json2csvParser.parse(registrationData);

        // Save to file
        const fileName = `registrations_export_${new Date().toISOString().split('T')[0]}.csv`;
        fs.writeFileSync(fileName, csv);

        console.log('-------------------------------');
        console.log(`EXPORT SUCCESSFUL!`);
        console.log(`File saved as: ${fileName}`);
        console.log('You can now open this file in Excel or Google Sheets.');
        console.log('-------------------------------');

    } catch (error) {
        console.error('EXPORT FAILED:', error.message);
    } finally {
        process.exit(0);
    }
}

exportRegistrations();
