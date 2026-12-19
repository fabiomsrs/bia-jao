import { redirect } from "next/navigation";

import { FormLogin } from "@/app/admin/login/FormLogin";
import { temSessaoAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginAdmin() {
  if (await temSessaoAdmin()) redirect("/admin");

  return (
    <main className="mx-auto w-full max-w-sm px-5 py-16">
      <h1 className="text-center text-2xl font-semibold tracking-tight text-tinta-900">
        Painel do chá
      </h1>
      <p className="mt-2 text-center text-sm text-tinta-700">
        Área do casal — quem confirmou e o que já foi reservado.
      </p>

      <div className="mt-8 rounded-2xl border border-areia-200 bg-white p-5 shadow-sm">
        <FormLogin />
      </div>
    </main>
  );
}
