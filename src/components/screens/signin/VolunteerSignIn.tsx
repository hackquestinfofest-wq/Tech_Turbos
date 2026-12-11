"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "@/i18n/navigation";
import { normalisePhone } from "@/lib/data/admin-actions";
import type { UserErrorKind } from "@/lib/errors";
import { confirmPhoneCode, sendPhoneCode } from "@/lib/firebase/sign-in";

/** Phone number, then the 6-digit code from the SMS. */
export function VolunteerSignIn() {
  const t = useTranslations("auth");
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<UserErrorKind | null>(null);
  const [phoneInvalid, setPhoneInvalid] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const e164 = normalisePhone(phone);
    setPhoneInvalid(!e164);
    if (!e164) return;
    setBusy(true);
    setError(null);
    const result = await sendPhoneCode(e164, "send-code");
    setBusy(false);
    if (result.ok) setSentTo(e164);
    else setError(result.error);
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await confirmPhoneCode(code.trim());
    setBusy(false);
    if (result.ok) router.replace("/volunteer");
    else setError(result.error);
  }

  if (!sentTo) {
    return (
      <form onSubmit={send} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <label htmlFor="phone" className="text-base font-medium text-ink">{t("phone")}</label>
          <div className="flex items-center gap-2">
            <span className="flex h-12 items-center rounded-2xl border border-line bg-surface px-3 text-base text-ink" aria-hidden>+91</span>
            <Input id="phone" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} aria-invalid={phoneInvalid} aria-describedby="phone-hint" />
          </div>
          <p id="phone-hint" className={phoneInvalid ? "text-base text-status-blocked" : "text-base text-ink-muted"}>
            {phoneInvalid ? t("invalidPhone") : t("phoneHint")}
          </p>
        </div>
        {error && <ErrorMessage kind={error} />}
        <Button id="send-code" type="submit" disabled={busy} className="self-start">{t("sendCode")}</Button>
      </form>
    );
  }

  return (
    <form onSubmit={confirm} className="flex flex-col gap-4">
      <p className="text-base text-ink">{t("codeSent", { phone: sentTo })}</p>
      <div className="flex flex-col gap-2">
        <label htmlFor="otp" className="text-base font-medium text-ink">{t("code")}</label>
        <Input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="max-w-48 text-lg tracking-[0.3em]" />
      </div>
      {error && <ErrorMessage kind={error} />}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={busy || code.length !== 6}>{t("verify")}</Button>
        <Button type="button" variant="ghost" onClick={() => { setSentTo(null); setCode(""); setError(null); }}>{t("changeNumber")}</Button>
      </div>
    </form>
  );
}
