function scenarioField(field) {
  return field.name && (field.type === 'number' || field.type === 'select-one')
}

export function applyQueryParams(fields, search) {
  const params = new URLSearchParams(search)
  for (const field of fields) {
    if (!scenarioField(field)) continue
    const values = params.getAll(field.name)
    if (values.length !== 1) continue
    const value = values[0]
    if (field.type === 'select-one') {
      if (![...field.options].some(option => option.value === value)) continue
    } else {
      if (!/^-?(?:\d+|\d*\.\d+)(?:e[+-]?\d+)?$/i.test(value)) continue
      const n = Number(value)
      if (!Number.isFinite(n) || n < Number(field.min) || (field.max && n > Number(field.max))) continue
      if (field.dataset?.positive !== undefined && n <= 0) continue
      if (field.step === '1' && !Number.isInteger(n)) continue
    }
    field.value = value
  }
}

export function scenarioURL(href, fields) {
  const url = new URL(href)
  url.search = ''
  for (const field of fields) {
    if (scenarioField(field)) url.searchParams.set(field.name,field.value)
  }
  return url.href
}
