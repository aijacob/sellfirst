// Minimal argument parser: --key value, --key=value, boolean flags, repeats.

export class UsageError extends Error {}

/**
 * @param {string[]} argv
 * @param {{bool?: string[], multi?: string[], known?: string[]}} spec
 */
export function parseArgs(argv, spec = {}) {
  const bool = new Set(spec.bool || []);
  const multi = new Set(spec.multi || []);
  const known = spec.known ? new Set([...spec.known, ...bool, ...multi, 'json', 'dir', 'help']) : null;
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') {
      positional.push(...argv.slice(i + 1));
      break;
    }
    if (!a.startsWith('--') || a.length < 3) {
      if (a === '-h') flags.help = true;
      else positional.push(a);
      continue;
    }
    let key = a.slice(2);
    let value;
    const eq = key.indexOf('=');
    if (eq >= 0) {
      value = key.slice(eq + 1);
      key = key.slice(0, eq);
    }
    if (known && !known.has(key)) {
      const near = [...known].find((k) => k.startsWith(key) || key.startsWith(k));
      throw new UsageError(`unknown option --${key}${near ? ` (did you mean --${near}?)` : ''}`);
    }
    if (bool.has(key) || key === 'json' || key === 'help') {
      flags[camel(key)] = value === undefined ? true : value !== 'false';
      continue;
    }
    if (value === undefined) {
      value = argv[i + 1];
      if (value === undefined || (value.startsWith('--') && value.length > 2)) {
        throw new UsageError(`option --${key} needs a value`);
      }
      i++;
    }
    const k = camel(key);
    if (multi.has(key)) (flags[k] ||= []).push(value);
    else flags[k] = value;
  }
  return { flags, positional };
}

function camel(s) {
  return s.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
}
