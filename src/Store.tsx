const colors = [
  "#ed7750",
  "#ffcf60",
  "#a1c67c",
  "#fff0bd",
  "#ff9741",
  "#75bbb0",
];
const repeat = (n: number, draw: (i: number) => React.ReactNode) =>
  Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
export function Store() {
  return (
    <svg className="store" viewBox="0 0 510 255" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffd584" />
          <stop offset="1" stopColor="#ef9f58" />
        </linearGradient>
        <linearGradient id="wall">
          <stop stopColor="#f2a253" />
          <stop offset=".55" stopColor="#ffcf72" />
          <stop offset="1" stopColor="#e28746" />
        </linearGradient>
        <g id="leaves">
          {repeat(8, (i) => (
            <path
              transform={"rotate(" + (i * 20 - 70) + ")"}
              d="M0 0 Q-12 -23 0 -45 Q11 -20 0 0"
              fill={["#5a9970", "#82ba75", "#267b65"][i % 3]}
            />
          ))}
          <path d="M-16 -5h32l-5 27h-22z" fill="#d6653d" />
          <rect x="-18" y="-6" width="36" height="7" rx="2" fill="#f09a51" />
        </g>
        <g id="crate">
          <path d="M0 2h64l-4 28H4z" fill="#9b4b2a" />
          {repeat(15, (i) => (
            <circle
              cx={7 + (i % 6) * 10 + (i > 11 ? 14 : 0)}
              cy={6 - Math.floor(i / 6) * 7}
              r="6"
              fill="currentColor"
              stroke="#492a14"
              strokeOpacity=".12"
            />
          ))}
          <path d="M1 6h62v7H1zm2 10h58v8H3z" fill="#e3994c" />
          <path d="M7 5v23m49-23v23" stroke="#ffbf68" strokeWidth="4" />
        </g>
      </defs>
      <circle cx="304" cy="149" r="139" fill="#89c8aa" opacity=".16" />
      <circle cx="304" cy="149" r="119" fill="url(#sun)" />
      <path
        d="M0 252v-59h35v-30h31v23h30v-70h22v-9h15v8h20v46h30v-28h29v100h160v-98h56V92h46v76h36v87z"
        fill="#368478"
        opacity=".78"
      />
      <path
        d="M0 254l55-36h20v-21h32v-45h74v99h204V143h40v-17h39v68h28v-26h18v87z"
        fill="#195f57"
      />
      {repeat(5, (i) => (
        <path
          d={`M${113 + i * 10} 163v9 M${436 + i * 8} 139v10`}
          stroke="#f5c173"
          opacity=".68"
          strokeWidth="4"
        />
      ))}
      <path
        d="M8 19q75 104 209 42M405 46q56 27 119-24M100 225V66m-15 13h30"
        stroke="#083f40"
        strokeWidth="3"
      />
      <path
        d="M85 32q7-2 11 6 3-9 11-8m19 18q6-2 10 5 4-7 10-6m258-21q6-1 10 6 4-9 11-9"
        stroke="#83bb9b"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M184 90h223v149H184z" fill="url(#wall)" />
      <path d="M202 101h187v104H202z" fill="#733e2a" />
      {repeat(3, (j) => (
        <g transform={`translate(209 ${109 + j * 26})`}>
          {repeat(14, (i) => (
            <g transform={`translate(${i * 12.5},0)`}>
              <rect
                y={(i * 3 + j) % 6}
                width="10"
                height={21 - ((i * 3 + j) % 6)}
                rx="2"
                fill={colors[(i * 5 + j) % 6]}
              />
              <rect y="9" width="10" height="6" fill="#fff1c3" opacity=".75" />
            </g>
          ))}
          <path d="M-5 22h184" stroke="#cd7742" strokeWidth="4" />
        </g>
      ))}
      <rect x="185" y="52" width="220" height="21" rx="4" fill="#995132" />
      <rect x="180" y="48" width="230" height="9" rx="3" fill="#ffcb79" />
      <path d="M184 105h223v13H184z" fill="#4f2013" opacity=".24" />
      {repeat(11, (i) => (
        <path
          d={`M${185 + i * 20} 62h20l${(i - 4) * 4} 32v6a12 12 0 0 1-24 0v-6z`}
          fill={i % 2 ? "#fff0cc" : "#ef6c3e"}
        />
      ))}
      <path d="M165 94h264" stroke="#ab4930" strokeWidth="2" opacity=".38" />
      {repeat(2, (j) => (
        <g transform={`translate(${190 + 207 * j} 109)`}>
          {repeat(5, (i) => (
            <path
              transform={`translate(0,${i * 14}) rotate(${i % 2 ? 8 : -7})`}
              d="M-7 0h14l-1 7 2 7H-8l2-7z"
              fill={colors[(i + j) % 6]}
            />
          ))}
        </g>
      ))}
      <path d="M181 187h226v49H181z" fill="#b56035" />
      <path d="M186 194h216v36H186z" fill="#dc8948" />
      <rect x="173" y="182" width="242" height="10" rx="2" fill="#ffcd85" />
      {repeat(4, (i) => (
        <g transform={`translate(${220 + i * 22} 156)`}>
          <rect width="18" height="26" rx="4" fill={colors[i + 1]} />
          <rect y="-1" width="18" height="5" rx="2" fill="#d84f28" />
          <rect x="3" y="10" width="12" height="8" fill="#fff4ce" />
        </g>
      ))}
      <path
        d="M333 159h40l-8 9h-24zM350 168h6v8h-6zm-12 8h30v6h-30z"
        fill="#284a48"
      />
      <rect x="156" y="236" width="272" height="7" rx="2" fill="#d3a46e" />
      <use href="#crate" x="240" y="211" color="#ef5732" />
      <use href="#crate" x="306" y="211" color="#94b940" />
      <use href="#crate" x="373" y="211" color="#ffb12d" />
      {repeat(2, (i) => (
        <g transform={`translate(${148 + i * 41} ${191 + i * 6})`}>
          <path d="M4 6Q22 -19 44 6" fill="#ffedbe" />
          <path
            d="M1 4h46l-4 8q9 19 2 38H3q-7-21 2-38z"
            fill={i ? "#f7cd8c" : "#d7a060"}
          />
          <path d="M3 10h41m-43 26h45" stroke="#a46639" strokeWidth="3" />
        </g>
      ))}
      <use href="#leaves" x="460" y="220" />
      <use href="#leaves" x="110" y="222" />
      <path
        d="M23 245h486"
        stroke="#0b4844"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}
