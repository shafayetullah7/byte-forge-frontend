import { createSignal } from "solid-js";
import { Title } from "@solidjs/meta";
import { formAction } from "@solidjs/router";
import { redirectToPlant, uploadDocument } from "../fixture.server";

const redirectAction = formAction(redirectToPlant, "fixture-redirect-plant");

export default function Home() {
  const [count, setCount] = createSignal(0);
  const [upload, setUpload] = createSignal("not uploaded");
  return <main>
    <Title>Fixture home</Title>
    <h1>Fixture home</h1>
    <button id="counter" onClick={() => setCount(n => n + 1)}>Count {count()}</button>
    <form action={redirectAction} method="post"><button id="redirect" type="submit">Redirect</button></form>
    <label>Fixture document<input id="document" type="file" onChange={async event => {
      const file = event.currentTarget.files?.[0];
      if (!file) return;
      const data = new FormData();
      data.set("file", file);
      const result = await uploadDocument(data);
      setUpload(result.ok ? result.name + ":" + result.size + ":" + result.body : "rejected");
    }} /></label>
    <p id="upload-result">{upload()}</p>
  </main>;
}
