const DURATION_MS = 3500;
let timer = 0;

export function toast(message) {
  const element = document.getElementById('toast');
  element.textContent = message;
  element.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (element.hidden = true), DURATION_MS);
}
