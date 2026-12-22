/**
 * Online play's database rules (supabase/migrations), on PGlite (npm run test:db,
 * outside Jest, which can't load PGlite's WebAssembly): Postgres in
 * Node, with a stand-in for Supabase's auth schema and roles. Each query runs
 * as a signed-in player (the `authenticated` role with their id in the JWT
 * claims), as it would through Supabase, so these check what row-level
 * security and the functions really let each player see and do.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'

const MIGRATIONS = path.join(path.dirname(fileURLToPath(import.meta.url)), '../migrations')

// What Supabase provides before any migration runs
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claims', true)::json->>'sub', '')::uuid
  $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  create publication supabase_realtime;
`

const ID = {
  ann: '00000000-0000-4000-8000-00000000000a',
  ben: '00000000-0000-4000-8000-00000000000b',
  cat: '00000000-0000-4000-8000-00000000000c',
  dan: '00000000-0000-4000-8000-00000000000d',
}

let db

before(async () => {
  db = new PGlite()
  await db.exec(SUPABASE_STUB)
  for (const f of fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort())
    await db.exec(fs.readFileSync(path.join(MIGRATIONS, f), 'utf8'))
  for (const [name, id] of Object.entries(ID))
    await db.query('insert into auth.users (id, email) values ($1, $2)', [id, `${name}@example.com`])
})

after(() => db?.close())

/** Run `sql` as `who` (a name in ID, or null for a signed-out visitor); resolves to its rows */
async function as(who, sql, params = []) {
  return db.transaction(async (tx) => {
    await tx.query(`set local role ${who ? 'authenticated' : 'anon'}`)
    await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who ? { sub: ID[who] } : {})])
    return (await tx.query(sql, params)).rows
  })
}
const fails = (who, sql, params, message) => assert.rejects(as(who, sql, params), message)

