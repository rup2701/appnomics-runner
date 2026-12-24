import { redirect } from "next/navigation";
import { SignInForm } from "@/components/admin/forms";
import { getSite } from "@/lib/data";
import { isOwner } from "@/lib/session";
import { signIn } from "../actions";

export default async function SignIn() {
  if (await isOwner()) redirect("/admin");
  const site = await getSite();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <h1 className="font-display text-4xl font-semibold">Welcome back</h1>
      <p className="mb-8 mt-2 text-lg text-muted">Sign in to the owner area of {site?.name ?? "your site"}.</p>
      <SignInForm action={signIn} />
    </main>
  );
}
