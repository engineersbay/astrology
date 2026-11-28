export const SEEDED_CLIENT = {
  name: "Aadesh Jayant Kulkarni",
  place: "Jalna/MS",
  notes: "Seeded preview client",
};

export async function seedPreview(store, { email, name, sampleClient = SEEDED_CLIENT }) {
  const user = await store.ensureUser({ email, name });
  const existing = await store.listClients(user.id);
  if (existing.length === 0) {
    await store.createClient(user.id, sampleClient);
  }
  return user;
}
