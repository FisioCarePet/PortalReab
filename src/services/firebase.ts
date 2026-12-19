/**
 * Inicializacao do Firebase do Portal de Gestao Fisio Care Pet.
 * Projeto: portal-fisiocarepet (conta marketing@fisiocarepet.com.br).
 *
 * Por que estas chaves estao no codigo e nao escondidas:
 * no Firebase para Web elas sao publicas por natureza — o proprio SDK as
 * entrega ao navegador de quem abre a pagina. Elas apenas dizem QUAL e o
 * projeto; nao dao acesso a nada. Quem decide o que cada pessoa pode ler
 * e o firestore.rules, que roda no servidor do Google.
 *
 * Se um dia o projeto mudar, da para sobrescrever por variavel de
 * ambiente sem tocar neste arquivo.
 */
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? 'AIzaSyC1oFy9THQkq-jBTybbSeRDXq0gkKPBO4w',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? 'portal-fisiocarepet.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? 'portal-fisiocarepet',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? 'portal-fisiocarepet.firebasestorage.app',
  messagingSenderId: env.VITE_FIREBASE_SENDER_ID ?? '929647836333',
  appId: env.VITE_FIREBASE_APP_ID ?? '1:929647836333:web:3db472568861583c469a24',
};

export const app: FirebaseApp = initializeApp(config);
export const auth: Auth = getAuth(app);
export const db: Firestore = getFirestore(app);
