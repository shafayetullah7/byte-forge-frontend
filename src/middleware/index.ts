import type { StartMiddleware } from "@solidjs/vite-plugin";
import routes from "virtual:file-routes";
import { createAPIHandler } from "filesystem-routing/api";

// Authentication is determined by the API session check in protected route guards.
const middleware: StartMiddleware = async (event, next) => {
  event.locals.isAuthenticated = false;
  event.locals.sessionId = null;
  return next();
};

const dispatchRoute = createAPIHandler(routes);
const apiRoutes: StartMiddleware = (event, next) =>
  dispatchRoute(event.request, () => next());

export default [middleware, apiRoutes];
