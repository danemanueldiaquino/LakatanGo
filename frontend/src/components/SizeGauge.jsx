export default function SizeGauge({
  className = 'mt-10 w-full max-w-xl text-forest',
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 560 372"
      role="img"
      aria-label="Three Lakatan sizes: Grade A extra large, Grade B large, Grade C medium"
    >
      <defs>
        <symbol id="lakatan-banana" viewBox="0 0 200 60">
          <path
            d="M6 14C50 62 150 62 194 8C190 3 185 4 183 9C146 44 54 44 15 6C10 3 7 8 6 14Z"
            className="fill-forest"
          />
          <g className="fill-banana" opacity=".75">
            <circle cx="52" cy="30" r="1.6" />
            <circle cx="78" cy="38" r="1.6" />
            <circle cx="104" cy="40" r="1.6" />
            <circle cx="130" cy="37" r="1.6" />
            <circle cx="154" cy="30" r="1.6" />
            <circle cx="92" cy="34" r="1.2" />
            <circle cx="118" cy="36" r="1.2" />
          </g>
        </symbol>
      </defs>
      <g stroke="currentColor" strokeWidth="2">
        <line x1="0" y1="14" x2="560" y2="14" />
        <path d="M0 14v18M100 14v18M200 14v18M300 14v18M400 14v18M500 14v18" />
        <path
          d="M20 14v8M40 14v8M60 14v8M80 14v8M120 14v8M140 14v8M160 14v8M180 14v8M220 14v8M240 14v8M260 14v8M280 14v8M320 14v8M340 14v8M360 14v8M380 14v8M420 14v8M440 14v8M460 14v8M480 14v8M520 14v8M540 14v8"
          strokeWidth="1.5"
        />
      </g>
      <use href="#lakatan-banana" x="0" y="52" width="360" height="108" />
      <line
        x1="0"
        y1="164"
        x2="560"
        y2="164"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="380"
        y="116"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        A
      </text>
      <text x="434" y="96" fontSize="15" fontWeight="700" fill="currentColor">
        Grade A
      </text>
      <text x="434" y="116" fontSize="15" fill="currentColor">
        Extra Large
      </text>
      <use href="#lakatan-banana" x="0" y="176" width="300" height="90" />
      <line
        x1="0"
        y1="270"
        x2="560"
        y2="270"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="320"
        y="228"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        B
      </text>
      <text x="374" y="208" fontSize="15" fontWeight="700" fill="currentColor">
        Grade B
      </text>
      <text x="374" y="228" fontSize="15" fill="currentColor">
        Large
      </text>
      <use href="#lakatan-banana" x="0" y="282" width="240" height="72" />
      <line
        x1="0"
        y1="358"
        x2="560"
        y2="358"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        opacity=".5"
      />
      <text
        x="260"
        y="330"
        className="font-stencil"
        fontSize="64"
        fontWeight="900"
        fill="currentColor"
      >
        C
      </text>
      <text x="314" y="310" fontSize="15" fontWeight="700" fill="currentColor">
        Grade C
      </text>
      <text x="314" y="330" fontSize="15" fill="currentColor">
        Medium
      </text>
    </svg>
  )
}
