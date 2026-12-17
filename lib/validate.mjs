// A small JSON Schema checker: the subset the kit's schemas use (type or a list of types, const, enum, required, properties,
// additionalProperties as a schema, items, pattern). No dependencies, so `tdk` runs from a fresh clone.
export function validate(schema, value, path = '$') {
  const errs = [];
  const t = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : Number.isInteger(v) ? 'integer' : typeof v);
  if ('const' in schema && value !== schema.const) errs.push(`${path}: must be ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value)) errs.push(`${path}: must be one of ${schema.enum.join(', ')}`);
  if (schema.type) {
    const one = (ty) => (ty === 'number' ? typeof value === 'number' : ty === 'integer' ? Number.isInteger(value) : t(value) === ty);
    const types = [].concat(schema.type);
    if (!types.some(one)) return [...errs, `${path}: expected ${types.join(' or ')}, got ${t(value)}`];
  }
  if (schema.pattern && typeof value === 'string' && !new RegExp(schema.pattern).test(value)) errs.push(`${path}: "${value}" doesn't match ${schema.pattern}`);
  if (t(value) === 'object') {
    for (const k of schema.required || []) if (!(k in value)) errs.push(`${path}: missing "${k}"`);
    for (const [k, v] of Object.entries(value)) {
      if (schema.properties && schema.properties[k]) errs.push(...validate(schema.properties[k], v, `${path}.${k}`));
      else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') errs.push(...validate(schema.additionalProperties, v, `${path}.${k}`));
    }
  }
  if (t(value) === 'array' && schema.items) value.forEach((v, i) => errs.push(...validate(schema.items, v, `${path}[${i}]`)));
  return errs;
}
