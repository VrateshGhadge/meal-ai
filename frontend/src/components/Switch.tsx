type Props = { on: boolean; label: string; disabled?: boolean; onChange: (on: boolean) => void };

export function Switch({ on, label, disabled, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`h-11 w-[68px] flex-none cursor-pointer rounded-[22px] p-[5px] transition-colors duration-300 ease-[ease] ${
        on ? "bg-leaf" : "bg-[#8A9A90]"
      }`}
    >
      <span
        className={`block size-[34px] rounded-full bg-white transition-transform duration-[350ms] ease-[cubic-bezier(.3,.9,.3,1)] ${
          on ? "translate-x-6" : ""
        }`}
      />
    </button>
  );
}
