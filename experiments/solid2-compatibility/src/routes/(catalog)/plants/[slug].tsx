import { createMemo } from "solid-js";
import { query, formAction, useParams } from "@solidjs/router";
import { defineFileRoute } from "@solidjs/router/fs";
import { Title, Meta } from "@solidjs/meta";
import { readPlant, saveNote } from "../../../fixture.server";

const plantQuery = query(readPlant, "fixture-plant");
const saveAction = formAction(saveNote, "fixture-save-note");

export const route = defineFileRoute("/plants/:slug", {
  preload: ({ params }) => plantQuery(params.slug),
});

export default function Plant() {
  const params = useParams();
  const plant = createMemo(() => {
    const slug = params.slug;
    if (!slug) throw new Error("Missing required plant route parameter");
    return plantQuery(slug);
  }, { deferStream: true });
  return <main>
    <Title>Plant {plant().slug}</Title>
    <Meta name="description" content={"Fixture " + plant().slug} />
    <h1 id="plant">Plant {plant().slug}</h1>
    <p id="identity">Identity {plant().identity}</p>
    <p id="note">Note {plant().note}</p>
    <form action={saveAction} method="post" enctype="multipart/form-data"><input type="hidden" name="note" value="updated" /><button id="save">Save note</button></form>
  </main>;
}
