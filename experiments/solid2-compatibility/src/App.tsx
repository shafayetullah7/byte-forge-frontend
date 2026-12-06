import { Loading } from "solid-js";
import { createRouter } from "@solidjs/router";
import { fileRoutes } from "@solidjs/router/fs";
import { pageRoutes } from "virtual:file-routes";

const Router = createRouter({ routes: fileRoutes(pageRoutes) });
export default function App() {
  return (
    <Router>
      {props => <><nav><a href="/">Home</a> <a href="/plants/fern">Fern</a></nav><Loading fallback={<p>Loading fixture</p>}>{props.children}</Loading></>}
    </Router>
  );
}
