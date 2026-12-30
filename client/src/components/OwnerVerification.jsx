import { useEffect, useState } from "react";
import { api } from "../api/client";

export default function OwnerVerification() {
  const [application, setApplication] = useState();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    let current = true;
    api
      .get("/owner-verification")
      .then(({ application }) => {
        if (current) setApplication(application);
      })
      .catch((err) => {
        if (current) setError(err.message);
      });
    return () => {
      current = false;
    };
  }, [attempt]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new window.FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const result = await api.post("/owner-verification", fields);
      setApplication(result.application);
    } catch (err) {
      setError(err.message);
      if (err.status === 409) retry((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="profileSettings stack"
      aria-labelledby="verification-title"
    >
      <h2 id="verification-title">Verify your venue</h2>
      {error && <p role="alert">{error}</p>}
      {application === undefined ? (
        error ? (
          <button
            className="btn btn-g"
            onClick={() => {
              setError("");
              retry(attempt + 1);
            }}
          >
            Retry
          </button>
        ) : (
          <p role="status">Checking application…</p>
        )
      ) : application && application.decision !== "rejected" ? (
        <p role="status">
          Application {application.decision}. Your PAN stays private.
        </p>
      ) : (
        <form className="stack" onSubmit={submit} autoComplete="off">
          {application && <p>Please correct your details and submit again.</p>}
          <p>
            Use fictional details during testing. An administrator will compare
            the registered business and payment names.
          </p>
          <label className="form-group">
            Registered name
            <input
              className="form-input"
              name="business"
              required
              maxLength={120}
            />
          </label>
          <label className="form-group">
            Business PAN · 9 digits
            <input
              className="form-input"
              name="pan"
              required
              inputMode="numeric"
              pattern="[0-9]{9}"
              maxLength={9}
            />
          </label>
          <label className="form-group">
            Name on payment QR
            <input
              className="form-input"
              name="payee"
              required
              maxLength={120}
            />
          </label>
          <button className="btn btn-p" disabled={busy}>
            {busy ? "Submitting…" : "Request review"}
          </button>
        </form>
      )}
    </section>
  );
}
