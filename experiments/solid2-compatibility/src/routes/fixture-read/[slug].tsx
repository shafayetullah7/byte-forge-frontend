import { createMemo } from "solid-js";
import { query, useParams } from "@solidjs/router";
import { readPlant } from "../../fixture.server";

const readOnlyQuery = query(readPlant, "fixture-read-only");

export default function ReadOnlyProbe() {
  const params = useParams();
  const plant = createMemo(() => {
    const slug = params.slug;
    if (!slug) throw new Error("Missing required fixture route parameter");
    return readOnlyQuery(slug);
  }, { deferStream: true });
  return <main><p id="read-only-result">{plant().slug}:{plant().identity}</p></main>;
}
