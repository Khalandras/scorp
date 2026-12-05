export function LedgerSealParchmentFilter() {
  return (
    <svg aria-hidden className="ledger-seal__svg-defs" width={0} height={0}>
      <defs>
        <filter id="ledger-parchment-burn" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={4} seed={11} result="noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale={11}
            xChannelSelector="R"
            yChannelSelector="G"
            result="warpedSeal"
          />
          <feImage id="ledger-radial-burn-map" x={0} y={0} width={300} height={300} result="radialGrad" />
          <feBlend in="noise" in2="radialGrad" mode="multiply" result="combinedBurn" />
          <feComponentTransfer in="combinedBurn" result="burnHole">
            <feFuncR type="discrete" tableValues="0 0 0 1 1 1 1 1 1 1" />
            <feFuncG type="discrete" tableValues="0 0 0 1 1 1 1 1 1 1" />
            <feFuncB type="discrete" tableValues="0 0 0 1 1 1 1 1 1 1" />
          </feComponentTransfer>
          <feColorMatrix
            in="burnHole"
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1 0 0 0 0"
            result="alphaMask"
          />
          <feComposite in="alphaMask" in2="SourceAlpha" operator="in" result="circularMask" />
          <feMorphology in="circularMask" operator="dilate" radius={4} result="dilatedMask" />
          <feComposite in="dilatedMask" in2="circularMask" operator="out" result="emberEdge" />
          <feComposite in="emberEdge" in2="SourceAlpha" operator="in" result="clippedEmberEdge" />
          <feFlood floodColor="#c9a227" floodOpacity={1} result="fireColor" />
          <feComposite in="fireColor" in2="clippedEmberEdge" operator="in" result="glowingRim" />
          <feGaussianBlur in="glowingRim" stdDeviation={2.5} result="blurredRim" />
          <feComposite in="warpedSeal" in2="circularMask" operator="in" result="cutSeal" />
          <feMerge>
            <feMergeNode in="cutSeal" />
            <feMergeNode in="blurredRim" />
            <feMergeNode in="glowingRim" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}