// A fixed time zone and unabbreviated months render the same on the server and in every browser.
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Zagreb',
})

export const formatDate = (date: string) => dateFormat.format(new Date(date))
