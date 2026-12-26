const formatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'UTC',
})

/** UTC for everyone, so operators in different time zones read the same time. */
export const formatTimestamp = (iso: string) => `${formatter.format(new Date(iso))} UTC`
