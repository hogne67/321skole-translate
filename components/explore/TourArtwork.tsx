export function TourArtwork({ assignment = false }: { assignment?: boolean }) {
  return <svg className="tour-art" viewBox="0 0 252 136" aria-hidden="true" fill="none">
    <g stroke={assignment ? "#c8c0e6" : "#a5d1c1"} strokeWidth="1.15">
      <path d="M33 110C6 101 4 82 16 66S27 40 60 43 89 6 118 8M228 26c-13 13 20 32 10 56s-45 12-60 38" />
      <path d="M45 103c-18-6-31-14-18-31s11-21 34-20 27-33 55-34M215 21c-11 24 23 41 9 61s-41 8-53 31" />
      <path d="M49 92c-16-7-6-30 17-30s23-27 48-32m91-9c-9 23 24 40 9 55s-38 10-49 29" />
    </g>
    {assignment ? <g strokeLinejoin="round" strokeLinecap="round">
      <g transform="rotate(-9 120 70)">
        <rect x="75" y="19" width="91" height="107" rx="9" fill="#b8a9e0"/>
        <rect x="69" y="13" width="91" height="107" rx="9" fill="#fffefa" stroke="#725aa6" strokeWidth="2"/>
        <path d="M105 10h21a6 6 0 0 1 6 6v8H99v-8a6 6 0 0 1 6-6" fill="#725aa6"/>
        {[43,68,93].map(y => <g key={y}>
          <rect x="82" y={y-6} width="12" height="12" rx="3" fill="#eee9fa" stroke="#725aa6" strokeWidth="1.6"/>
          <path d={"M103 "+(y-2)+"h41m-41 7h27"} stroke="#cec3ea" strokeWidth="3"/>
        </g>)}
        <path d="m84 42 4 4 9-11m-13 32 4 4 9-11" stroke="#36866e" strokeWidth="3"/>
      </g>
      <g transform="rotate(30 173 73)" stroke="#775d33" strokeWidth="1.6">
        <rect x="164" y="21" width="17" height="79" rx="4" fill="#f5c75f"/>
        <path d="M164 96h17l-8.5 21z" fill="#fff4d9"/><path d="M169 108h7l-3.5 9z" fill="#775d33"/>
        <path d="M164 34h17m-9 7v48"/>
      </g>
    </g> : <g strokeLinejoin="round" strokeLinecap="round">
      <path d="m43 46 50-15 56 15 58-17-2 82-54 16-55-16-53 14z" fill="#8fbfaf" opacity=".5"/>
      <path d="m39 40 55-15 55 15 55-17-3 81-52 15-55-15-57 14z" fill="#fefcf0" stroke="#256350" strokeWidth="2"/>
      <path d="m94 26 55 15v77l-55-15z" fill="#e1eed3"/>
      <path d="M40 59c21-31 36-12 53-20v27L39 87zm109 39 54-30-1 32-53 17z" fill="#b7dfbd"/>
      <path d="M39 101c42-12 55-39 74-33s23 20 38 2 26-17 51-22" stroke="#95d4e0" strokeWidth="8"/>
      <path d="M94 26v77m55-62v77" stroke="#56937d" strokeWidth="1.5"/>
      <path d="M59 89c10 11 28-26 48-12s35 22 48 5 12-22 24-32" stroke="#1e594a" strokeWidth="3" strokeDasharray="4 6"/>
      <circle cx="59" cy="89" r="6" stroke="#1e594a" strokeWidth="3" fill="white"/>
      <path d="M179 54s-16-16-16-27a16 16 0 1 1 32 0c0 11-16 27-16 27Z" fill="#f2b84d" stroke="#775018" strokeWidth="2"/>
      <circle cx="179" cy="27" r="6" fill="white"/>
      <path d="M116 55s-12-13-12-21a12 12 0 1 1 24 0c0 8-12 21-12 21Z" fill="#23775e"/>
      <circle cx="116" cy="34" r="4.5" fill="white"/>
      <path d="M66 24V11m-6 7h12m144 84V89m-6 6h12" stroke="#378367" strokeWidth="2.5"/>
    </g>}
  </svg>;
}
