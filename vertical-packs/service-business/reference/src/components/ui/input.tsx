import * as React from "react";
import { cn } from "@/lib/utils";

const fieldBase =
  "w-full min-h-12 rounded-xl border-2 border-field bg-surface px-4 py-2 text-base text-ink placeholder:text-muted aria-[invalid=true]:border-danger";

function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, className)} {...props} />;
}

function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "min-h-28 py-3", className)} {...props} />;
}

function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn(fieldBase, "appearance-auto pr-8", className)} {...props} />;
}

export { Input, Textarea, Select, fieldBase };
