"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/** Destructive actions: one sentence and two buttons. */
export function ConfirmDialog({
  open,
  onOpenChange,
  sentence,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sentence: string;
  onConfirm: () => void;
}) {
  const t = useTranslations("confirmDialog");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-md rounded-[28px] border-0 bg-surface-container p-6">
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="text-lg text-ink">{sentence}</DialogDescription>
        <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            {t("no")}
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {t("yes")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
