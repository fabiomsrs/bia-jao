import "server-only";

import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

/**
 * Admin SDK — só roda no servidor.
 *
 * O `import "server-only"` é a garantia mecânica disso: se algum módulo `'use client'`
 * importar este arquivo (direta ou transitivamente), o build QUEBRA em vez de vazar a
 * service account para o bundle do navegador.
 *
 * A inicialização é preguiçosa de propósito. Se ela acontecesse no topo do módulo, o
 * `next build` explodiria ao coletar dados das páginas em ambientes sem credencial.
 */

let cached: Firestore | null = null;

function criarApp(): App {
  // Emulador local: nenhuma credencial é necessária, e o Admin SDK desvia sozinho para
  // 127.0.0.1 assim que FIRESTORE_EMULATOR_HOST existe. Só o projectId importa, e o
  // prefixo `demo-` é o que dispensa login no CLI do Firebase.
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID ?? "demo-bia-jao",
    });
  }

  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!b64) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_KEY não definida. Veja a seção Variáveis de ambiente no README.",
    );
  }

  // O JSON vai em base64 porque o `private_key` contém `\n` literais, que o `cert()`
  // não desescapa a partir de uma env var comum — é a origem do erro de PEM inválido.
  let json: object;
  try {
    json = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  } catch {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_KEY não é um JSON em base64 válido. " +
        "Gere com: base64 -i serviceAccount.json | pbcopy",
    );
  }

  return initializeApp({ credential: cert(json) });
}

export function getDb(): Firestore {
  if (!cached) {
    const app = getApps().length > 0 ? getApps()[0]! : criarApp();
    cached = getFirestore(app);
  }
  return cached;
}
