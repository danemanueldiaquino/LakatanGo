export default function AuthField({
  id,
  name,
  label,
  type = 'text',
  placeholder,
  autoComplete,
  required = true,
  minLength,
  inputClassName,
  labelClassName,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className={labelClassName || 'block text-sm font-semibold text-forest'}
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        className={
          inputClassName ||
          'mt-2 h-12 w-full rounded-xl border-2 border-forest/15 bg-white px-4 text-sm text-forest placeholder:text-forest/40 outline-none focus:border-forest'
        }
      />
    </div>
  )
}
