/** Seta de "abre em outro lugar", usada no fim das linhas da lista. */
const ArrowOut = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={`h-4 w-4 shrink-0 ${className}`}>
    <path
      d="M4.5 11.5l7-7M6 4.5h5.5V10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default ArrowOut;
