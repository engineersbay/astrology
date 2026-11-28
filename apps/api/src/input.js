export function readIdToken(body) {
  const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";
  if (!idToken) return { error: "id_token_required" };
  return { value: idToken };
}

export function parseClientInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const place = typeof body?.place === "string" ? body.place.trim() : "";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";
  if (!name) return { error: "name_required" };
  if (name.length > 255) return { error: "name_too_long" };
  if (place.length > 255) return { error: "place_too_long" };
  if (notes.length > 2000) return { error: "notes_too_long" };
  return { value: { name, place, notes } };
}
