import type { Theme } from "@/lib/nxtform";

export type ThemePreset = {
  value: Theme;
  label: string;
  group: "signature" | "event";
  eventTag?: string;
  vibe: string;
  swatchClass: string;
};

export type ThemeVisualStyle = {
  previewPanel: string;
  previewTitle: string;
  previewMeta: string;
  previewQuestion: string;
  previewDescription: string;
  previewChip: string;
  input: string;
  optionActive: string;
  optionIdle: string;
  starOn: string;
  starOff: string;
  accent: string;
  progress: string;
  publicPanel: string;
  publicLabel: string;
  publicTitle: string;
  publicButton: string;
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    value: "warm",
    label: "Blush Studio",
    group: "signature",
    vibe: "Soft editorial",
    swatchClass: "bg-[linear-gradient(135deg,_#F6F4E8,_#DC9B9B)]",
  },
  {
    value: "cream",
    label: "Paper Ledger",
    group: "signature",
    vibe: "Classic print",
    swatchClass: "bg-[linear-gradient(135deg,_#F6F4E8,_#E5EEE4)]",
  },
  {
    value: "espresso",
    label: "Verdant Desk",
    group: "signature",
    vibe: "Calm studio",
    swatchClass: "bg-[linear-gradient(135deg,_#E5EEE4,_#C0E1D2)]",
  },
  {
    value: "rose",
    label: "Rose Mint",
    group: "signature",
    vibe: "Lifestyle chic",
    swatchClass: "bg-[linear-gradient(135deg,_#DC9B9B,_#C0E1D2)]",
  },
  {
    value: "wedding",
    label: "Wedding Letterpress",
    group: "event",
    eventTag: "Wedding",
    vibe: "Romantic and formal",
    swatchClass: "bg-[linear-gradient(135deg,_#fff8f8,_#f6e8f4)]",
  },
  {
    value: "birthday",
    label: "Birthday Confetti",
    group: "event",
    eventTag: "Birthday",
    vibe: "Playful celebration",
    swatchClass: "bg-[linear-gradient(135deg,_#fff6d8,_#ffd9e4)]",
  },
  {
    value: "conference",
    label: "Summit Pro",
    group: "event",
    eventTag: "Conference",
    vibe: "Executive keynote",
    swatchClass: "bg-[linear-gradient(135deg,_#eaf2ff,_#dce8ff)]",
  },
  {
    value: "festive",
    label: "Festival Bazaar",
    group: "event",
    eventTag: "Festival",
    vibe: "Bold and vibrant",
    swatchClass: "bg-[linear-gradient(135deg,_#fff0d9,_#ffe1b8)]",
  },
  {
    value: "classroom",
    label: "Classroom Notes",
    group: "event",
    eventTag: "School",
    vibe: "Notebook inspired",
    swatchClass: "bg-[linear-gradient(135deg,_#f3f8ff,_#e4f0ff)]",
  },
  {
    value: "healthcare",
    label: "Clinic Calm",
    group: "event",
    eventTag: "Healthcare",
    vibe: "Clean and trusted",
    swatchClass: "bg-[linear-gradient(135deg,_#edfdfb,_#d8f7f3)]",
  },
];

