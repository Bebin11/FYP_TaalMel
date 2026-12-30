import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Auth from "../components/Gate";
export default function Register() {
  const { register, preview } = useAuth(),
    navigate = useNavigate(),
    [query] = useSearchParams();
  const role = query.get("role");
  const [roles, set] = useState([
    ["venue_owner", "organiser"].includes(role) ? role : "musician",
  ]);
  const [busy, lock] = useState(false),
    [error, tell] = useState("");
  function toggle(r) {
    tell('');
    set((prev) =>
      prev.includes(r) ? prev.filter((k) => k !== r) : [...prev, r],
    );
  }
  async function submit(e) {
    e.preventDefault();
    if (preview) return tell('Registration is offline for this preview.');
    if (!roles.length) return tell("Select at least one role.");
    tell('');
    lock(true);
    try {
      await register({
        ...Object.fromEntries(new window.FormData(e.currentTarget)),
        roles,
      });
      navigate("/check-email");
    } catch (err) {
      tell(err.message);
    } finally {
      lock(false);
    }
  }
  return <Auth {...{ roles, toggle, busy, error, submit, preview }} />;
}
