// Logo XAG, ve lai bang vector tu file goc. Nen toi: phan xanh navy doi sang mau chu (currentColor).
const DARK = [
  "M336 222H494Q507 223 519 233L605 309L516 381Q510 386 504 381L454 335Z",
  "M509 403H672L494 544H326L503 405.500Q506 403 509 403Z",
  "M711 399L717 403L832 505L1028 237Q1041 222 1056 222H1137Q1153 222 1166 237L1388 544H1266L1096 306L926 544H721Q716 543.500 711 540L623 467L707 401Q709 399 711 399Z",
  "M1494 222H1848L1780 300Q1777 304 1772 304H1503A78 80 0 0 0 1503 464H1706A33 33 0 0 0 1739 431V417H1533L1592 350H1848V442A102 102 0 0 1 1746 544H1494A171 161 0 0 1 1494 222Z"
];
const BLUE = [
  "M751 222H919L717 381Q713 384 709 384H544L747 224Q749 222 751 222Z",
  "M1132 391L1182 461L1122 544H1018Z"
];

export default function Logo({ className = "h-5", animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="326 222 1522 322" className={`w-auto shrink-0 ${className}`} role="img" aria-label="XAG">
      {DARK.map((d, i) => <path key={i} d={d} fill="currentColor" className={animate ? "logo-in" : undefined} style={animate ? { animationDelay: `${i * 70}ms` } : undefined} />)}
      {BLUE.map((d, i) => <path key={i} d={d} fill="#2f7bff" className={animate ? "logo-slide" : undefined} style={animate ? { animationDelay: `${380 + i * 140}ms` } : undefined} />)}
    </svg>
  );
}

export function Brand({ className = "h-5 text-lg" }: { className?: string }) {
  const [h, ...rest] = className.split(" ");
  return <span className={`inline-flex items-center gap-2 font-bold text-white leading-none ${rest.join(" ")}`}><Logo className={h} /><span>Center</span></span>;
}

export function Mark({ className = "w-8 h-8" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/icon.svg" alt="XAGCenter" className={className} />;
}
