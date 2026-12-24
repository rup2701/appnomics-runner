import { readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "../src/lib/password";

// Asks for the owner's email and password and writes them to .env. Only the hash is kept, and nothing is shown.
let quiet = false;
const output = new Writable({ write(chunk, _enc, done) { if (!quiet) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const answers = rl[Symbol.asyncIterator]();

async function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(question);
  quiet = hidden;
  const { value } = await answers.next();
  quiet = false;
  if (hidden) process.stdout.write("\n");
  return String(value ?? "").trim();
}

async function main() {
  const email = (await ask("Your email: ")).toLowerCase();
  const password = await ask("Choose a password (it will not show as you type): ", true);
  rl.close();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("That does not look like an email address. Nothing was changed.");
  if (password.length < 8) throw new Error("Please use at least 8 characters. Nothing was changed.");
  let env = readFileSync(".env", "utf8");
  for (const [k, v] of [["ADMIN_EMAIL", email], ["ADMIN_PASSWORD_HASH", hashPassword(password)]]) {
    const line = new RegExp(`^${k}=.*$`, "m");
    env = line.test(env) ? env.replace(line, () => `${k}=${v}`) : `${env.trimEnd()}\n${k}=${v}\n`;
  }
  writeFileSync(".env", env);
  console.log("Saved. Start the site again, then sign in at /admin.");
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
