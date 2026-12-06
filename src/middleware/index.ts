import type { StartMiddleware } from "@solidjs/vite-plugin";

// Authentication is determined by the API session check in protected route guards.
const middleware: StartMiddleware = async (event, next) => {
  event.locals.isAuthenticated = false;
  event.locals.sessionId = null;
  return next();
};

export default [middleware];
