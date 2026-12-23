/*
 * What GoatCounter refuses of a view with a 400, for the fake ones of the tests. It follows
 * `APICountRequestHit` and `Hit.Validate` in the source of GoatCounter, for the fields we send.
 * The width is a string there: an array or a number is refused.
 */
import * as z from 'zod'

/** Text without a NUL byte, of at most this many characters. */
const text = (max: number) => z.string().refine((value) => !value.includes('\0') && [...value].length <= max)

const viewSchema = z.strictObject({
  hits: z
    .array(
      z.strictObject({
        ip: z.string().min(1),
        path: text(2048).min(1),
        ref: text(2048),
        size: z.string().regex(/^\d+(,\d+)*$/),
        title: text(1024),
        user_agent: text(512).min(1),
      }),
    )
    .min(1)
    .max(500),
})

export function goatCounterRefuses(view: unknown) {
  return !viewSchema.safeParse(view).success
}
