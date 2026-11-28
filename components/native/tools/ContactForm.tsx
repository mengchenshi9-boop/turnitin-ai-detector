"use client";

import { useRef, useState } from "react";
import { capabilityRunners } from "../../../lib/capabilities";
import type { UiStrings } from "../../../lib/ui-strings";

export function ContactForm({ strings }: { strings: UiStrings }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState(strings.contactStatusIdle);
  const [failed, setFailed] = useState(false);
  const msgRef = useRef<HTMLTextAreaElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || done) return;
    const runner = capabilityRunners["contact-message"];
    let text = message.trim();
    try {
      const cleaned = await runner({ message, email }, {
        params: { pipeline: "trim, collapse-whitespace", sourceInput: "message" },
      });
      if (cleaned.status === "success" && typeof cleaned.text === "string" && cleaned.text.trim()) {
        text = cleaned.text;
      }
    } catch {
      // The capability runner is a local text cleanup; on any failure the raw
      // trimmed message is still valid input for the contact endpoint.
    }
    if (!text) {
      setFailed(true);
      setStatus(strings.contactEmptyError);
      msgRef.current?.focus();
      return;
    }
    const mail = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) {
      setFailed(true);
      setStatus(strings.contactEmailError);
      return;
    }
    setFailed(false);
    setSending(true);
    setStatus(strings.contactSending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: mail, message: text }),
      });
      if (!res.ok) throw new Error("send failed");
      setDone(true);
      setStatus(strings.contactStatusSuccess);
      void fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "contact-submit", path: "/contact/" }),
      }).catch(() => undefined);
    } catch {
      setSending(false);
      setFailed(true);
      setStatus(strings.contactSendError);
    }
  }

  const state = done ? "success" : sending ? "working" : failed ? "error" : "idle";

  return (
    <form
      className="form-card"
      data-shipsite-contact
      data-capability="contact-message"
      data-operation="text-transform"
      data-state={state}
      onSubmit={onSubmit}
      noValidate
    >
      <div className="fgroup">
        <label htmlFor="contact-message">{strings.contactMessageLabel}</label>
        <textarea
          id="contact-message"
          name="message"
          ref={msgRef}
          className="field"
          rows={6}
          placeholder={strings.contactMessagePlaceholder}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (failed) {
              setFailed(false);
              setStatus(strings.contactStatusIdle);
            }
          }}
          required
        />
      </div>
      <div className="fgroup">
        <label htmlFor="contact-email">{strings.contactEmailLabel}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          className="input-line"
          placeholder={strings.contactEmailPlaceholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (failed) {
              setFailed(false);
              setStatus(strings.contactStatusIdle);
            }
          }}
          required
        />
      </div>
      <button type="submit" className="btn" data-jtbd-action="contact-message" aria-disabled={done || undefined}>
        {sending ? (
          <>
            <span className="spinner" aria-hidden="true" />
            {strings.contactSending}
          </>
        ) : (
          strings.contactSend
        )}
      </button>
      <p className="status-line" data-shipsite-status data-tool-output role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}
