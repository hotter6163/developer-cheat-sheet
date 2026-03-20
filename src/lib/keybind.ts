const KEY_SYMBOLS: Record<string, string> = {
  "Cmd": "\u2318", "Command": "\u2318", "Super": "\u2318",
  "Ctrl": "\u2303", "Control": "\u2303",
  "Alt": "\u2325", "Option": "\u2325",
  "Shift": "\u21E7",
  "Enter": "\u23CE", "Return": "\u23CE", "CR": "\u23CE",
  "Tab": "\u21E5", "Esc": "\u238B", "Escape": "\u238B",
  "Space": "\u2423", "space": "\u2423",
  "Backspace": "\u232B", "Delete": "\u2326",
  "Up": "\u2191", "Down": "\u2193", "Left": "\u2190", "Right": "\u2192",
};

export function parseKeys(keys: string): string[] {
  // Handle tmux prefix: "C-b %" -> ["\u2303", "b", "%"]
  if (/^[CM]-\w/.test(keys)) {
    const parts = keys.split(/\s+/);
    const result: string[] = [];
    for (const part of parts) {
      const match = part.match(/^([CM])-(.+)$/);
      if (match) {
        result.push(match[1] === "C" ? "\u2303" : "\u2325");
        result.push(match[2]);
      } else {
        result.push(KEY_SYMBOLS[part] || part);
      }
    }
    return result;
  }
  // Handle modifier+key: "Cmd+Shift+K"
  if (keys.includes("+")) {
    return keys.split("+").map(k => KEY_SYMBOLS[k.trim()] || k.trim());
  }
  // Handle <leader> prefix
  if (keys.startsWith("<leader>")) {
    return ["Space", ...keys.replace("<leader>", "").split("")];
  }
  // Handle vim multi-char: "gg", "ciw"
  if (/^[a-z]{2,}$/.test(keys) && !KEY_SYMBOLS[keys]) {
    return keys.split("");
  }
  return [KEY_SYMBOLS[keys] || keys];
}
