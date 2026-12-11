"use client";

// The contact form: posts to the site's own Worker (/api/contact), which
// stores the message in D1. The status line sits directly under the submit
// button (the owner asked for errors beside the button, not far below it),
// the required fields carry the not-ready state of the site's primary
// button (same shape and hue, solid muted, still answering a press), and
// the privacy line states what happens to the message before anything is
// sent (retention is stated on the page, in the same words as the policy).

import { useState } from "react";
import type { FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type FormState = "idle" | "missing" | "sending" | "sent" | "error";

export default function ContactForm({ strings: t }: { strings: UiStrings }) {
  const [state, setState] = useState<FormState>("idle");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const ready = email.trim().length > 3 && message.trim().length > 0;
  const touched = state === "missing" || state === "error";

  function statusText(): string {
    switch (state) {
      case "missing":
        return t.contactMissing;
      case "sending":
        return t.contactSending;
      case "sent":
        return t.contactSent;
      case "error":
        return t.contactSendFailed;
      default:
        return "";
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    if (!ready) {
      setState("missing");
      return;
    }
    setState("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          message: message.trim(),
          path: typeof window === "undefined" ? "/" : window.location.pathname,
        }),
      });
      if (!response.ok) throw new Error(`status ${response.status}`);
      setState("sent");
    } catch {
      setState("error");
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact onSubmit={submit}>
      <label className="contact-field">
        <span>{t.contactName}</span>
        <input name="name" type="text" autoComplete="name" placeholder={t.contactPlaceholderName} />
      </label>
      <label className="contact-field">
        <span>{t.contactEmail}</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={t.contactPlaceholderEmail}
          value={email}
          aria-invalid={touched && email.trim().length <= 3 ? true : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            if (state !== "sent" && state !== "sending") setState("idle");
          }}
        />
      </label>
      <label className="contact-field">
        <span>{t.contactMessage}</span>
        <textarea
          name="message"
          required
          rows={6}
          placeholder={t.contactPlaceholderMessage}
          value={message}
          aria-invalid={touched && message.trim().length === 0 ? true : undefined}
          onChange={(event) => {
            setMessage(event.target.value);
            if (state !== "sent" && state !== "sending") setState("idle");
          }}
        />
      </label>
      <div className="contact-actions">
        <button
          type="submit"
          className="ss-cta-primary contact-send"
          aria-busy={state === "sending"}
          aria-disabled={ready && state !== "sending" ? undefined : "true"}
        >
          {state === "sending" ? t.contactSending : t.contactSend}
        </button>
        <p className="contact-status" data-shipsite-status role="status" aria-live="polite">
          {statusText()}
        </p>
      </div>
      <p className="contact-note">{t.contactPrivacyNote}</p>
    </form>
  );
}
