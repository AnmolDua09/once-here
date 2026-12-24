import { beforeAll, describe, expect, it } from "vitest";
import { createDb } from "./harness";

const asha = "aaaaaaaa-0000-4000-8000-000000000001"; // uploader
const ben = "bbbbbbbb-0000-4000-8000-000000000002"; // friend
const eve = "eeeeeeee-0000-4000-8000-000000000003"; // stranger
const photo1 = "11111111-0000-4000-8000-000000000001";
const photo2 = "11111111-0000-4000-8000-000000000002";

let t: Awaited<ReturnType<typeof createDb>>;
let album: string;

const seen = async (user: string | null, photo: string) =>
  (await t.as(user, "select id from public.photos where id = $1", [photo])).length === 1;
const fileSeen = async (user: string, photo: string) =>
  (await t.as(user, "select name from storage.objects where name like $1", [`%/${photo}/full.jpg`])).length === 1;

beforeAll(async () => {
  t = await createDb();
  await t.addUser(asha, "Asha");
  await t.addUser(ben, "Ben");
  await t.addUser(eve, "Eve");
}, 60_000);

describe("access rules, as real database users", () => {
  it("lets someone create an album and get its id back", async () => {
    const rows = await t.as<{ id: string }>(asha, "insert into public.albums (owner_id, title) values ($1, 'Farewell') returning id", [asha]);
    album = rows[0].id;
    expect(album).toBeTruthy();
  });

  it("stores photos and their files for the owner", async () => {
    for (const [i, id] of [photo1, photo2].entries()) {
      const folder = `${asha}/${album}/${id}`;
      await t.as(asha, "insert into public.photos (id, album_id, owner_id, full_path, thumb_path, width, height, content_hash) values ($1,$2,$3,$4,$5,100,100,$6)", [
        id, album, asha, `${folder}/full.jpg`, `${folder}/thumb.webp`, String(i).repeat(64),
      ]);
      await t.as(asha, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${folder}/full.jpg`]);
      await t.as(asha, "update public.photos set status = 'ready', bytes = 10 where id = $1", [id]);
    }
    expect(await seen(asha, photo1)).toBe(true);
    expect(await fileSeen(asha, photo1)).toBe(true);
  });

  it("hides private photos and files from strangers and signed-out visitors", async () => {
    expect(await seen(eve, photo1)).toBe(false);
    expect(await fileSeen(eve, photo1)).toBe(false);
    await expect(seen(null, photo1)).rejects.toThrow(/permission denied/);
  });

  it("stops strangers changing, deleting or adding to someone's album", async () => {
    await t.as(eve, "update public.albums set title = 'hacked' where id = $1", [album]);
    await t.as(eve, "delete from public.photos where id = $1", [photo1]);
    await expect(
      t.as(eve, "insert into storage.objects (bucket_id, name) values ('photos', $1)", [`${asha}/${album}/${photo1}/x.jpg`]),
    ).rejects.toThrow(/row-level security/);
    expect((await t.as<{ title: string }>(asha, "select title from public.albums where id = $1", [album]))[0].title).toBe("Farewell");
    expect(await seen(asha, photo1)).toBe(true);
  });

  it("won't let users change protected profile columns", async () => {
    await expect(t.as(eve, "update public.profiles set is_banned = false where id = $1", [eve])).rejects.toThrow(/permission denied/);
  });

  it("won't let anyone tag a non-friend, or tag on someone else's photo", async () => {
    await expect(t.as(asha, "select public.tag_photo($1, $2)", [photo1, ben])).rejects.toThrow(/only tag friends/);
    await expect(t.as(eve, "select public.tag_photo($1, $2)", [photo1, eve])).rejects.toThrow(/only the uploader/);
    await expect(t.as(eve, "insert into public.photo_tags values ($1, $2, $2)", [photo1, eve])).rejects.toThrow(/permission denied/);
  });

  it("makes friends only when the other person accepts", async () => {
    expect((await t.as<{ r: string }>(asha, "select public.send_connection_request('ben@test.dev') r"))[0].r).toBe("sent");
    const [{ id }] = await t.as<{ id: string }>(ben, "select id from public.connections");
    await expect(t.as(asha, "select public.respond_connection($1, true)", [id])).rejects.toThrow(/request not found/);
    await t.as(ben, "select public.respond_connection($1, true)", [id]);
    expect((await t.as(asha, "select 1 from public.notifications where type = 'connection_accepted'")).length).toBe(1);
  });

  it("shares exactly the tagged photo, and untagging takes it back", async () => {
    await t.as(asha, "select public.tag_photo($1, $2)", [photo1, ben]);
    expect(await seen(ben, photo1)).toBe(true);
    expect(await fileSeen(ben, photo1)).toBe(true);
    expect(await seen(ben, photo2)).toBe(false);
    expect(await fileSeen(ben, photo2)).toBe(false);
    await t.as(ben, "select public.untag_photo($1, $2)", [photo1, ben]); // "remove me"
    expect(await seen(ben, photo1)).toBe(false);
  });

  it("opens friends-visible albums to friends only, until unfriended", async () => {
    await t.as(asha, "update public.albums set visibility = 'friends' where id = $1", [album]);
    expect(await seen(ben, photo2)).toBe(true);
    expect(await seen(eve, photo2)).toBe(false);
    await t.as(asha, "select public.remove_connection($1)", [ben]);
    expect(await seen(ben, photo2)).toBe(false);
  });

  it("accepts reports only from people who can see the photo, and hides them from the uploader", async () => {
    await expect(t.as(eve, "select public.report_photo($1, 'other')", [photo1])).rejects.toThrow(/photo not found/);
    await t.as(asha, "select public.send_connection_request('ben@test.dev')");
    const [{ id }] = await t.as<{ id: string }>(ben, "select id from public.connections");
    await t.as(ben, "select public.respond_connection($1, true)", [id]);
    await t.as(ben, "select public.report_photo($1, 'remove_me')", [photo1]);
    expect((await t.as(ben, "select 1 from public.reports")).length).toBe(1);
    expect((await t.as(asha, "select 1 from public.reports")).length).toBe(0);
  });

  it("cuts a banned user off from friends' photos", async () => {
    expect(await seen(ben, photo1)).toBe(true);
    await t.db.query("update public.profiles set is_banned = true where id = $1", [ben]);
    expect(await seen(ben, photo1)).toBe(false);
    await t.db.query("update public.profiles set is_banned = false where id = $1", [ben]);
  });

  it("deletes an account with all its data, but only after its files are gone", async () => {
    await expect(t.as(asha, "select public.delete_my_account()")).rejects.toThrow(/files must be deleted first/);
    await t.as(asha, "delete from storage.objects where name like $1", [`${asha}/%`]);
    await t.as(asha, "select public.delete_my_account()");
    for (const table of ["albums", "photos", "connections", "reports"]) {
      expect((await t.db.query(`select 1 from public.${table}`)).rows.length).toBe(0);
    }
    const left = await t.db.query<{ id: string }>("select id from public.profiles order by id");
    expect(left.rows.map((r) => r.id)).toEqual([ben, eve]); // nobody else affected
  });
});
