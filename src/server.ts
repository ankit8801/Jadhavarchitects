// Custom TanStack Start server entry (auto-discovered as `src/server.ts`).
import { createStartHandler, defaultStreamHandler } from "@tanstack/react-start/server";
import { createServerEntry } from "@tanstack/react-start/server-entry";
import { handleAuthRequest, handleBrickRequest, isAuthPath, isBrickPath } from "./server/brick";

const startFetch = createStartHandler(defaultStreamHandler);

export default createServerEntry({
  fetch(request) {
    const { pathname } = new URL(request.url);
    if (isAuthPath(pathname)) return handleAuthRequest(request);
    if (isBrickPath(pathname)) return handleBrickRequest(request);
    return startFetch(request);
  },
});
