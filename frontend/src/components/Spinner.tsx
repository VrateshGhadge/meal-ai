export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className="inline-block border-2 border-ink/20 border-t-ink rounded-full animate-spin"
      style={{ width: size, height: size }}
    />
  );
}
