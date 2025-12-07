// firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAOd_tj5A6UG1I8TSK-98cXXqMy051EKD0",
  authDomain: "tarefas-escreveai.firebaseapp.com",
  projectId: "tarefas-escreveai",
  storageBucket: "tarefas-escreveai.firebasestorage.app",
  messagingSenderId: "220025252096",
  appId: "1:220025252096:web:f10835adfebecfab5cebe5",
  measurementId: "G-NETFKMZDBL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : undefined;

export { app, auth, analytics };
