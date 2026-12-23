/**
 * Gabarit HTML sûr : tout ce qui est inséré est échappé, sauf un autre `html`.
 * Les cours viennent de textes extérieurs, donc jamais de concaténation à la main.
 */
class SafeHtml {
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

function render(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === null || value === undefined || value === false) return '';
  return escape(value);
}

export const html = (strings, ...values) =>
  new SafeHtml(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));
