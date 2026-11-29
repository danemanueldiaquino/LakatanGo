import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function AuthPasswordField({
  id,
  name,
  label,
  placeholder,
  autoComplete,
  required = true,
  minLength,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-forest">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          disabled={disabled}
          className="mt-2 h-12 w-full rounded-xl border-2 border-forest/15 bg-white px-4 pr-12 text-sm text-forest placeholder:text-forest/40 outline-none focus:border-forest disabled:cursor-not-allowed disabled:opacity-70"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          disabled={disabled}
          className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-r-xl text-forest/60 hover:text-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-forest disabled:cursor-not-allowed"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="h-5 w-5" />
          ) : (
            <Eye aria-hidden="true" className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  )
}
