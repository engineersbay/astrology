export function readIdToken(body) {
  const idToken = typeof body?.idToken === "string" ? body.idToken.trim() : "";
  if (!idToken) return { error: "id_token_required" };
  return { value: idToken };
}

function optionalString(value, max, errorTooLong) {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > max) return { error: errorTooLong };
  return { value: text };
}

function optionalNumber(value, errorInvalid) {
  if (value === undefined || value === null || value === "") return { value: null };
  const n = Number(value);
  if (!Number.isFinite(n)) return { error: errorInvalid };
  return { value: n };
}

export function parseClientInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return { error: "name_required" };
  if (name.length > 255) return { error: "name_too_long" };

  const place = optionalString(body?.place, 255, "place_too_long");
  if (place.error) return place;
  const notes = optionalString(body?.notes, 2000, "notes_too_long");
  if (notes.error) return notes;
  const dob = optionalString(body?.dob, 32, "dob_too_long");
  if (dob.error) return dob;
  const tob = optionalString(body?.tob, 32, "tob_too_long");
  if (tob.error) return tob;
  const tz = optionalString(body?.tz || "+05:30", 16, "tz_too_long");
  if (tz.error) return tz;
  const lat = optionalNumber(body?.lat, "lat_invalid");
  if (lat.error) return lat;
  const lng = optionalNumber(body?.lng, "lng_invalid");
  if (lng.error) return lng;
  const gender = optionalString(body?.gender, 32, "gender_too_long");
  if (gender.error) return gender;
  const fatherName = optionalString(body?.fatherName ?? body?.father, 255, "father_too_long");
  if (fatherName.error) return fatherName;
  const motherName = optionalString(body?.motherName ?? body?.mother, 255, "mother_too_long");
  if (motherName.error) return motherName;
  const chartStyle = optionalString(body?.chartStyle, 32, "chart_style_too_long");
  if (chartStyle.error) return chartStyle;
  const ayanamsa = optionalString(body?.ayanamsa, 32, "ayanamsa_too_long");
  if (ayanamsa.error) return ayanamsa;
  const groupName = optionalString(body?.groupName ?? body?.group, 128, "group_too_long");
  if (groupName.error) return groupName;

  return {
    value: {
      name,
      place: place.value,
      notes: notes.value,
      dob: dob.value,
      tob: tob.value,
      lat: lat.value,
      lng: lng.value,
      tz: tz.value || "+05:30",
      gender: gender.value,
      fatherName: fatherName.value,
      motherName: motherName.value,
      chartStyle: chartStyle.value || "north",
      ayanamsa: ayanamsa.value || "lahiri",
      groupName: groupName.value,
    },
  };
}
