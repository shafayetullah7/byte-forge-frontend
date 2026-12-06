import { Loading } from "solid-js";
import { Router } from "./router";
export default function App() {
  return (
    <Router>
      {props => <><nav><a href="/">Home</a> <a href="/plants/fern">Fern</a></nav><Loading fallback={<p>Loading fixture</p>}>{props.children}</Loading></>}
    </Router>
  );
}
