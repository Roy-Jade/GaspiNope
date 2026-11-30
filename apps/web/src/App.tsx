import { useEffect, useState } from "react";
import { fetchServerStatus, type ServerStatus } from "./core/api/health.ts";
import { fr } from "./core/i18n/fr.ts";

type DisplayedStatus = ServerStatus | "checking";

export function App() {
  const [status, setStatus] = useState<DisplayedStatus>("checking");

  useEffect(() => {
    let active = true;
    void fetchServerStatus().then((result) => {
      if (active) {
        setStatus(result);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      {/* <wbr> lets the title wrap between its two words when the text is
          enlarged, without adding any character to its accessible name. */}
      <h1>
        {fr.appNameParts[0]}
        <wbr />
        {fr.appNameParts[1]}
      </h1>
      {/* Rendered from the first paint with its waiting text: a live region
          added later may not be announced (iOS VoiceOver). */}
      <p role="status">{fr.serverStatus[status]}</p>
    </main>
  );
}
