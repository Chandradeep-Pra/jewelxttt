import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export default function EntryDialog({ title, label, context, choices, onSubmit, onClose, action }) {
  const ref = useRef(null);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function submit(event) {
    event.preventDefault();
    const message = onSubmit(value.trim());
    if (message) setError(message);
    else onClose();
  }
  return (
    <dialog ref={ref} className="entry-dialog" aria-labelledby="dialog-title" onCancel={onClose}>
      <form onSubmit={submit}>
        <div className="dialog-heading">
          <h2 id="dialog-title">{title}</h2>
          <button type="button" className="icon-button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {context && <p className="dialog-context">{context}</p>}
        <label htmlFor="entry">{label}</label>
        <input
          id="entry"
          autoFocus
          autoComplete="off"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          maxLength={80}
          aria-invalid={!!error}
          aria-describedby={error ? 'entry-error' : undefined}
        />
        {choices?.length > 0 && (
          <div className="suggestions">
            {choices.map((choice) => (
              <button
                key={choice}
                type="button"
                className={choice === value ? 'selected' : ''}
                onClick={() => {
                  setValue(choice);
                  setError('');
                }}
              >
                {choice}
              </button>
            ))}
          </div>
        )}
        {error && (
          <p id="entry-error" className="error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary">{action}</button>
        </div>
      </form>
    </dialog>
  );
}
