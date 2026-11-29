import { AuthGate } from "../components/AuthGate";

<AuthGate>
  {(profile, onSignOut) => (
    <PosWorkspace
      profile={profile}
      onSignOut={onSignOut}
    />
  )}
</AuthGate>
