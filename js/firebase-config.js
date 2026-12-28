// firebase-config.js
// Edite somente os valores abaixo com os dados do app Web no Firebase.
// Mantenha os imports CDN; não cole aqui o exemplo npm "from firebase/app".
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyC6cc_hMQWfl-udmD-NICQN1z4jrpKE9tI",
  authDomain: "papelariafutura-lista-escolar.firebaseapp.com",
  projectId: "papelariafutura-lista-escolar",
  storageBucket: "papelariafutura-lista-escolar.firebasestorage.app",
  messagingSenderId: "913199820213",
  appId: "1:913199820213:web:6d0437fa12c5b4756cfdfc"
};
export const firebaseConfigurado =
  !Object.values(firebaseConfig).some(
    (valor) => typeof valor !== "string" || valor.startsWith("CONFIGURE_") || valor.startsWith("configure-"),
  ) && firebaseConfig.projectId !== "papelaria-futura";

const app = initializeApp(firebaseConfig, "papelariafutura-lista-escolar");
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