const THEME_STYLES: Record<Theme, ThemeVisualStyle> = {
  warm: {
    previewPanel: "bg-cream/80 border border-mocha/15 rounded-2xl",
    previewTitle: "text-espresso",
    previewMeta: "text-mocha/70",
    previewQuestion: "text-foreground",
    previewDescription: "text-muted-foreground",
    previewChip: "bg-mocha/10 text-mocha border border-mocha/20",
    input: "bg-cream/80 border-mocha/15 focus:ring-mocha/30",
    optionActive: "border-mocha bg-mocha/10",
    optionIdle: "border-mocha/15 bg-cream/60 hover:bg-cream/80",
    starOn: "fill-mocha text-mocha",
    starOff: "text-mocha/30",
    accent: "accent-mocha",
    progress: "from-mocha to-espresso",
    publicPanel: "glass-panel rounded-3xl",
    publicLabel: "text-mocha",
    publicTitle: "text-espresso",
    publicButton: "bg-espresso text-cream hover:bg-mocha",
  },
  cream: {
    previewPanel: "bg-[#f8f6ef] border border-[#dccfb0] rounded-2xl",
    previewTitle: "text-[#5a4b2f]",
    previewMeta: "text-[#8c7a58]",
    previewQuestion: "text-[#4b3e29]",
    previewDescription: "text-[#7f6f51]",
    previewChip: "bg-[#efe3c9] text-[#7a5a2a] border border-[#d8c79f]",
    input: "bg-[#fffdf7] border-[#d8c79f] focus:ring-[#c8ae74]/40",
    optionActive: "border-[#c8ae74] bg-[#efe3c9]",
    optionIdle: "border-[#d8c79f] bg-[#fbf7ed] hover:bg-[#f4ecd9]",
    starOn: "fill-[#b78f4f] text-[#b78f4f]",
    starOff: "text-[#d5c39f]",
    accent: "accent-[#b78f4f]",
    progress: "from-[#c8ae74] to-[#8f6a2f]",
    publicPanel: "bg-[#f8f6ef] border border-[#dccfb0] shadow-soft rounded-3xl",
    publicLabel: "text-[#8f6a2f]",
    publicTitle: "text-[#5a4b2f]",
    publicButton: "bg-[#8f6a2f] text-[#fff8ec] hover:bg-[#785a28]",
  },
  espresso: {
    previewPanel: "bg-[#f0f5f0] border border-[#b7c8b7] rounded-[28px]",
    previewTitle: "text-[#2f4f3f]",
    previewMeta: "text-[#5f7968]",
    previewQuestion: "text-[#244032]",
    previewDescription: "text-[#5f7968]",
    previewChip: "bg-[#d9e7dc] text-[#365745] border border-[#a9bea9]",
    input: "bg-[#f7fbf7] border-[#a9bea9] focus:ring-[#5f7968]/35",
    optionActive: "border-[#5f7968] bg-[#d9e7dc]",
    optionIdle: "border-[#a9bea9] bg-[#edf4ee] hover:bg-[#e2ede4]",
    starOn: "fill-[#5f7968] text-[#5f7968]",
    starOff: "text-[#9cb2a1]",
    accent: "accent-[#4f705d]",
    progress: "from-[#8aa895] to-[#2f4f3f]",
    publicPanel: "bg-[#f0f5f0] border border-[#b7c8b7] shadow-soft rounded-3xl",
    publicLabel: "text-[#5f7968]",
    publicTitle: "text-[#2f4f3f]",
    publicButton: "bg-[#2f4f3f] text-[#ecf7ef] hover:bg-[#243e31]",
  },
  rose: {
    previewPanel: "bg-[#f8eff2] border border-[#ddb9c8] rounded-3xl",
    previewTitle: "text-[#6a3f50]",
    previewMeta: "text-[#8c6272]",
    previewQuestion: "text-[#533241]",
    previewDescription: "text-[#8c6272]",
    previewChip: "bg-[#f0d6e1] text-[#7b4e61] border border-[#d6a7bb]",
    input: "bg-[#fff8fa] border-[#d6a7bb] focus:ring-[#b57991]/35",
    optionActive: "border-[#b57991] bg-[#f0d6e1]",
    optionIdle: "border-[#d6a7bb] bg-[#faeef3] hover:bg-[#f4e2ea]",
    starOn: "fill-[#b57991] text-[#b57991]",
    starOff: "text-[#d8b2c1]",
    accent: "accent-[#b57991]",
    progress: "from-[#d5a0b4] to-[#6a3f50]",
    publicPanel: "bg-[#f8eff2] border border-[#ddb9c8] shadow-soft rounded-3xl",
    publicLabel: "text-[#8c6272]",
    publicTitle: "text-[#6a3f50]",
    publicButton: "bg-[#7f4f63] text-[#fff2f7] hover:bg-[#6a3f50]",
  },
  wedding: {
    previewPanel: "bg-[radial-gradient(circle_at_top,_#fff,_#fff6fb_55%,_#f6edf7)] border border-[#e8cedf] rounded-[32px]",
    previewTitle: "text-[#6f4658]",
    previewMeta: "text-[#947082]",
    previewQuestion: "text-[#5e3f4f]",
    previewDescription: "text-[#8b6d7d]",
    previewChip: "bg-[#f9e9f2] text-[#7f4f67] border border-[#e8cedf]",
    input: "bg-[#fffcff] border-[#dfbdd0] focus:ring-[#bb83a0]/40",
    optionActive: "border-[#bb83a0] bg-[#f8e4ee]",
    optionIdle: "border-[#dfbdd0] bg-[#fff6fb] hover:bg-[#fbeef5]",
    starOn: "fill-[#bb83a0] text-[#bb83a0]",
    starOff: "text-[#dfbdd0]",
    accent: "accent-[#bb83a0]",
    progress: "from-[#d8a5bf] to-[#8f5b74]",
    publicPanel: "bg-[linear-gradient(180deg,_#fffdfd,_#fff4fb)] border border-[#e8cedf] shadow-[0_20px_45px_-28px_rgba(153,88,126,0.55)] rounded-[32px]",
    publicLabel: "text-[#9b6f84]",
    publicTitle: "text-[#6f4658]",
    publicButton: "bg-[#8f5b74] text-[#fff6fa] hover:bg-[#7a4d63]",
  },
  birthday: {
    previewPanel: "bg-[linear-gradient(165deg,_#fffef5,_#fff6d8_45%,_#ffe3ec)] border border-[#f2d5a0] rounded-[30px]",
    previewTitle: "text-[#8a4d22]",
    previewMeta: "text-[#ab7045]",
    previewQuestion: "text-[#7a3f1a]",
    previewDescription: "text-[#9f6b42]",
    previewChip: "bg-[#ffe9b8] text-[#8a4d22] border border-[#f2d5a0]",
    input: "bg-[#fffaf1] border-[#efc889] focus:ring-[#e3a448]/45",
    optionActive: "border-[#e3a448] bg-[#ffe8bb]",
    optionIdle: "border-[#efc889] bg-[#fff4da] hover:bg-[#ffeec6]",
    starOn: "fill-[#d88a1f] text-[#d88a1f]",
    starOff: "text-[#f0c27a]",
    accent: "accent-[#d88a1f]",
    progress: "from-[#ffb347] via-[#ff8e72] to-[#ff6ea8]",
    publicPanel: "bg-[linear-gradient(180deg,_#fffdf4,_#fff6d9)] border border-[#f2d5a0] shadow-[0_18px_40px_-24px_rgba(213,136,31,0.6)] rounded-[30px]",
    publicLabel: "text-[#ba6b3a]",
    publicTitle: "text-[#8a4d22]",
    publicButton: "bg-[#d88a1f] text-[#fff9ec] hover:bg-[#bc751a]",
  },
  conference: {
    previewPanel: "bg-[linear-gradient(165deg,_#f8fbff,_#ecf3ff)] border border-[#c9daf8] rounded-2xl",
    previewTitle: "text-[#264a8a]",
    previewMeta: "text-[#4e6fa8]",
    previewQuestion: "text-[#1f3e75]",
    previewDescription: "text-[#5877ab]",
    previewChip: "bg-[#dce8ff] text-[#335d9f] border border-[#c0d3f6]",
    input: "bg-[#fdfefe] border-[#b6ccf0] focus:ring-[#5074b7]/35",
    optionActive: "border-[#5074b7] bg-[#dce8ff]",
    optionIdle: "border-[#b6ccf0] bg-[#eef4ff] hover:bg-[#e1ecff]",
    starOn: "fill-[#5074b7] text-[#5074b7]",
    starOff: "text-[#9fb5dd]",
    accent: "accent-[#5074b7]",
    progress: "from-[#6a90d8] to-[#21447e]",
    publicPanel: "bg-[#f6faff] border border-[#c9daf8] shadow-soft rounded-2xl",
    publicLabel: "text-[#5074b7]",
    publicTitle: "text-[#264a8a]",
    publicButton: "bg-[#264a8a] text-[#eff4ff] hover:bg-[#1f3e75]",
  },
  festive: {
    previewPanel: "bg-[linear-gradient(170deg,_#fff8e8,_#ffe9ca_55%,_#ffd7a8)] border border-[#f2c27f] rounded-[26px]",
    previewTitle: "text-[#8a3e12]",
    previewMeta: "text-[#af6227]",
    previewQuestion: "text-[#7f3510]",
    previewDescription: "text-[#aa6330]",
    previewChip: "bg-[#ffdca8] text-[#8a3e12] border border-[#f2c27f]",
    input: "bg-[#fff6e4] border-[#efb96e] focus:ring-[#df8f3f]/40",
    optionActive: "border-[#df8f3f] bg-[#ffe0b2]",
    optionIdle: "border-[#efb96e] bg-[#ffefd0] hover:bg-[#ffe6bf]",
    starOn: "fill-[#d17320] text-[#d17320]",
    starOff: "text-[#f0bd78]",
    accent: "accent-[#d17320]",
    progress: "from-[#ffb86b] via-[#ff8f45] to-[#d55422]",
    publicPanel: "bg-[linear-gradient(180deg,_#fff9ee,_#ffe9c9)] border border-[#f2c27f] shadow-[0_18px_36px_-22px_rgba(209,115,32,0.55)] rounded-[26px]",
    publicLabel: "text-[#af6227]",
    publicTitle: "text-[#8a3e12]",
    publicButton: "bg-[#b8511f] text-[#fff5e9] hover:bg-[#9e451b]",
  },
  classroom: {
    previewPanel: "bg-[repeating-linear-gradient(180deg,_#f7fbff,_#f7fbff_30px,_#eff5ff_31px)] border border-[#c3d7f2] rounded-xl",
    previewTitle: "text-[#2f4f74]",
    previewMeta: "text-[#5e7da1]",
    previewQuestion: "text-[#284464]",
    previewDescription: "text-[#5e7da1]",
    previewChip: "bg-[#e3efff] text-[#335678] border border-[#c3d7f2]",
    input: "bg-white border-[#b8cfea] focus:ring-[#6d8fb6]/35",
    optionActive: "border-[#6d8fb6] bg-[#e3efff]",
    optionIdle: "border-[#b8cfea] bg-[#f3f8ff] hover:bg-[#e8f2ff]",
    starOn: "fill-[#5d82ab] text-[#5d82ab]",
    starOff: "text-[#acc2db]",
    accent: "accent-[#5d82ab]",
    progress: "from-[#8db0da] to-[#3f6087]",
    publicPanel: "bg-[repeating-linear-gradient(180deg,_#f8fbff,_#f8fbff_30px,_#edf4ff_31px)] border border-[#c3d7f2] shadow-soft rounded-xl",
    publicLabel: "text-[#5e7da1]",
    publicTitle: "text-[#2f4f74]",
    publicButton: "bg-[#3f6087] text-[#eef5ff] hover:bg-[#335170]",
  },
  healthcare: {
    previewPanel: "bg-[linear-gradient(165deg,_#f5fffd,_#ebfffb)] border border-[#bdeee6] rounded-2xl",
    previewTitle: "text-[#1f5b57]",
    previewMeta: "text-[#4f8a84]",
    previewQuestion: "text-[#1a4c48]",
    previewDescription: "text-[#4f8a84]",
    previewChip: "bg-[#d8f7f3] text-[#21615d] border border-[#bdeee6]",
    input: "bg-[#fcfffe] border-[#9adfd5] focus:ring-[#3aa79a]/35",
    optionActive: "border-[#3aa79a] bg-[#d8f7f3]",
    optionIdle: "border-[#9adfd5] bg-[#ecfdf9] hover:bg-[#e0fbf6]",
    starOn: "fill-[#2f9388] text-[#2f9388]",
    starOff: "text-[#97d9d1]",
    accent: "accent-[#2f9388]",
    progress: "from-[#66d3c6] to-[#1f6f67]",
    publicPanel: "bg-[linear-gradient(180deg,_#f8fffe,_#ecfffb)] border border-[#bdeee6] shadow-soft rounded-2xl",
    publicLabel: "text-[#4f8a84]",
    publicTitle: "text-[#1f5b57]",
    publicButton: "bg-[#1f6f67] text-[#eafff9] hover:bg-[#185a54]",
  },
};

export function getThemeStyles(theme: Theme | undefined): ThemeVisualStyle {
  return THEME_STYLES[theme ?? "warm"];
}

export function getThemePreset(theme: Theme | undefined): ThemePreset {
  return THEME_PRESETS.find((preset) => preset.value === (theme ?? "warm")) ?? THEME_PRESETS[0];
}
