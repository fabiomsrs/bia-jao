"use client";

import { getApp, getApps, initializeApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";

/**
 * Client SDK — usado APENAS para ler a lista de presentes (leitura pública).
 * Toda escrita passa por Server Actions; ver actions/*.ts.
 *
 * A inicialização é preguiçosa: módulos `'use client'` também executam durante o SSR,
 * então inicializar no topo do arquivo rodaria `initializeApp` no servidor também.
 * Chamar dentro de `useEffect` evita isso e evita a dupla-init do HMR em dev.
 */

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let cached: Firestore | null = null;

export function getClientDb(): Firestore {
  if (!cached) {
    const app = getApps().length > 0 ? getApp() : initializeApp(config);
    const db = getFirestore(app);

    // Em dev o app aponta para o emulador local (ver .env.development.local no README).
    // `connectFirestoreEmulator` só pode ser chamado uma vez por instância — como o
    // resultado fica em `cached`, chamar de novo lançaria erro.
    const emulador = process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_HOST;
    if (emulador) {
      const [host, porta] = emulador.split(":");
      connectFirestoreEmulator(db, host, Number(porta ?? 8080));
    }

    cached = db;
  }
  return cached;
}

/** A lista tem ~30 itens: ler tudo e ordenar no cliente evita um índice composto. */
export const COLECAO_PRESENTES = "gifts";
