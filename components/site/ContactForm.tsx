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
  const [name, setName] = useState("");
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

  // Read the fields from the form's own elements, not from state: a visitor
  // who fills the form before React hydrates (or whose typing raced the
  // hydration) has correct values in the DOM that state never saw, and only
  // the DOM guarantees the message reaches the Worker.
  function fieldValues(form: HTMLFormElement) {
    const value = (selector: string) =>
      (form.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | null)?.value ?? "";
    return {
      name: value('input[name="name"]'),
      email: value('input[name="email"]'),
      message: value('textarea[name="message"]'),
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    const values = fieldValues(event.currentTarget);
    const filled =
      values.email.trim().length > 3 && values.message.trim().length > 0;
    if (!filled) {
      setState("missing");
      return;
    }
    setState("sending");
    const body = JSON.stringify({
      name: values.name.trim(),
      email: values.email.trim(),
      message: values.message.trim(),
      path: typeof window === "undefined" ? "/" : window.location.pathname,
    });
    // Delivery first: a transient failure (a network blip or a 5xx from the
    // Worker while D1 hiccups) is retried once before the form admits
    // defeat, so one hiccup never silently loses a visitor's message. A
    // 4xx is the form's own fault (bad input, rate limit) and retrying
    // cannot help it.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
        });
        if (response.ok) {
          setState("sent");
          return;
        }
        if (response.status >= 500) continue;
        break;
      } catch {
        continue;
      }
    }
    setState("error");
  }

  return (
    <>
    <form
      className="contact-form"
      data-shipsite-contact
      method="post"
      action="/api/contact"
      onSubmit={submit}
    >
      <label className="contact-field">
        <span>{t.contactName}</span>
        <input
          name="name"
          type="text"
          autoComplete="name"
          placeholder={t.contactPlaceholderName}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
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
    </form>
    <p className="contact-note">{t.contactPrivacyNote}</p>
    </>
  );
}
