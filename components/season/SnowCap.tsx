// Snow settled on the lid of the fortune box. Drawn in the pixel coordinates of
// public/box.png (481x519), so it lines up with the lid when laid over the
// 64x152 button the way the art is: 64 wide, centred vertically. The hole and
// the stick through it are masked out.
export default function SnowCap({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 481 519"
      width="64"
      height="69"
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-[41.5px] ${className}`}
    >
      <mask id="snow-cap-stick">
        <rect width="481" height="519" fill="white" />
        <rect x="223" y="40" width="34" height="102" fill="black" />
      </mask>
      <mask id="snow-cap-hole">
        <rect width="481" height="519" fill="white" />
        <ellipse cx="240" cy="142" rx="40" ry="24" fill="black" />
        <rect x="223" y="40" width="34" height="102" fill="black" />
      </mask>
      <path
        mask="url(#snow-cap-hole)"
        d="M132 146 C130 128 150 118 162 108 C172 88 188 74 214 76 C230 66 262 68 276 76 C298 72 312 92 320 106 C336 116 354 128 350 146 C352 162 344 172 334 170 C326 168 324 160 314 164 C306 170 310 196 296 200 C282 204 284 178 270 178 C256 178 254 188 240 188 C226 188 224 180 212 182 C198 184 202 214 186 214 C170 214 176 178 162 172 C152 168 150 180 140 172 C132 166 130 156 132 146 Z"
        fill="#fbfdff"
        stroke="#1c1c22"
        strokeWidth="10"
        strokeLinejoin="round"
      />
      <ellipse mask="url(#snow-cap-stick)" cx="240" cy="142" rx="40" ry="24" fill="none" stroke="#1c1c22" strokeWidth="9" />
      {/* a little shade, so the snow reads as having depth */}
      <path d="M160 140 C170 160 196 154 208 166 M296 140 C300 156 318 150 330 152" stroke="#b9d3ee" strokeWidth="10" strokeLinecap="round" fill="none" />
    </svg>
  );
}
