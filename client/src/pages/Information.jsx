import { Brand } from '../components/Record';

const email = import.meta.env.VITE_CONTACT_EMAIL;
export default function Information({ privacy = false }) {
  const previous =
    document.referrer && new window.URL(document.referrer).origin === window.location.origin;
  const address = email ? <a href={'mailto:' + email}>{email}</a> : '[CONTACT EMAIL]';
  return (
    <main className="accountStage">
      <article className="card card-wide pn stack">
        <div className="passHeader">
          <Brand />
          <span className="imprint">TaalMel records</span>
        </div>
        <h1>{privacy ? 'Privacy policy' : 'Contact'}</h1>
        {privacy ? (
          <>
            <h2>Your account and music</h2>
            <p>
              We store your name, email, password hash, roles and session details to sign you in.
              Administrators can review your account, signup roles and venue verification details,
              including business name, PAN, payment name and any QR image you provide.
            </p>
            <p>
              Instruments, genres, location, skill and practice times help us rank musicians and
              bands. Other members can see matching details. Sending a connection request shares
              your email with the recipient.
            </p>
            <h2>Rooms and gigs</h2>
            <p>
              Signed-in users can browse venues, equipment, prices, availability and public event
              calls. Bookers and venue owners can see their booking details, payment reports,
              transfer references and booking chat. Payment instructions and QR images help arrange
              direct payments.
            </p>
            <p>
              Organisers can read pitches. Blind calls hide applicant names until acceptance.
              Acceptance shares your email with the organiser. Keep identifying details out of a
              blind pitch.
            </p>
            <h2>Storage and requests</h2>
            <p>
              Session and verification credentials expire. The prototype has no scheduled deletion
              period for accounts, profiles, bookings, messages or payment reports. Records remain
              until removed. Administrators with database access can read stored records.
            </p>
            <p>
              To request a copy or deletion, email {address} from your account address. Leave out
              passwords, QR images and payment details.
            </p>
            <a href="/contact">Contact</a>
          </>
        ) : (
          <>
            <p>Questions about a rehearsal, your account or your data? Write to {address}.</p>
            <p>
              Include your booking number if relevant. Keep passwords and payment details private.
            </p>
            {!email && <p>The contact mailbox is awaiting setup.</p>}
            <a href="/privacy">Privacy policy</a>
          </>
        )}
        {previous && (
          <button className="btn btn-p" onClick={() => window.history.back()}>
            Go back
          </button>
        )}
        <a href="/">TaalMel home</a>
        
      </article>
    </main>
  );
}
