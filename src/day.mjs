// Turns what the sources said into what the page shows today.
import { skyOn } from './calendar.mjs';
import { countedOn, freshWalks, lakeLanterns, questionOn } from './facts.mjs';
import { sceneFor } from './place.mjs';

const PRINTS_PER_WALK = 5;

export function dayOf(date, { walks, questions, duck, tended, answers }) {
  const sky = skyOn(date);
  return {
    date, sky, tended,
    scene: sceneFor(duck),
    duckLine: duck.line,
    question: questionOn(questions, date),
    questionUrl: answers.url,
    wishes: answers.wishes,
    lanterns: lakeLanterns(walks, sky.lanternMoon),
    counted: countedOn(walks.notes, date),
    freshPrints: freshWalks(walks.notes, date) * PRINTS_PER_WALK,
  };
}
