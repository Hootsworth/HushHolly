import Image from 'next/image'

export default function Santa() {
  return (
    <div className="santa relative mx-auto w-[88%] max-w-[430px] select-none md:w-full md:max-w-none">
      <Image
        src="/santa.webp"
        alt="Santa sneaking by with a sack of presents, one finger to his lips"
        width={1280}
        height={1024}
        loading="eager"
        className="w-full"
      />
      <svg
        className="pointer-events-none absolute inset-0 w-full text-cherry"
        viewBox="0 0 640 512"
        aria-hidden="true"
        fill="currentColor"
      >
        {[
          [72, 195],
          [125, 328],
          [348, 34],
          [600, 181],
          [549, 401],
          [292, 436],
        ].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0-20C2-4 2-2 13 0 2 2 2 3 0 20-2 4-2 2-13 0-2-2-2-4 0-20Z" />
          </g>
        ))}
      </svg>
    </div>
  )
}
