import { initials, type Player } from "./players";
export function Avatar({ p }: { p: Player }) {
  const animal = /^Joueur \d+$/.test(p.name)
    ? (Number(p.name.split(" ")[1]) - 1) % 4
    : -1;
  return (
    <span className="avatar" style={{ background: p.color }}>
      {animal < 0 ? (
        initials(p.name)
      ) : (
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <g
            fill={["#ee7634", "#faf6ed", "#896048", "#f7ba4e"][animal]}
            stroke="#322c29"
            strokeWidth="2.1"
            strokeLinejoin="round"
          >
            {animal === 2 ? (
              <>
                <circle cx="15" cy="24" r="8" />
                <circle cx="49" cy="24" r="8" />
              </>
            ) : animal === 1 ? (
              <path d="M17 33C0 1 23 -4 28 26L36 26C41 -4 64 1 47 33" />
            ) : (
              <path d="M12 37L10 12Q11 8 26 21H38Q53 8 54 12L52 37" />
            )}
            <path d="M12 32Q18 19 32 19Q46 19 52 32Q63 52 32 55Q1 52 12 32Z" />
            <ellipse cx="32" cy="30" rx="17" ry="10" stroke="none" />
          </g>
          {animal === 0 ? (
            <path
              fill="#fff2db"
              d="M11 36Q21 33 32 46Q43 33 53 36Q57 52 32 54Q7 52 11 36"
            />
          ) : (
            <ellipse fill="#fff2db" cx="32" cy="44" rx="10" ry="8" />
          )}
          <g fill="#282521">
            <circle cx="22" cy="35" r="2.5" />
            <circle cx="42" cy="35" r="2.5" />
            <path d="M28 40Q32 37 36 40Q32 47 28 40" />
          </g>
          <path
            d="M26 44Q29 48 32 43Q35 48 38 44"
            fill="none"
            stroke="#282521"
            strokeWidth="1.6"
          />
        </svg>
      )}
    </span>
  );
}
export function Fan() {
  return (
    <svg className="fan" viewBox="0 0 160 102" aria-hidden="true">
      <defs>
        <path
          id="star"
          d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9"
          fill="#ffda87"
        />
      </defs>
      {[
        [15, 54],
        [33, 20],
        [129, 14],
        [145, 48],
        [80, 6],
      ].map(([x, y], i) => (
        <use
          key={i}
          href="#star"
          transform={
            "translate(" + x + " " + y + ") scale(" + (i % 2 ? 0.56 : 1) + ")"
          }
        />
      ))}
      {[-24, 24, 0].map((a, i) => (
        <g
          key={a}
          transform={
            "rotate(" + a + " 80 91) translate(0 " + (a ? 10 : 0) + ")"
          }
        >
          <rect
            x="57"
            y="19"
            width="46"
            height="62"
            rx="6"
            fill={i === 2 ? "#fff9e9" : "#efdfb9"}
            stroke="#124d3b"
            strokeWidth="2"
          />
          <rect
            x="61"
            y="23"
            width="38"
            height="54"
            rx="4"
            fill="none"
            stroke="#bc9859"
          />
          <text
            x="80"
            y="61"
            textAnchor="middle"
            fontFamily="Georgia"
            fontSize="33"
            fill={i === 2 ? "#dc5439" : "#174e3c"}
          >
            {["♣", "♠", "♥"][i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
