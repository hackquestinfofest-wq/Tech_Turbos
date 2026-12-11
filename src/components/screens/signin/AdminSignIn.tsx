"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import type { UserErrorKind } from "@/lib/errors";
import { confirmAuthenticatorCode, signInWithEmail } from "@/lib/firebase/sign-in";

/** Email and password, then the code from an authenticator app (2FA). */
export function AdminSignIn() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<UserErrorKind | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = needCode ? await confirmAuthenticatorCode(code.trim()) : await signInWithEmail(email.trim(), password);
    setBusy(false);
    if (result.ok === "mfa") setNeedCode(true);
    else if (result.ok) router.replace("/admin");
    else setError(result.error);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {!needCode ? (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="email" className="text-base font-medium text-ink">{t("email")}</label>
            <Input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="password" className="text-base font-medium text-ink">{t("password")}</label>
            <Input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="totp" className="text-base font-medium text-ink">{t("mfaCode")}</label>
          <Input id="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="max-w-48 text-lg tracking-[0.3em]" autoFocus />
        </div>
      )}
      {error && <ErrorMessage kind={error} />}
      <Button type="submit" disabled={busy || (needCode && code.length !== 6)} className="self-start">{t("verify")}</Button>
    </form>
  );
}
