// Aturan tes: benar +3, salah -1, tidak menjawab 0.
interface Score { right: number; wrong: number; blank: number; points: number; max: number }

function scoreQuiz(quiz: Quiz, picks: (number | null)[]): Score {
  let right = 0, wrong = 0, blank = 0;
  quiz.questions.forEach((q, i) => {
    const p = picks[i];
    if (p === null || p === undefined) blank++;
    else if (p === q.answer) right++;
    else wrong++;
  });
  return { right, wrong, blank, points: right * 3 - wrong, max: quiz.questions.length * 3 };
}
