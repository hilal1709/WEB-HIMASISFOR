"use client";
import { useState } from "react";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { LottieIllustration } from "@/components/media/lottie-illustration";
import { useToast } from "@/components/ui/toast";
import { useKontak } from "./kontak-provider";

/** Konfirmasi setelah amplop tertutup: animasi amplop melesat, ringkasan surat, salin ulang / tulis surat lain. */
export function LetterModal({ sent, onCopy, onReset, onClose, returnFocus }) {
  const toast = useToast();
  const [peek, setPeek] = useState(false);
  const { assets, copy: { confirmation: text, toast: messages } } = useKontak();

  return (
    <Modal open={!!sent} onOpenChange={(o) => !o && (setPeek(false), onClose())}>
      <ModalContent className="max-w-md" closeLabel={text.close} onCloseAutoFocus={(event) => {
        if (!returnFocus.current?.isConnected) return;
        event.preventDefault();
        requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }));
      }}>
        {sent && (
          <>
            {assets.receipt && <div className="-mx-6 -mt-6 mb-5 grid place-items-center bg-cream py-4">
              <LottieIllustration src={assets.receipt} label={text.illustrationLabel} className="size-36" />
            </div>}
            <ModalHeader>
              <ModalTitle>{text[`${sent.via}Title`]}</ModalTitle>
              <ModalDescription>{text[`${sent.via}Body`]}</ModalDescription>
            </ModalHeader>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-y border-line py-4 text-[14px]">
              <dt className="text-text/55">{text.to}</dt>
              <dd className="font-medium text-navy">{sent.desk.name}</dd>
              <dt className="text-text/55">{text.subject}</dt>
              <dd className="text-navy">{sent.topic.label}</dd>
              <dt className="text-text/55">{text.from}</dt>
              <dd className="text-navy">{sent.name}</dd>
            </dl>
            <button type="button" onClick={() => setPeek((p) => !p)} aria-expanded={peek} className="u-gold mt-4 text-[13.5px] font-semibold text-maroon">
              {peek ? text.hide : text.view}
            </button>
            {peek && <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-md bg-cream p-4 font-sans text-[13px] leading-relaxed text-text/80">{sent.text}</pre>}
            <ModalFooter>
              <Button
                variant="outline-navy"
                onClick={async () => ((await onCopy(sent.text)) ? toast.success(messages.copySuccess, { closeLabel: messages.close }) : toast.error(messages.copyError, { description: messages.clipboard, closeLabel: messages.close }))}
              >
                {text.copy}
              </Button>
              <Button variant="maroon" onClick={() => (setPeek(false), onReset())}>
                {text.reset}
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
