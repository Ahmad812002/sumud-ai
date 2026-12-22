import Field from '../../components/ui/Field'

export default function EmailField({ inputRef, error, ...props }) {
  return (
    <Field label="Email" error={error}>
      {field => (
        <input
          {...field}
          ref={inputRef}
          type="email"
          name="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className="field h-12 px-4"
          {...props}
        />
      )}
    </Field>
  )
}
