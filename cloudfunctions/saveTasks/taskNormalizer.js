function normalizeDateConfidence(dateConfidence) {
  if (['high', 'medium', 'low'].includes(dateConfidence)) return dateConfidence
  return 'low'
}

function normalizeStringList(value) {
  const list = Array.isArray(value)
    ? value
    : String(value || '').split(/[、,，\n]/)

  return list
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item, index, items) => items.indexOf(item) === index)
}

module.exports = {
  normalizeDateConfidence,
  normalizeStringList
}
