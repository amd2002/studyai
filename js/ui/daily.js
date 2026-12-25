import { dailyPlan, mastery } from '../core/daily.js';
import { lessonNumber } from '../core/lesson-order.js';
import { html } from './html.js';

/** La séance du jour, en haut du parcours. */

const SKILLS = [
  { id: 'read', name: 'Lire' },
  { id: 'understand', name: 'Comprendre' },
  { id: 'write', name: 'Écrire' },
];

const partRow = ({ name, sign, detail, state }) =>
  html`<li class="daily-part is-${state}">
    <i lang="zh" aria-hidden="true">${state === 'done' ? '✓' : sign}</i>
    <div><b>${name}</b><span>${detail}</span></div>
  </li>`;

const skillBar = ({ name }, value) =>
  html`<div class="skill">
    <span>${name}</span>
    <div class="progress"><i style="width:${Math.round(value * 100)}%"></i></div>
    <b>${Math.round(value * 100)} %</b>
  </div>`;

const restMessage = (hasMore) =>
  hasMore
    ? 'Séance finie. Reviens demain : tu retiendras mieux en laissant passer une nuit.'
    : 'Séance finie. Envoie la leçon suivante à Claude pour continuer le livre.';

/** @param {import('../core/exercises.js').Context} context  seulement les cours du livre */
export function dailyCard(context) {
  const plan = dailyPlan(context);
  if (!plan) return null;
  const { course, day, days, parts, hasMore, isResting } = plan;
  const number = lessonNumber(course);
  const skills = mastery(context.progress, course);
  return html`<div class="daily">
    <h2>Ta séance du jour</h2>
    <p class="daily-course"><span lang="zh">${course.title.zh}</span> ${course.title.py}</p>
    <p>${number !== null && `Leçon ${number} · `}${course.title.fr} · partie ${day} sur ${days}</p>
    ${
      isResting
        ? html`<p class="daily-rest">${restMessage(hasMore)}</p>
            <button class="button-outline is-wide" data-action="daily">Une séance de plus</button>`
        : html`<ul>
              ${parts.map(partRow)}
            </ul>
            <button class="button-primary" data-action="daily">
              ${parts[0].state === 'done' ? 'Continuer' : 'Commencer'}
            </button>`
    }
    <div class="skills" aria-label="Maîtrise de cette leçon">
      ${SKILLS.map((skill) => skillBar(skill, skills[skill.id]))}
    </div>
  </div>`;
}
