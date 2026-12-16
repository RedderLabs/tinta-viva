export default function DropIcon({ strokeWidth = 1.8, ...props }) {
  return (
    <svg viewBox="0 0 25 30" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12.5 2C10 8 3 14 3 20a9.5 9.5 0 0 0 19 0c0-6-7-12-9.5-18Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
      />
      <path
        d="M7 20c0 3 2 5 4 5.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
}
