"use client";

import { useRef, useState } from "react";
import { capabilityRunners } from "../../../lib/capabilities";
import { formatMessage, type UiStrings } from "../../../lib/ui-strings";

// The contact form: one form, one honest terminal state. data-state walks
// idle → working → success or error and stays there (error returns to idle
// as soon as the visitor edits the field that caused it), and the status
// line is the form's single message — data-tool-output so a test (or a
// visitor with a screen reader) can see the state change. Empty or invalid
// input is refused locally as data-state="error" at once (its own visible
// message, never the sending state), and again by POST /api/contact, whose
// machine-readable error lands here as data-state="error" too. The pressed/
// sending state is set synchronously on submit — before any await — so the
// button reads "Sending…" (disabled, aria-busy) the moment it is pressed.
export function ContactForm({ strings }: { strings: UiStrings }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [phase, setPhase] = useState<"idle" | "working" | "success" | "error">("idle");
  const [status, setStatus] = useState(strings.contactStatusIdle);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [messageInvalid, setMessageInvalid] = useState(false);
  const msgRef = useRef<HTMLTextAreaElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  function clearRefusal() {
    if (phase === "error") {
      setPhase("idle");
      setStatus(strings.contactStatusIdle);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase === "working" || phase === "success") return;
    const text = message.trim();
    // Refuse locally, synchronously: an empty message or a bad address is an
    // error state the instant the button is pressed — never a sending state.
    if (!text) {
      // Refused as data-state="error" with the contract's own message-required
      // wording ("Write your message first."), pointing back to the box — a
      // press of the primary action always lands in a terminal state.
      setPhase("error");
      setStatus(strings.contactEmptyError);
      setMessageInvalid(true);
      msgRef.current?.focus();
      return;
    }
    const mail = email.trim();
    if (!/^[^@\s]+@[^@\s]+$/.test(mail)) {
      setPhase("error");
      setStatus(strings.contactEmailError);
      setEmailInvalid(true);
      emailRef.current?.focus();
      return;
    }
    // Pressed/processing at once, before any await: the button shows
    // "Sending…" disabled with aria-busy from this synchronous tick on.
    setPhase("working");
    setStatus(strings.contactSending);
    try {
      let cleaned = text;
      try {
        const runner = capabilityRunners["contact-message"];
        const run = await runner(
          { message, email },
          { params: { pipeline: ["trim", "collapse-whitespace"], sourceInput: "message" } },
        );
        if (run.status === "success" && typeof run.text === "string" && run.text.trim()) {
          cleaned = run.text;
        }
      } catch {
        // The capability runner is a local text cleanup; on any failure the raw
        // trimmed message is still valid input for the contact endpoint.
      }
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: mail, message: cleaned, path: "/contact/" }),
      });
      if (!res.ok) {
        setPhase("error");
        setStatus(strings.contactSendError);
        return;
      }
      setPhase("success");
      setStatus(strings.contactStatusSuccess);
      void fetch("/api/_site/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "contact-submit", path: "/contact/" }),
      }).catch(() => undefined);
    } catch {
      setPhase("error");
      setStatus(strings.contactSendError);
    }
  }

  return (
    <form
      className="form-card"
      data-shipsite-contact
      data-capability="contact-message"
      data-operation="text-transform"
      data-state={phase}
      onSubmit={onSubmit}
      noValidate
    >
      <div className="fgroup">
        <label htmlFor="contact-name">{strings.contactNameLabel}</label>
        <input
          id="contact-name"
          name="name"
          type="text"
          className="input-line"
          autoComplete="name"
          placeholder={strings.contactNamePlaceholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="fgroup">
        <label htmlFor="contact-email">{strings.contactEmailLabel}</label>
        <input
          id="contact-email"
          name="email"
          type="email"
          className="input-line"
          ref={emailRef}
          aria-invalid={emailInvalid || undefined}
          placeholder={strings.contactEmailPlaceholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setEmailInvalid(false);
            clearRefusal();
          }}
          required
        />
      </div>
      <div className="fgroup">
        <label htmlFor="contact-message">{strings.contactMessageLabel}</label>
        <textarea
          id="contact-message"
          name="message"
          ref={msgRef}
          className="field"
          rows={6}
          aria-invalid={messageInvalid || undefined}
          placeholder={strings.contactMessagePlaceholder}
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setMessageInvalid(false);
            clearRefusal();
          }}
          required
        />
      </div>
      <div className="form-actions">
        <button
          type="submit"
          className="btn"
          data-jtbd-action="contact-message"
          aria-busy={phase === "working"}
          disabled={phase === "working"}
          aria-disabled={phase === "success" || undefined}
        >
          {phase === "success" ? strings.contactSent : phase === "working" ? strings.contactSending : strings.contactSend}
        </button>
        <p
          className={phase === "error" ? "form-error" : "status-line"}
          data-shipsite-status
          data-tool-output="contact-status"
          role="status"
          aria-live="polite"
        >
          {status}
        </p>
      </div>
    </form>
  );
}
