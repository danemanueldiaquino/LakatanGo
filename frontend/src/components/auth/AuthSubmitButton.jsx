export default function AuthSubmitButton({
  label,
  loadingLabel,
  loading,
  className = '',
}) {
  return (
    <button
      type="submit"
      disabled={loading}
      className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest px-5 text-sm font-bold text-banana hover:bg-forest/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      {loading ? loadingLabel : label}
    </button>
  )
}
