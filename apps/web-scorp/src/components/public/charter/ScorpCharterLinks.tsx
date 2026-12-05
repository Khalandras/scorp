import type { LinkGeometry, LinkPoint } from "@/lib/charter-constellation";
import type { CharterPillar } from "@/lib/charter-constellation";

type ScorpCharterLinksProps = {
  pillars: CharterPillar[];
  geometry: LinkGeometry | null;
  hub: LinkPoint;
  activeIndex: number;
  linkAnimKey: number;
  animateLinks: boolean;
};

export function ScorpCharterLinks({
  pillars,
  geometry,
  hub,
  activeIndex,
  linkAnimKey,
  animateLinks,
}: ScorpCharterLinksProps) {
  const tokens = geometry?.tokens ?? pillars.map(() => hub);

  return (
    <g className="scorp-charter-links">
      {pillars.map((pillar, index) => {
        const token = tokens[index] ?? hub;
        const isActive = index === activeIndex;
        return (
          <line
            key={`${pillar.id}-${linkAnimKey}`}
            x1={hub.x}
            y1={hub.y}
            x2={token.x}
            y2={token.y}
            className={`scorp-charter-link${isActive ? " scorp-charter-link--active" : ""}${
              isActive && animateLinks ? " scorp-charter-link--draw" : ""
            }`}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
          />
        );
      })}
    </g>
  );
}
