export default function ChristmasLoader({
  label,
  large = false,
}: {
  label: string
  large?: boolean
}) {
  return (
    <span
      role="status"
      className={`inline-flex items-center justify-center ${
        large ? 'flex-col gap-4 font-display text-3xl tracking-tight text-cherry italic' : 'gap-2'
      }`}
    >
      <svg
        aria-hidden="true"
        className={large ? 'size-28' : '-my-1 size-7'}
        viewBox="0 0 80 80"
        fill="currentColor"
      >
        <g className="origin-[40px_70px] animate-[parcel_1.65s_ease-in-out_infinite]">
          <path d="M15 44h21v26H15zm29 0h21v26H44z" />
          <g className="origin-[40px_40px] animate-[unwrap_1.65s_ease-in-out_infinite]">
            <path d="M10 30h26v11H10zm34 0h26v11H44z" />
            <path
              d="M40 31C35 7 16 13 23 24c3 4 12 5 17 7Zm0 0C45 7 64 13 57 24c-3 4-12 5-17 7Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </g>
        </g>
        <path
          className="origin-center animate-[stardust_1.65s_ease-out_infinite]"
          d="m7 38 2 6 5 2-5 2-2 6-2-6-5-2 5-2zm65-19 2 7 6 2-6 2-2 7-2-7-6-2 6-2zm-33 9 2 6 5 2-5 2-2 6-2-6-5-2 5-2z"
        />
      </svg>
      {label}
    </span>
  )
}
