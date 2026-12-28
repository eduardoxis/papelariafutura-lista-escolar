// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "CONFIGURE_NOVA_API_KEY",
  authDomain: "configure-papelariafutura-lista-escolar.firebaseapp.com",
  projectId: "configure-papelariafutura-lista-escolar",
  storageBucket: "configure-papelariafutura-lista-escolar.firebasestorage.app",
  messagingSenderId: "CONFIGURE_MESSAGING_SENDER_ID",
  appId: "CONFIGURE_WEB_APP_ID",
};

export const firebaseConfigurado =
  !Object.values(firebaseConfig).some((valor) => valor.startsWith("CONFIGURE_")) &&
  firebaseConfig.projectId !== "papelaria-futura";

const app = initializeApp(firebaseConfig, "papelariafutura-lista-escolar");
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
