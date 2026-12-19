import { useId } from "react";

export function Ripple({ placement }: { placement: "hero" | "optimizer" | "results" | "report" }) {
  const id = useId();
  return (
    <svg aria-hidden="true" focusable="false" className={`ripple ripple-${placement}`} viewBox="0 0 960 660" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1=".12" x2="1" y2=".55">
          <stop stopColor="#A8CDE0" stopOpacity="0"/>
          <stop offset=".35" stopColor="#D7EAF4" stopOpacity=".45"/>
          <stop offset=".7" stopColor="#A8CDE0" stopOpacity=".82"/>
          <stop offset="1" stopColor="#82B8D3" stopOpacity=".32"/>
        </linearGradient>
      </defs>
      {Array.from({ length: 34 }, (_, index) => (
        <path key={index} transform={`translate(0 ${index * 8.2})`}
          d="M-50 540C130 549 141 344 319 349C426 352 495 511 668 451C777 414 799 181 1012 107"
          fill="none" stroke={`url(#${id})`} strokeWidth={index % 5 === 0 ? 5.5 : 8.6}/>
      ))}
      {Array.from({ length: 21 }, (_, index) => (
        <path key={index} transform={`translate(0 ${index * 6.5})`}
          d="M-55 389C131 382 132 217 306 218C442 220 475 89 611 156C746 221 763 61 1013 3"
          fill="none" stroke={`url(#${id})`} strokeWidth={index % 4 === 0 ? 4 : 7}/>
      ))}
    </svg>
  );
}
