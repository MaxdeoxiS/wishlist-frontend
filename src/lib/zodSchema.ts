import type { TypedSchema, TypedSchemaError } from 'vee-validate'
import type * as z from 'zod'

function normalizeFormPath(path: readonly PropertyKey[]): string {
  if (!path.length) {
    return ''
  }

  let fullPath = String(path[0])
  for (let i = 1; i < path.length; i++) {
    const segment = path[i]
    if (typeof segment === 'number' || /^\d+$/.test(String(segment))) {
      fullPath += `[${String(segment)}]`
    } else {
      fullPath += `.${String(segment)}`
    }
  }

  return fullPath
}

export function toTypedSchema<TSchema extends z.ZodType>(
  zodSchema: TSchema,
): TypedSchema<z.input<TSchema>, z.output<TSchema>> {
  return {
    __type: 'VVTypedSchema',
    async parse(value) {
      const result = await zodSchema.safeParseAsync(value)
      if (result.success) {
        return {
          value: result.data,
          errors: [],
        }
      }

      const errors: Record<string, TypedSchemaError> = {}
      for (const issue of result.error.issues) {
        const path = normalizeFormPath(issue.path)
        if (!errors[path]) {
          errors[path] = { path, errors: [] }
        }
        errors[path].errors.push(issue.message)
      }

      return {
        errors: Object.values(errors),
      }
    },
    cast(values) {
      const result = zodSchema.safeParse(values)
      return (result.success ? result.data : values) as z.input<TSchema>
    },
  }
}
