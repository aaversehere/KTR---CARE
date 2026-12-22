import { expect, test } from "vitest";
import { draw, quiz, reaction } from "../src/quiz";
test("50 soal, dua sesi berurutan tidak mengulang soal dan kunci tetap cocok", () => {
  expect(new Set(quiz.map((q) => q[0])).size).toBe(50);
  let prev: number[] = [];
  for (let i = 0; i < 100; i++) {
    const { ids, questions } = draw(prev);
    expect(new Set([...prev, ...ids]).size).toBe(prev.length + 10);
    questions.forEach(([_, options, correct], k) => {
      const original = quiz[ids[k] - 1];
      expect(options[correct]).toBe(original[1][original[2]]);
    });
    prev = ids;
  }
  expect(
    [0, 50, 60, 70, 80, 90, 100].map((s) => Array.from(reaction(s))[0]),
  ).toEqual(Array.from("💪💪😊😊🥳🥳🏆"));
});
