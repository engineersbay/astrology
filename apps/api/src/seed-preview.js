import { USER_ROLE, USER_STATUS } from "./user-access.js";

export const SEEDED_CLIENT = {
  name: "Aadesh Jayant Kulkarni",
  place: "Jalna/MS",
  notes: "Seeded preview client",
  dob: "1985-03-12",
  tob: "06:15:00",
  lat: 19.841,
  lng: 75.8864,
  tz: "+05:30",
};

export async function seedPreview(store, { email, name, sampleClient = SEEDED_CLIENT }) {
  const user = await store.ensureUser({
    email,
    name,
    status: USER_STATUS.approved,
    role: USER_ROLE.superadmin,
  });
  const existing = await store.listClients(user.id);
  if (existing.length === 0) {
    await store.createClient(user.id, sampleClient);
  }
  return user;
}
