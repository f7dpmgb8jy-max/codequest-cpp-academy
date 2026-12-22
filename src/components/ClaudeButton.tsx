import { claudeLink } from '../intel/buildPrompt';

/** Öppnar Claude med texten ifylld och kopierar den samtidigt, om rutan ändå skulle vara tom. */
export function ClaudeButton({ text, label, className = 'btn', disabled, onOpen }: { text: string; label: string; className?: string; disabled?: boolean; onOpen?: () => void }) {
  if (disabled)
    return (
      <button type="button" className={className} disabled>
        {label}
      </button>
    );
  return (
    <a
      className={className}
      href={claudeLink(text)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        void navigator.clipboard?.writeText(text).catch(() => {});
        onOpen?.();
      }}
    >
      {label}
    </a>
  );
}
