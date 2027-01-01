// Luật của tình huống có mạng và phần thưởng. Không đụng tới giao diện.
export const LIVES = 3;

export const pickRun = (mission, rand = Math.random) =>
  mission.stages.map(stage => stage[Math.floor(rand() * stage.length)]);

// Điểm: 2 cho mỗi câu đúng; thắng lần đầu trong ngày được thêm 20. Chơi là có ít nhất 1 điểm để tính ngày học.
export function finishMission(s, id, { right, won }, today) {
  const all = s.missions ||= {};
  const m = all[id] ||= { wins: 0, winDay: null };
  const bonus = won && m.winDay !== today ? 20 : 0;
  if (won) { m.wins += 1; m.winDay = today; }
  return Math.max(1, right * 2 + bonus);
}
