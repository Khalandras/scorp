export const OG_SIZE = { width: 1200, height: 630 } as const;

const CORMORANT_600 =
  "https://fonts.gstatic.com/s/cormorantgaramond/v16/co3WmXslslEBhCycpwQnrtUf-I2Cs7e.woff";
const DM_SANS_500 =
  "https://fonts.gstatic.com/s/dmsans/v15/rP2Hp2ywxg089UriCZ2IHSeH.woff";

export async function loadOgFonts(): Promise<
  { name: string; data: ArrayBuffer; weight: 600 | 500; style: "normal" }[]
> {
  const [display, sans] = await Promise.all([
    fetch(CORMORANT_600).then((r) => r.arrayBuffer()),
    fetch(DM_SANS_500).then((r) => r.arrayBuffer()),
  ]);
  return [
    { name: "Cormorant", data: display, weight: 600, style: "normal" },
    { name: "DM Sans", data: sans, weight: 500, style: "normal" },
  ];
}

export const OG_BRAND = {
  bg: "#08090b",
  gold: "#c9a227",
  goldDim: "#8a7020",
  text: "#f2efe8",
  muted: "#9a958c",
} as const;