describe('the lobby', () => {
  let game

  test('a name comes first, then a game with you in the first seat', async () => {
    await fails('ann', `select * from public.create_game(4)`, [], /display name/)
    await as('ann', `select public.set_profile('Ann')`)
    await as('ben', `select public.set_profile('  Ben ')`)
    await as('cat', `select public.set_profile('Cat')`)
    await as('dan', `select public.set_profile('Dan')`)
    ;[game] = await as('ann', `select * from public.create_game(4, '{"ante": 5}')`)
    assert.match(game.invite_code, /^[2-9A-FXY]{8}$/)
    assert.equal(game.status, 'lobby')
    const seats = await as('ann', `select seat, player_id from public.seats where game_id = $1`, [game.id])
    assert.deepEqual(seats, [{ seat: 0, player_id: ID.ann }])
  })

  test('names are trimmed and kept to 1–24 characters', async () => {
    assert.equal((await as('ben', `select display_name from public.profiles where id = $1`, [ID.ben]))[0].display_name, 'Ben')
    await fails('ben', `select public.set_profile('')`, [], /check constraint/)
    await fails('ben', `select public.set_profile($1)`, ['x'.repeat(25)], /check constraint/)
  })

  test('an invite code previews the table, then seats you', async () => {
    const [preview] = await as('ben', `select * from public.game_preview($1)`, [game.invite_code.toLowerCase()])
    assert.partialDeepStrictEqual(preview, { game_id: game.id, host_name: 'Ann', seats_taken: 1, seats_max: 4 })
    await as('ben', `select public.join_game($1)`, [game.invite_code])
    await as('ben', `select public.join_game($1)`, [game.invite_code]) // twice is fine
    const seats = await as('ben', `select seat, player_id from public.seats where game_id = $1 order by seat`, [game.id])
    assert.deepEqual(seats.map((s) => s.player_id), [ID.ann, ID.ben])
    await fails('ben', `select public.join_game('NOPE1234')`, [], /No game has that invite code/)
  })

  test('players see the games they sit in and their tablemates’ names, nothing else', async () => {
    assert.deepEqual(await as('cat', `select * from public.games`), [])
    assert.deepEqual(await as('cat', `select * from public.seats`), [])
    assert.deepEqual((await as('cat', `select id from public.profiles`)).map((p) => p.id), [ID.cat])
    assert.deepEqual((await as('ben', `select display_name from public.profiles order by display_name`)).map((p) => p.display_name), ['Ann', 'Ben'])
    assert.deepEqual(await as('ben', `select id from public.games`), [{ id: game.id }])
  })

  test('signed-out visitors can read nothing and change nothing', async () => {
    await fails(null, `select * from public.games`, [], /permission denied/)
    await fails(null, `select * from public.profiles`, [], /permission denied/)
    await fails(null, `select * from public.game_preview($1)`, [game.invite_code], /permission denied/)
    await fails(null, `select public.create_game(3)`, [], /permission denied/)
    assert.deepEqual(await as(null, `select public.ping()`), [{ ping: 1 }])
  })

  test('nobody writes to the tables directly', async () => {
    await fails('ben', `update public.games set status = 'finished' where id = $1`, [game.id], /permission denied/)
    await fails('ben', `insert into public.seats (game_id, seat, player_id) values ($1, 5, $2)`, [game.id, ID.cat], /permission denied/)
    await fails('ben', `update public.profiles set display_name = 'Ann' where id = $1`, [ID.ann], /permission denied/)
    await fails('ben', `delete from public.seats where game_id = $1`, [game.id], /permission denied/)
  })

  test('only the host adds bots, removes seats and changes the game', async () => {
    await fails('ben', `select public.add_bot($1)`, [game.id], /Only the host/)
    await fails('ben', `select public.update_game($1, 6, '{}')`, [game.id], /Only the host/)
    await fails('cat', `select public.add_bot($1)`, [game.id], /No such game/)
    await as('ann', `select public.add_bot($1, 'novice')`, [game.id])
    const seats = await as('ann', `select seat, bot from public.seats where game_id = $1 order by seat`, [game.id])
    assert.deepEqual(seats.map((s) => s.bot), [null, null, 'novice'])
    await fails('ann', `select public.update_game($1, 2, null)`, [game.id], /More people are seated/)
    await as('ann', `select public.remove_seat($1, 2)`, [game.id])
    await as('ann', `select public.remove_seat($1, 0)`, [game.id]) // the host's own seat stays
    assert.deepEqual((await as('ann', `select seat from public.seats where game_id = $1 order by seat`, [game.id])).map((s) => s.seat), [0, 1])
  })

  test('a full table turns people away', async () => {
    await as('ann', `select public.update_game($1, 3, null)`, [game.id])
    await as('cat', `select public.join_game($1)`, [game.invite_code])
    await fails('dan', `select public.join_game($1)`, [game.invite_code], /table is full/)
    await fails('ann', `select public.add_bot($1)`, [game.id], /table is full/)
  })

  test('a change to the seats touches the game, so players watching hear of it', async () => {
    const at = async () => (await db.query(`select updated_at from public.games where id = $1`, [game.id])).rows[0].updated_at
    const before = await at()
    await new Promise((r) => setTimeout(r, 5))
    await as('cat', `select public.leave_game($1)`, [game.id])
    assert.ok((await at()) > before)
    await as('cat', `select public.join_game($1)`, [game.invite_code])
  })

  test('players leave; the host cancels instead', async () => {
    await as('cat', `select public.leave_game($1)`, [game.id])
    assert.deepEqual(await as('cat', `select * from public.games`), [])
    await fails('ann', `select public.leave_game($1)`, [game.id], /host cancels/)
  })

  test('a started game takes no new players and no lobby changes', async () => {
    await db.query(`update public.games set status = 'playing' where id = $1`, [game.id])
    await fails('dan', `select public.join_game($1)`, [game.invite_code], /already started/)
    await fails('ben', `select public.leave_game($1)`, [game.id], /already started/)
    await fails('ann', `select public.cancel_game($1)`, [game.id], /already started/)
    await db.query(`update public.games set status = 'lobby' where id = $1`, [game.id])
  })

  test('the host cancels: the game and its seats are gone', async () => {
    await as('ann', `select public.cancel_game($1)`, [game.id])
    assert.deepEqual(await db.query(`select * from public.seats where game_id = $1`, [game.id]).then((r) => r.rows), [])
  })

  test('at most 10 lobbies waiting per host', async () => {
    for (let i = 0; i < 10; i++) await as('dan', `select public.create_game(2)`)
    await fails('dan', `select public.create_game(2)`, [], /10 games waiting/)
  })
})
