
const admin = require('firebase-admin');
const fs = require('fs');
const csv = require('csv-parser');

// 1. You MUST download your service account key from:
// Firebase Console > Project Settings > Service Accounts > Generate New Private Key
// Save it as 'serviceAccountKey.json' in this folder.
const serviceAccount = require("./serviceAccountKey.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const auth = admin.auth();
const db = admin.firestore();

async function importUsers() {
    const users = [];

    // Read the CSV file
    fs.createReadStream('users_to_import.csv')
        .pipe(csv())
        .on('data', (row) => {
            users.push(row);
        })
        .on('end', async () => {
            console.log('CSV file successfully processed. Starting import...');

            for (const userData of users) {
                try {
                    const { name, email, password, day1, day2 } = userData;

                    // Create user in Firebase Auth
                    const userRecord = await auth.createUser({
                        email: email.trim(),
                        password: password.trim(),
                        displayName: name.trim()
                    });

                    console.log(`Successfully created Auth user: ${userRecord.email}`);

                    // Create corresponding document in Firestore
                    await db.collection('users').doc(userRecord.uid).set({
                        name: name.trim(),
                        email: email.trim(),
                        phone: password.trim(), // Storing phone as password for verification if needed
                        day1: day1.trim().toLowerCase() === 'true',
                        day2: day2.trim().toLowerCase() === 'true',
                        submitted: false,
                        createdAt: admin.firestore.FieldValue.serverTimestamp()
                    });

                    console.log(`Successfully created Firestore doc for: ${email}`);
                } catch (error) {
                    if (error.code === 'auth/email-already-exists') {
                        console.log(`Skipping: ${userData.email} (Already exists in Auth)`);
                    } else {
                        console.error(`Error importing ${userData.email}:`, error.message);
                    }
                }
            }

            console.log('--- Import Complete ---');
            process.exit(0);
        });
}

importUsers();
