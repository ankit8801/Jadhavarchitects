import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function runInventory() {
  console.log('=== FIREBASE LIVE INVENTORY REPORT (READ-ONLY) ===\n');
  console.log(`Project ID: ${firebaseConfig.projectId}`);
  console.log(`Storage Bucket: ${firebaseConfig.storageBucket}\n`);

  // 1. Projects
  console.log('--- 1. PROJECTS COLLECTION ---');
  try {
    const projectsCol = collection(db, 'projects');
    const snapshot = await getDocs(projectsCol);
    console.log(`Total Project Documents: ${snapshot.size}`);

    const projectData = [];
    const storageUrls = new Set();
    const fieldFrequency = {};
    let legacyPhilosophyDescCount = { philosophy: 0, description: 0, both: 0, neither: 0 };
    let imageArrayTypes = { stringUrls: 0, objects: 0, mixed: 0, empty: 0 };

    snapshot.forEach(docSnap => {
      const id = docSnap.id;
      const data = docSnap.data();

      // Collect field names
      Object.keys(data).forEach(k => {
        fieldFrequency[k] = (fieldFrequency[k] || 0) + 1;
      });

      // Check philosophy vs description
      const hasPhil = !!data.philosophy;
      const hasDesc = !!data.description;
      if (hasPhil && hasDesc) legacyPhilosophyDescCount.both++;
      else if (hasPhil) legacyPhilosophyDescCount.philosophy++;
      else if (hasDesc) legacyPhilosophyDescCount.description++;
      else legacyPhilosophyDescCount.neither++;

      // Check images
      if (data.mainImage && typeof data.mainImage === 'string') {
        storageUrls.add(data.mainImage);
      }
      if (Array.isArray(data.images)) {
        if (data.images.length === 0) {
          imageArrayTypes.empty++;
        } else {
          let hasStr = false;
          let hasObj = false;
          data.images.forEach(img => {
            if (typeof img === 'string') {
              hasStr = true;
              storageUrls.add(img);
            } else if (img && typeof img === 'object') {
              hasObj = true;
              if (img.url) storageUrls.add(img.url);
            }
          });
          if (hasStr && hasObj) imageArrayTypes.mixed++;
          else if (hasStr) imageArrayTypes.stringUrls++;
          else if (hasObj) imageArrayTypes.objects++;
        }
      }

      projectData.push({
        id,
        title: data.title || '(untitled)',
        hasMainImage: !!data.mainImage,
        imageCount: Array.isArray(data.images) ? data.images.length : 0,
        createdAt: data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate().toISOString() : data.createdAt) : null,
        updatedAt: data.updatedAt ? (data.updatedAt.toDate ? data.updatedAt.toDate().toISOString() : data.updatedAt) : null,
        splineUrl: data.splineUrl || null,
        modelUrl: data.modelUrl || null
      });
    });

    console.log('\nField Presence Frequency Across Projects:');
    console.table(fieldFrequency);

    console.log('\nLegacy Philosophy / Description Breakdown:');
    console.log(legacyPhilosophyDescCount);

    console.log('\nImages Array Format Breakdown:');
    console.log(imageArrayTypes);

    console.log('\nProjects List:');
    console.table(projectData);

    console.log(`\nUnique Media URLs referenced in Projects: ${storageUrls.size}`);
    const r2Candidates = Array.from(storageUrls).filter(u => u.includes('firebasestorage.googleapis.com'));
    console.log(`Firebase Storage URLs to migrate to R2: ${r2Candidates.length}`);
    if (r2Candidates.length > 0) {
      console.log('Sample Firebase Storage URLs:');
      r2Candidates.slice(0, 5).forEach(u => console.log('  -', u));
    }
  } catch (err) {
    console.error('Error reading projects collection:', err.message);
  }

  // 2. Settings
  console.log('\n--- 2. SETTINGS COLLECTION ---');
  try {
    const settingsCol = collection(db, 'settings');
    const snapshot = await getDocs(settingsCol);
    console.log(`Total Settings Documents: ${snapshot.size}`);
    snapshot.forEach(docSnap => {
      console.log(`Setting Document ID: [${docSnap.id}]`);
      const keys = Object.keys(docSnap.data());
      console.log('Keys in setting:', keys);
    });
  } catch (err) {
    console.error('Error reading settings collection:', err.message);
  }

  // 3. Contacts
  console.log('\n--- 3. CONTACTS COLLECTION ---');
  try {
    const contactsCol = collection(db, 'contacts');
    const snapshot = await getDocs(contactsCol);
    console.log(`Total Contacts Documents: ${snapshot.size}`);
  } catch (err) {
    console.log(`Contacts read result: ${err.code || err.message}`);
    console.log('(Expected: contacts read requires admin auth under current firestore.rules)');
  }

  console.log('\n=== INVENTORY COMPLETE ===');
  process.exit(0);
}

runInventory().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
