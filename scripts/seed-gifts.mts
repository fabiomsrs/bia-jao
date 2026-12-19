/**
 * Popula `gifts` a partir de `data/gifts.json`.
 *
 * Rodar: npm run seed   (que passa --env-file=.env.local)
 *
 * IDEMPOTENTE por construção: cada item é criado só se o documento ainda não existir.
 * Assim rodar de novo depois de já haver reservas não apaga nada — que é justamente
 * o motivo de o seed não usar `set()` direto.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

import { slug } from "../lib/slug.ts";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARQUIVO = resolve(AQUI, "..", "data", "gifts.json");

type ItemDoArquivo = { nome: string; descricao?: string };

const LIVRE = { liberado: true, guestId: "", nome: "", ts: 0 };

function carregarItens(): ItemDoArquivo[] {
  const bruto = JSON.parse(readFileSync(ARQUIVO, "utf8")) as ItemDoArquivo[];
  if (!Array.isArray(bruto)) throw new Error("data/gifts.json precisa ser uma lista.");

  for (const item of bruto) {
    if (typeof item?.nome !== "string" || item.nome.trim().length === 0) {
      throw new Error(`Item sem "nome" em data/gifts.json: ${JSON.stringify(item)}`);
    }
  }
  return bruto;
}

function iniciar() {
  // O aviso é de propósito: sem ele, semear o banco errado passaria despercebido.
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    console.log(`Emulador local: ${process.env.FIRESTORE_EMULATOR_HOST}`);
    const app =
      getApps()[0] ??
      initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID ?? "demo-bia-jao" });
    return getFirestore(app);
  }

  console.log("Firestore na nuvem (credencial de service account).");

  const b64 = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!b64) {
    throw new Error(
      "FIREBASE_SERVICE_ACCOUNT_KEY não definida. Veja a seção Variáveis de ambiente no README.",
    );
  }

  const json = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  const app = getApps()[0] ?? initializeApp({ credential: cert(json) });
  return getFirestore(app);
}

async function main() {
  const itens = carregarItens();
  const db = iniciar();

  let criados = 0;
  const pulados: string[] = [];

  for (const [indice, item] of itens.entries()) {
    const id = slug(item.nome);
    const ref = db.collection("gifts").doc(id);

    if ((await ref.get()).exists) {
      pulados.push(id);
      continue;
    }

    await ref.set({
      nome: item.nome.trim(),
      descricao: (item.descricao ?? "").trim(),
      ordem: (indice + 1) * 10,
      ativo: true,
      reserva: LIVRE,
    });
    criados += 1;
  }

  console.log(`${criados} presente(s) criado(s).`);
  if (pulados.length > 0) {
    console.log(`${pulados.length} já existia(m) e foi(ram) preservado(s): ${pulados.join(", ")}`);
  }
}

main().catch((erro: unknown) => {
  console.error(erro instanceof Error ? erro.message : erro);
  process.exit(1);
});
