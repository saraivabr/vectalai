import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAOd_tj5A6UG1I8TSK-98cXXqMy051EKD0",
  authDomain: "tarefas-escreveai.firebaseapp.com",
  projectId: "tarefas-escreveai",
  storageBucket: "tarefas-escreveai.firebasestorage.app",
  messagingSenderId: "220025252096",
  appId: "1:220025252096:web:f10835adfebecfab5cebe5",
  measurementId: "G-NETFKMZDBL"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, getDoc, setDoc };
