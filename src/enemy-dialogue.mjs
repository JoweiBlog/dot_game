const dialogue = {
  'office-worker': ['有空吗？', '我就问一句。', '帮我看一眼？', '占用你一分钟。'],
  'blame-shifter': ['这个之前是你跟的吧？', '我以为你已经处理了。', '这事得找上一位。', '我只是帮忙转发。'],
};

export function createDialogue(type, index, now) {
  return {
    lines: dialogue[type] ?? [],
    once: type === 'blame-shifter',
    lastLine: -1,
    nextAt: type === 'blame-shifter' ? now : now + 1.4 + (index % 4) * 0.45,
    until: 0,
    text: '',
  };
}

export function updateDialogue(enemy, now, random = Math.random) {
  const speech = enemy.speech;
  if (!speech.lines.length || enemy.hit || now < speech.nextAt) return;
  const count = speech.lines.length;
  let line = 0;
  if (count > 1) {
    const skipPrevious = speech.lastLine >= 0;
    line = Math.floor(random() * (count - Number(skipPrevious)));
    if (skipPrevious && line >= speech.lastLine) line++;
  }
  speech.lastLine = line;
  speech.text = speech.lines[line];
  speech.until = now + 1.45;
  speech.nextAt = speech.once ? Infinity : now + 5.5 + random() * 2;
}
