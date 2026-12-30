/* Só o que o app usa do Firebase. Gere de novo com: npm run vendor */
export { initializeApp } from 'firebase/app';
export { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithCredential, signOut, connectAuthEmulator } from 'firebase/auth';
export { getFirestore, connectFirestoreEmulator, collection, doc, getDocFromServer, getDocsFromServer, onSnapshot, runTransaction, Bytes } from 'firebase/firestore';
