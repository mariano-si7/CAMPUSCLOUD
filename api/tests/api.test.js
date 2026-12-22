const test = require('node:test')
const assert = require('node:assert/strict')

const app = require('../src/app')
const { parsePositiveInt, mapSqlError } = require('../src/utils/sql-helpers')

test('parsePositiveInt accepts valid 32-bit positive integers and rejects invalid values', () => {
  assert.equal(parsePositiveInt(1), 1)
  assert.equal(parsePositiveInt('42'), 42)
  assert.equal(parsePositiveInt(2147483647), 2147483647)

  assert.equal(parsePositiveInt(0), null)
  assert.equal(parsePositiveInt(-5), null)
  assert.equal(parsePositiveInt(3.14), null)
  assert.equal(parsePositiveInt('abc'), null)
  assert.equal(parsePositiveInt(2147483648), null)
  assert.equal(parsePositiveInt(null), null)
  assert.equal(parsePositiveInt(undefined), null)
})

test('mapSqlError maps SQL Server unique/PK and FK constraint errors to HTTP 409', () => {
  const dupPk = mapSqlError({ number: 2627 })
  assert.equal(dupPk.status, 409)
  assert.match(dupPk.mensaje, /identificador|único/i)

  const dupUnique = mapSqlError({ originalError: { info: { number: 2601 } } })
  assert.equal(dupUnique.status, 409)

  const fkViolation = mapSqlError({ number: 547 })
  assert.equal(fkViolation.status, 409)
  assert.match(fkViolation.mensaje, /integridad referencial/i)

  assert.equal(mapSqlError({ number: 9999 }), null)
  assert.equal(mapSqlError(null), null)
})

test('CampusCloud HTTP API validates routes, JSON payloads, and parameters', async (t) => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s))
  })
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`

  t.after(() => new Promise((resolve) => server.close(resolve)))

  await t.test('GET / returns polyglot API status banner', async () => {
    const res = await fetch(`${baseUrl}/`)
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.match(body.message, /CampusCloud API/i)
    assert.match(body.message, /MongoDB/i)
    assert.match(body.message, /SQL Server/i)
  })

  await t.test('POST /api/estudiantes rejects malformed JSON with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/estudiantes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"matricula": '
    })
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /JSON inválido/i)
  })

  await t.test('GET /api/estudiantes/:id rejects non-positive IDs with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/estudiantes/abc`)
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /entero positivo/i)
  })

  await t.test('POST /api/estudiantes rejects missing required fields with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/estudiantes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ matricula: '20260001' })
    })
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /obligatorios/i)
  })

  await t.test('PUT /api/estudiantes/:id rejects empty update payloads with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/estudiantes/1`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    })
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /al menos un campo/i)
  })

  await t.test('GET /api/servicios/:id rejects zero ID with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/servicios/0`)
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /entero positivo/i)
  })

  await t.test('POST /api/servicios rejects blank nombre with HTTP 400', async () => {
    const res = await fetch(`${baseUrl}/api/servicios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: '   ' })
    })
    assert.equal(res.status, 400)
    const body = await res.json()
    assert.match(body.mensaje, /nombre es obligatorio/i)
  })
})
